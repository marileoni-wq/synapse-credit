import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";

import SeletorEntidades from "../components/interacoes/SeletorEntidades";
import SeletorArea from "../components/interacoes/SeletorArea";
import CheckboxGroupDinamico from "../components/interacoes/CheckboxGroupDinamico";
import SeletorClima from "../components/interacoes/SeletorClima";
import CheckboxGroup from "../components/interacoes/CheckboxGroup";

const resultados = [
  "Resolvido no primeiro contato",
  "Em acompanhamento",
  "Escalado internamente",
  "Gerou ajuste operacional",
  "Gerou revisão de condição de crédito",
  "Cliente ameaçou encerrar relação",
  "Cliente efetivamente encerrou relação"
];

const impactos = [
  { valor: "Fortaleceu a confiança do cliente", descricao: "Cliente se sentiu mais seguro e confiante na parceria" },
  { valor: "Prejudicou a confiança do cliente", descricao: "Cliente demonstrou desconfiança ou insegurança" },
  { valor: "Cliente sentiu-se tratado com justiça", descricao: "Percepção positiva de equidade no tratamento" },
  { valor: "Cliente sentiu-se tratado com injustiça", descricao: "Percepção de tratamento desigual ou inadequado" },
  { valor: "Aumentou sensação de segurança operacional", descricao: "Cliente ficou mais confiante nos processos" },
  { valor: "Reduziu sensação de segurança operacional", descricao: "Cliente ficou inseguro sobre processos/sistema" },
  { valor: "Cliente se sentiu cuidado e valorizado", descricao: "Experiência positiva de atendimento personalizado" },
  { valor: "Cliente se sentiu ignorado ou negligenciado", descricao: "Sensação de falta de atenção ou importância" },
];

