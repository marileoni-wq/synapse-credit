import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, Building2, User } from "lucide-react";
import { toast } from "sonner";
import {
  analisarResultadosInteracao,
  gerarDescricaoAlerta,
  definirAcaoSugerida,
  definirTipoContato,
} from "@/components/utils/processarResultadosInteracao";

import SeletorEntidades from "../components/interacoes/SeletorEntidades";
import SeletorArea from "../components/interacoes/SeletorArea";
import CheckboxGroupDinamico from "../components/interacoes/CheckboxGroupDinamico";
import SeletorClimaDinamico from "../components/interacoes/SeletorClimaDinamico";
import ResultadosDinamicos from "../components/interacoes/ResultadosDinamicos";
import CamposVisitaAgendada from "../components/interacoes/CamposVisitaAgendada";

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

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const [tipoEntidade, setTipoEntidade] = useState('cedente');
  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [tituloId, setTituloId] = useState('');
  const [area, setArea] = useState('');
  const [tiposSelecionados, setTiposSelecionados] = useState([]);
  const [clima, setClima] = useState('');
  const [resultadosSelecionados, setResultadosSelecionados] = useState([]);
  const [impactosSelecionados, setImpactosSelecionados] = useState([]);
  const [observacao, setObservacao] = useState('');
  const [dadosVisita, setDadosVisita] = useState({
    data: '',
    hora: '',
    local: '',
    responsaveis: []
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const cedenteNome = cedentes.find(c => c.id === cedenteId)?.nome || '';
  const cedente = cedentes.find(c => c.id === cedenteId);
  const sacadoNome = sacados.find(s => s.id === sacadoId)?.nome || '';
  const sacado = sacados.find(s => s.id === sacadoId);

  const visitaAgendadaSelecionada = tiposSelecionados.includes('Visita agendada');

  React.useEffect(() => {
    setTiposSelecionados([]);
    setClima('');
    setResultadosSelecionados([]);
  }, [area]);

  React.useEffect(() => {
    if (tipoEntidade === 'cedente') {
      setSacadoId('');
    } else {
      setCedenteId('');
    }
  }, [tipoEntidade]);

  const criarInteracaoMutation = useMutation({
    mutationFn: async (data) => {
      const pesoAtrito = calcularPesoAtrito(data);
      const ePositiva = verificarSePositiva(data);
      const eCritica = verificarSeCritica(data);

      const interacao = await base44.entities.Interacao.create({
        ...data,
        peso_atrito: pesoAtrito,
        e_positiva: ePositiva,
        e_critica: eCritica,
      });

      if (visitaAgendadaSelecionada && dadosVisita.data && dadosVisita.local && data.cedente_id) {
        await base44.entities.VisitaEmLoco.create({
          cedente_id: data.cedente_id,
          cedente_nome: data.cedente_nome,
          data_agendada: dadosVisita.data,
          hora_agendada: dadosVisita.hora,
          local_visita: dadosVisita.local,
          responsaveis_visita: dadosVisita.responsaveis,
          status: 'Agendada',
          tipo_resultado: 'Pendente',
          interacao_origem_id: interacao.id,
        });
      }

      const analise = analisarResultadosInteracao(
        data.resultados,
        data.clima,
        data.area_responsavel,
        data.tipos_interacao
      );

      if (analise.geraAlerta && cedente) {
        const descricaoAlerta = gerarDescricaoAlerta(data, cedente, analise);
        const acaoSugerida = definirAcaoSugerida(analise, data.area_responsavel);
        const tipoContato = definirTipoContato(analise);

        await base44.entities.Alerta.create({
          tipo: analise.tipoAlerta,
          prioridade: analise.prioridadeAlerta,
          cedente_id: data.cedente_id,
          cedente_nome: data.cedente_nome,
          sacado_id: data.sacado_id || null,
          sacado_nome: data.sacado_nome || null,
          descricao: descricaoAlerta,
          acao_sugerida: acaoSugerida,
          tipo_contato_sugerido: tipoContato,
          status: 'Novo',
        });
      }

      if (cedente && (analise.requereAcaoImediata || analise.impactoCredito)) {
        const atualizacoes = {};
        
        if (analise.impactoRelacionamento < -5) {
          atualizacoes.media_indice_atrito = Math.min(100, (cedente.media_indice_atrito || 0) + 10);
        }

        if (analise.riscoChurn > 50) {
          atualizacoes.conflitos_totais = (cedente.conflitos_totais || 0) + 1;
        }

        if (Object.keys(atualizacoes).length > 0) {
          await base44.entities.Cedente.update(cedente.id, atualizacoes);
        }
      }

      if (sacado && (analise.requereAcaoImediata || analise.impactoCredito)) {
        const atualizacoes = {};
        
        if (analise.impactoRelacionamento < -5) {
          atualizacoes.indice_atrito = Math.min(100, (sacado.indice_atrito || 0) + 10);
        }

        if (analise.riscoChurn > 50) {
          atualizacoes.soma_conflitos = (sacado.soma_conflitos || 0) + 1;
        }

        atualizacoes.soma_interacoes = (sacado.soma_interacoes || 0) + 1;

        if (eCritica) {
          atualizacoes.flag_critico = true;
          atualizacoes.flag_atencao = false;
          atualizacoes.flag_saudavel = false;
        }

        if (Object.keys(atualizacoes).length > 0) {
          await base44.entities.Sacado.update(sacado.id, atualizacoes);
        }
      }

      return interacao;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['visitas'] });
      toast.success(visitaAgendadaSelecionada ? 'Interação e visita registradas!' : 'Interação registrada e métricas atualizadas!');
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
    
    const tiposProblematicos = ['bloqueio', 'protesto', 'cancelada', 'erro', 'falha', 'reclamação', 
                                'contestou', 'ameaçou', 'problema', 'dificuldade', 'hostil', 'negado'];
    data.tipos_interacao.forEach(tipo => {
      if (tiposProblematicos.some(p => tipo.toLowerCase().includes(p))) peso += 2;
    });
    
    if (data.resultados.includes('Cliente ameaçou encerrar relação')) peso += 5;
    if (data.resultados.includes('Cliente efetivamente encerrou relação')) peso += 10;
    
    const impactosNegativos = data.impactos.filter(i => 
      i.includes('Prejudicou') || i.includes('injustiça') || i.includes('Reduziu') || i.includes('negligenciado')
    );
    peso += impactosNegativos.length * 2;
    
    return Math.min(peso, 10);
  };

  const verificarSePositiva = (data) => {
    const tiposPositivos = ['feedback positivo', 'elogio', 'pagamento confirmado', 'acordo firmado', 
                           'melhoria', 'satisfeito', 'aprovado', 'resolvido'];
    const temTipoPositivo = data.tipos_interacao.some(tipo => 
      tiposPositivos.some(p => tipo.toLowerCase().includes(p))
    );
    
    const impactosPositivos = data.impactos.filter(i => 
      i.includes('Fortaleceu') || i.includes('justiça') || i.includes('Aumentou') || i.includes('valorizado')
    );
    
    return temTipoPositivo || impactosPositivos.length > 0 || 
           (data.clima === 'Suave' && data.resultados.some(r => r.includes('Resolvido') || r.includes('satisfeito')));
  };

  const verificarSeCritica = (data) => {
    return data.clima === 'Crítico' ||
           data.tipos_interacao.some(t => t.includes('Protesto') || t.includes('Bloqueio') || t.includes('ameaçou')) ||
           data.resultados.includes('Cliente ameaçou encerrar relação') ||
           data.resultados.includes('Protesto autorizado');
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const entidadeId = tipoEntidade === 'cedente' ? cedenteId : sacadoId;
    const entidadeNome = tipoEntidade === 'cedente' ? cedenteNome : sacadoNome;

    if (!entidadeId || !area || tiposSelecionados.length === 0 || !clima) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    if (visitaAgendadaSelecionada && tipoEntidade === 'cedente' && (!dadosVisita.data || !dadosVisita.local)) {
      toast.error('Preencha data e local da visita agendada');
      return;
    }

    criarInteracaoMutation.mutate({
      cedente_id: tipoEntidade === 'cedente' ? cedenteId : (sacado?.cedente_id || null),
      cedente_nome: tipoEntidade === 'cedente' ? cedenteNome : (sacado?.cedente_nome || null),
      sacado_id: tipoEntidade === 'sacado' ? sacadoId : null,
      sacado_nome: tipoEntidade === 'sacado' ? sacadoNome : null,
      titulo_id: tituloId || null,
      area_responsavel: area,
      tipos_interacao: tiposSelecionados,
      clima,
      resultados: resultadosSelecionados,
      impactos: impactosSelecionados,
      observacao: observacao.trim() || null,
    });
  };

  const podeSubmeter = (tipoEntidade === 'cedente' ? cedenteId : sacadoId) && area && tiposSelecionados.length > 0 && clima;

  const setorUsuario = user?.setor;
  if (!setorUsuario) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50/30 to-slate-50">
        <div className="p-6 md:p-8">
          <div className="max-w-4xl mx-auto text-center py-12">
            <p className="text-slate-400">Carregando...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate(createPageUrl('ListaInteracoes'))}
              className="hover:bg-green-50"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-600 to-green-700 flex items-center justify-center shadow-xl shadow-green-500/20">
                <Save className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Nova Interação</h1>
                <p className="text-slate-600 mt-1">Registro contextual • Atualização em tempo real • {setorUsuario}</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent pb-4">
                <CardTitle className="text-lg font-bold text-slate-900">
                  1. Tipo de Interação <Badge variant="outline" className="ml-2 text-red-600 border-red-300">Obrigatório</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                <div className="flex gap-3 mb-5">
                  <Button
                    type="button"
                    variant={tipoEntidade === 'cedente' ? 'default' : 'outline'}
                    onClick={() => setTipoEntidade('cedente')}
                    className={tipoEntidade === 'cedente' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                  >
                    <Building2 className="w-4 h-4 mr-2" />
                    Com Cedente
                  </Button>
                  <Button
                    type="button"
                    variant={tipoEntidade === 'sacado' ? 'default' : 'outline'}
                    onClick={() => setTipoEntidade('sacado')}
                    className={tipoEntidade === 'sacado' ? 'bg-purple-600 hover:bg-purple-700' : ''}
                  >
                    <User className="w-4 h-4 mr-2" />
                    Com Sacado
                  </Button>
                </div>
                <SeletorEntidades
                  tipoEntidade={tipoEntidade}
                  cedenteId={cedenteId}
                  setCedenteId={setCedenteId}
                  sacadoId={sacadoId}
                  setSacadoId={setSacadoId}
                  tituloId={tituloId}
                  setTituloId={setTituloId}
                  cedentes={cedentes}
                  sacados={sacados}
                  titulos={titulos}
                />
              </CardContent>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent pb-4">
                <CardTitle className="text-lg font-bold text-slate-900">
                  2. Área que está registrando <Badge variant="outline" className="ml-2 text-red-600 border-red-300">Obrigatório</Badge>
                </CardTitle>
                <p className="text-sm text-slate-600 mt-2">
                  Os campos seguintes se adaptarão conforme a área selecionada
                </p>
              </CardHeader>
              <CardContent className="pt-5">
                <SeletorArea area={area} setArea={setArea} />
              </CardContent>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent pb-4">
                <CardTitle className="text-lg font-bold text-slate-900">
                  3. Tipo de interação <Badge variant="outline" className="ml-2 text-amber-600 border-amber-300">Múltipla escolha</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                <CheckboxGroupDinamico
                  area={area}
                  selected={tiposSelecionados}
                  onChange={setTiposSelecionados}
                />
                {visitaAgendadaSelecionada && tipoEntidade === 'cedente' && (
                  <CamposVisitaAgendada 
                    dadosVisita={dadosVisita}
                    setDadosVisita={setDadosVisita}
                  />
                )}
              </CardContent>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent pb-4">
                <CardTitle className="text-lg font-bold text-slate-900">
                  4. Clima da interação <Badge variant="outline" className="ml-2 text-red-600 border-red-300">Obrigatório</Badge>
                </CardTitle>
                <p className="text-sm text-slate-600 mt-2">
                  Contexto específico para {area || '(selecione uma área)'}
                </p>
              </CardHeader>
              <CardContent className="pt-5">
                <SeletorClimaDinamico area={area} clima={clima} setClima={setClima} />
              </CardContent>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50 to-transparent pb-4">
                <CardTitle className="text-lg font-bold text-slate-900">
                  5. Resultado da interação <Badge className="ml-2 bg-blue-500 text-white">Alimenta dashboard & análises</Badge>
                </CardTitle>
                <p className="text-sm text-blue-700 mt-2 font-medium">
                  ⚡ Este campo atualiza métricas, alertas e análises preditivas em tempo real
                </p>
              </CardHeader>
              <CardContent className="pt-5">
                <ResultadosDinamicos
                  area={area}
                  selected={resultadosSelecionados}
                  onChange={setResultadosSelecionados}
                />
              </CardContent>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent pb-4">
                <CardTitle className="text-lg font-bold text-slate-900">
                  6. Impacto percebido na relação <Badge variant="outline" className="ml-2 text-slate-500 border-slate-300">Múltipla escolha</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                <div className="grid gap-3">
                  {impactos.map((impacto) => {
                    const isSelected = impactosSelecionados.includes(impacto.valor);
                    return (
                      <label
                        key={impacto.valor}
                        className={`
                          flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200
                          ${isSelected 
                            ? 'border-blue-500 bg-blue-50 shadow-md' 
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 hover:shadow-sm'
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

            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent pb-4">
                <CardTitle className="text-lg font-bold text-slate-900">
                  7. Observação <Badge variant="outline" className="ml-2 text-slate-500 border-slate-300">Opcional</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                <Textarea
                  placeholder="Contexto adicional (máximo 200 caracteres)..."
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value.slice(0, 200))}
                  className="min-h-20 border-slate-200 focus:border-green-500 focus:ring-green-500"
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
                className="flex-1 h-12 hover:bg-slate-100"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={!podeSubmeter || criarInteracaoMutation.isPending}
                className="flex-1 h-12 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 shadow-lg shadow-green-500/30"
              >
                {criarInteracaoMutation.isPending ? 'Salvando...' : (
                  <>
                    <Save className="w-5 h-5 mr-2" />
                    Registrar Interação
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}