export default function NovaInteracao() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [tituloId, setTituloId] = useState('');
  const [area, setArea] = useState('');
  const [tiposSelecionados, setTiposSelecionados] = useState([]);
  const [clima, setClima] = useState('');
  const [resultadosSelecionados, setResultadosSelecionados] = useState([]);
  const [impactosSelecionados, setImpactosSelecionados] = useState([]);
  const [observacao, setObservacao] = useState('');

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const cedenteNome = cedentes.find(c => c.id === cedenteId)?.nome || '';

  // Limpar tipos selecionados quando mudar de área
  React.useEffect(() => {
    setTiposSelecionados([]);
  }, [area]);

  const criarInteracaoMutation = useMutation({
    mutationFn: async (data) => {
      const pesoAtrito = calcularPesoAtrito(data);
      const ePositiva = verificarSePositiva(data);
      const eCritica = verificarSeCritica(data);

      return base44.entities.Interacao.create({
        ...data,
        peso_atrito: pesoAtrito,
        e_positiva: ePositiva,
        e_critica: eCritica,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      toast.success('Interação registrada com sucesso!');
      navigate(createPageUrl('ListaInteracoes'));
    },
    onError: () => {
      toast.error('Erro ao registrar interação');
    },
  });

  const calcularPesoAtrito = (data) => {
    let peso = 0;
    
    if (data.clima === 'Tenso') peso += 3;
    if (data.clima === 'Crítico') peso += 5;
    
    // Palavras-chave que indicam problemas
    const tiposProblematicos = ['bloqueio', 'protesto', 'cancelada', 'erro', 'falha', 'reclamação', 
                                'contestou', 'ameaçou', 'problema', 'dificuldade'];
    data.tipos_interacao.forEach(tipo => {
      if (tiposProblematicos.some(p => tipo.toLowerCase().includes(p))) peso += 2;
    });
    
    if (data.resultados.includes('Cliente ameaçou encerrar relação')) peso += 5;
    if (data.resultados.includes('Cliente efetivamente encerrou relação')) peso += 10;
    if (data.resultados.includes('Gerou revisão de condição de crédito')) peso += 2;
    
    // Impactos negativos
    const impactosNegativos = data.impactos.filter(i => 
      i.includes('Prejudicou') || i.includes('injustiça') || i.includes('Reduziu') || i.includes('negligenciado')
    );
    peso += impactosNegativos.length * 2;
    
    return Math.min(peso, 10);
  };

  const verificarSePositiva = (data) => {
    const tiposPositivos = ['feedback positivo', 'elogio', 'pagamento confirmado', 'acordo firmado', 
                           'melhoria', 'interesse em novos', 'treinamento'];
    const temTipoPositivo = data.tipos_interacao.some(tipo => 
      tiposPositivos.some(p => tipo.toLowerCase().includes(p))
    );
    
    const impactosPositivos = data.impactos.filter(i => 
      i.includes('Fortaleceu') || i.includes('justiça') || i.includes('Aumentou') || i.includes('valorizado')
    );
    
    return temTipoPositivo || impactosPositivos.length > 0 || 
           (data.clima === 'Suave' && data.resultados.includes('Resolvido no primeiro contato'));
  };

  const verificarSeCritica = (data) => {
    return data.clima === 'Crítico' ||
           data.tipos_interacao.some(t => t.includes('Protesto') || t.includes('Bloqueio') || t.includes('ameaçou')) ||
           data.resultados.includes('Cliente ameaçou encerrar relação') ||
           data.resultados.includes('Cliente efetivamente encerrou relação');
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!cedenteId || !area || tiposSelecionados.length === 0 || !clima) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    criarInteracaoMutation.mutate({
      cedente_id: cedenteId,
      cedente_nome: cedenteNome,
      sacado_id: sacadoId || null,
      titulo_id: tituloId || null,
      area_responsavel: area,
      tipos_interacao: tiposSelecionados,
      clima,
      resultados: resultadosSelecionados,
      impactos: impactosSelecionados,
      observacao: observacao.trim() || null,
    });
  };

  const podeSubmeter = cedenteId && area && tiposSelecionados.length > 0 && clima;

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(createPageUrl('ListaInteracoes'))}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Nova Interação</h1>
            <p className="text-slate-600 mt-1">Registro rápido de contato com cedente/sacado</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                1. Identificação <Badge variant="outline" className="ml-2 text-red-600">Obrigatório</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <SeletorEntidades
                cedenteId={cedenteId}
                setCedenteId={setCedenteId}
                sacadoId={sacadoId}
                setSacadoId={setSacadoId}
                tituloId={tituloId}
                setTituloId={setTituloId}
                cedentes={cedentes}
              />
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                2. Área que está registrando <Badge variant="outline" className="ml-2 text-red-600">Obrigatório</Badge>
              </CardTitle>
              <p className="text-sm text-slate-600 mt-2">
                Os tipos de interação mudarão conforme a área selecionada
              </p>
            </CardHeader>
            <CardContent className="pt-5">
              <SeletorArea area={area} setArea={setArea} />
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                3. Tipo de interação <Badge variant="outline" className="ml-2 text-red-600">Múltipla escolha</Badge>
              </CardTitle>
              <p className="text-sm text-slate-600 mt-2">
                Tipos específicos para a área <strong>{area || '(selecione uma área)'}</strong>
              </p>
            </CardHeader>
            <CardContent className="pt-5">
              <CheckboxGroupDinamico
                area={area}
                selected={tiposSelecionados}
                onChange={setTiposSelecionados}
              />
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                4. Clima da interação <Badge variant="outline" className="ml-2 text-red-600">Obrigatório</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <SeletorClima clima={clima} setClima={setClima} />
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                5. Resultado da interação <Badge variant="outline" className="ml-2">Múltipla escolha</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <CheckboxGroup
                options={resultados}
                selected={resultadosSelecionados}
                onChange={setResultadosSelecionados}
              />
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                6. Impacto percebido na relação <Badge variant="outline" className="ml-2">Múltipla escolha</Badge>
              </CardTitle>
              <p className="text-sm text-slate-600 mt-2">
                Como o cliente reagiu ou se sentiu durante/após esta interação?
              </p>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="grid gap-3">
                {impactos.map((impacto) => {
                  const isSelected = impactosSelecionados.includes(impacto.valor);
                  return (
                    <label
                      key={impacto.valor}
                      className={`
                        flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all duration-200
                        ${isSelected 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }
                      `}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {
                          if (isSelected) {
                            setImpactosSelecionados(impactosSelecionados.filter(i => i !== impacto.valor));
                          } else {
                            setImpactosSelecionados([...impactosSelecionados, impacto.valor]);
                          }
                        }}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <p className={`text-sm font-semibold leading-relaxed ${isSelected ? 'text-blue-900' : 'text-slate-900'}`}>
                          {impacto.valor}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">{impacto.descricao}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                7. Observação <Badge variant="outline" className="ml-2 text-slate-500">Opcional</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <Textarea
                placeholder="Adicione contexto adicional se necessário (máximo 200 caracteres)..."
                value={observacao}
                onChange={(e) => setObservacao(e.target.value.slice(0, 200))}
                className="min-h-20"
                maxLength={200}
              />
              <p className="text-xs text-slate-500 mt-2">
                {observacao.length}/200 caracteres
              </p>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(createPageUrl('ListaInteracoes'))}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!podeSubmeter || criarInteracaoMutation.isPending}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              {criarInteracaoMutation.isPending ? (
                <>Salvando...</>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Registrar Interação
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}