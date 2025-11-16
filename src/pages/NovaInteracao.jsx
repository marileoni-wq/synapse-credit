import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, MessageSquare, Plus } from "lucide-react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import SeletorArea from "../components/interacoes/SeletorArea";
import CheckboxGroupDinamico from "../components/interacoes/CheckboxGroupDinamico";
import SeletorClimaDinamico from "../components/interacoes/SeletorClimaDinamico";
import ResultadosDinamicos from "../components/interacoes/ResultadosDinamicos";
import SeletorEntidades from "../components/interacoes/SeletorEntidades";
import CamposVisitaAgendada from "../components/interacoes/CamposVisitaAgendada";
import { verificarAlertaInteracao } from "@/components/utils/verificarAlertas";

export default function NovaInteracao() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tipoEntidade, setTipoEntidade] = useState('Cedente');
  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [tituloId, setTituloId] = useState('');
  const [areaResponsavel, setAreaResponsavel] = useState('');
  const [tiposInteracao, setTiposInteracao] = useState([]);
  const [clima, setClima] = useState('');
  const [resultados, setResultados] = useState([]);
  const [impactos, setImpactos] = useState([]);
  const [observacao, setObservacao] = useState('');
  
  const [dadosVisita, setDadosVisita] = useState({
    dataAgendada: '',
    horaAgendada: '',
    localVisita: '',
    responsaveisVisita: [],
  });

  const [showNovoCedente, setShowNovoCedente] = useState(false);
  const [showNovoSacado, setShowNovoSacado] = useState(false);
  const [novoCedenteNome, setNovoCedenteNome] = useState('');
  const [novoSacadoNome, setNovoSacadoNome] = useState('');

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados', cedenteId],
    queryFn: () => base44.entities.Sacado.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId && (tipoEntidade === 'Sacado' || !!sacadoId),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos', sacadoId],
    queryFn: () => base44.entities.Titulo.filter({ sacado_id: sacadoId }),
    enabled: !!sacadoId,
  });

  const criarCedenteMutation = useMutation({
    mutationFn: async (nome) => {
      return await base44.entities.Cedente.create({
        nome,
        health_cedente: 'Saudável',
        quantidade_sacados: 0,
        sacados_criticos: 0,
        sacados_atencao: 0,
        sacados_saudaveis: 0,
        percentual_sacados_criticos: 0,
        percentual_sacados_atencao: 0,
        percentual_sacados_saudaveis: 0,
        media_indice_atrito: 0,
        media_percentual_problematicos: 0,
        valor_em_aberto: 0,
        percentual_limite_utilizado: 0,
        conflitos_totais: 0,
        interacoes_totais: 0,
        status_atividade: 'Ativo',
      });
    },
    onSuccess: (cedente) => {
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      setCedenteId(cedente.id);
      setShowNovoCedente(false);
      toast.success('Cedente criado com sucesso!');
    },
  });

  const criarSacadoMutation = useMutation({
    mutationFn: async (nome) => {
      const cedente = cedentes.find(c => c.id === cedenteId);
      return await base44.entities.Sacado.create({
        nome,
        cedente_id: cedenteId,
        cedente_nome: cedente?.nome || '',
        health_sacado: 'Saudável',
        flag_sacado_saudavel: true,
        flag_sacado_atencao: false,
        flag_sacado_critico: false,
        quantidade_titulos_total: 0,
        soma_interacoes: 0,
        soma_conflitos: 0,
        soma_duvidas: 0,
        indice_atrito: 0,
      });
    },
    onSuccess: (sacado) => {
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      setSacadoId(sacado.id);
      setShowNovoSacado(false);
      toast.success('Sacado criado com sucesso!');
    },
  });

  const criarInteracaoMutation = useMutation({
    mutationFn: async (data) => {
      const pesoAtrito = calcularPesoAtrito(data.tipos_interacao, data.clima, data.resultados, data.impactos);
      const eCritica = clima === 'Crítico' || 
                       tiposInteracao.some(t => t.includes('Conflito') || t.includes('protesto')) ||
                       resultados.some(r => r.includes('encerrar') || r.includes('ameaçou'));
      const ePositiva = clima === 'Suave' || 
                        tiposInteracao.some(t => t.includes('Elogio') || t.includes('positivo')) ||
                        resultados.includes('Resolvido no primeiro contato');

      const interacao = await base44.entities.Interacao.create({
        ...data,
        peso_atrito: pesoAtrito,
        e_critica: eCritica,
        e_positiva: ePositiva,
      });

      // PROCESSAR RESULTADOS ESPECIAIS
      const aumentarLimite = data.resultados?.includes('Aumento de limite solicitado pelo Cedente');
      const agendarVisita = data.resultados?.includes('Necessidade de visita in loco identificada');

      if (aumentarLimite) {
        const cedente = cedentes.find(c => c.id === data.cedente_id);
        if (cedente?.limite_credito) {
          const novoLimite = cedente.limite_credito * 1.15;
          await base44.entities.Cedente.update(cedente.id, {
            limite_credito: novoLimite
          });
          toast.success(`Limite do cedente aumentado em 15% para R$ ${(novoLimite / 1000).toFixed(0)}k`);
        }
      }

      if (agendarVisita && dadosVisita.dataAgendada) {
        await base44.entities.VisitaEmLoco.create({
          cedente_id: data.cedente_id,
          cedente_nome: data.cedente_nome,
          data_agendada: dadosVisita.dataAgendada,
          hora_agendada: dadosVisita.horaAgendada || '09:00',
          local_visita: dadosVisita.localVisita || 'A definir',
          responsaveis_visita: dadosVisita.responsaveisVisita || [],
          status: 'Agendada',
          interacao_origem_id: interacao.id,
        });
        toast.info('📍 Visita in loco agendada com sucesso!');
      }

      // Verificar e gerar alertas se for interação crítica
      if (eCritica) {
        const cedente = cedentes.find(c => c.id === data.cedente_id);
        if (cedente) {
          await verificarAlertaInteracao(interacao, cedente);
        }
      }

      return interacao;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
      toast.success('Interação registrada com sucesso!');
      navigate(createPageUrl('ListaInteracoes'));
    },
    onError: () => {
      toast.error('Erro ao registrar interação');
    },
  });

  const calcularPesoAtrito = (tipos, clima, resultados, impactos) => {
    let peso = 0;

    // Peso base por tipo (0-3)
    if (tipos.includes('Dúvida de cobrança')) peso += 1;
    if (tipos.includes('Reclamação / Insatisfação')) peso += 2;
    if (tipos.includes('Conflito / Discussão tensa')) peso += 3;
    if (tipos.includes('Pedido de protesto')) peso += 3;
    if (tipos.includes('Pedido de renegociação')) peso += 2;

    // Peso por clima (0-4)
    const climaPesos = {
      'Suave': 0,
      'Neutro': 1,
      'Tenso': 3,
      'Crítico': 4
    };
    peso += climaPesos[clima] || 0;

    // Peso por resultado (0-3)
    if (resultados.includes('Escalado internamente')) peso += 1;
    if (resultados.includes('Cliente ameaçou encerrar relação')) peso += 3;
    if (resultados.includes('Cliente efetivamente encerrou relação')) peso += 3;

    // Reduzir peso se resolvido bem
    if (resultados.includes('Resolvido no primeiro contato')) peso = Math.max(0, peso - 2);

    return Math.min(10, peso);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!cedenteId || !areaResponsavel || tiposInteracao.length === 0 || !clima) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    const cedente = cedentes.find(c => c.id === cedenteId);
    const sacado = sacados.find(s => s.id === sacadoId);

    criarInteracaoMutation.mutate({
      cedente_id: cedenteId,
      cedente_nome: cedente?.nome || '',
      sacado_id: sacadoId || null,
      sacado_nome: sacado?.nome || null,
      titulo_id: tituloId || null,
      area_responsavel: areaResponsavel,
      tipos_interacao: tiposInteracao,
      clima,
      resultados,
      impactos,
      observacao,
    });
  };

  const agendarVisitaSelecionado = resultados.includes('Necessidade de visita in loco identificada');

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
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Registrar Interação</h1>
              <p className="text-slate-600 mt-1">CS, Cobrança, Operacional ou Crédito</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                Tipo e Contexto
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-6">
              <SeletorArea areaResponsavel={areaResponsavel} setAreaResponsavel={setAreaResponsavel} />
              
              <SeletorEntidades
                tipoEntidade={tipoEntidade}
                setTipoEntidade={setTipoEntidade}
                cedenteId={cedenteId}
                setCedenteId={setCedenteId}
                sacadoId={sacadoId}
                setSacadoId={setSacadoId}
                tituloId={tituloId}
                setTituloId={setTituloId}
                cedentes={cedentes}
                sacados={sacados}
                titulos={titulos}
                onNovoCedente={() => setShowNovoCedente(true)}
                onNovoSacado={() => setShowNovoSacado(true)}
              />
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                Detalhes da Interação
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-6">
              <CheckboxGroupDinamico
                area={areaResponsavel}
                selected={tiposInteracao}
                onChange={setTiposInteracao}
              />

              <SeletorClimaDinamico
                area={areaResponsavel}
                clima={clima}
                setClima={setClima}
              />

              <ResultadosDinamicos
                area={areaResponsavel}
                selected={resultados}
                onChange={setResultados}
              />

              {agendarVisitaSelecionado && (
                <CamposVisitaAgendada
                  dadosVisita={dadosVisita}
                  setDadosVisita={setDadosVisita}
                />
              )}

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">
                  Observações Adicionais (Opcional)
                </Label>
                <Textarea
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Detalhes relevantes sobre a interação..."
                  className="h-24"
                />
              </div>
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
              disabled={criarInteracaoMutation.isPending}
              className="flex-1 bg-purple-600 hover:bg-purple-700"
            >
              {criarInteracaoMutation.isPending ? 'Salvando...' : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Registrar Interação
                </>
              )}
            </Button>
          </div>
        </form>
      </div>

      <Dialog open={showNovoCedente} onOpenChange={setShowNovoCedente}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Novo Cedente</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome do Cedente</Label>
              <Input
                value={novoCedenteNome}
                onChange={(e) => setNovoCedenteNome(e.target.value)}
                placeholder="Nome da empresa"
              />
            </div>
            <Button
              onClick={() => criarCedenteMutation.mutate(novoCedenteNome)}
              disabled={!novoCedenteNome || criarCedenteMutation.isPending}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Criar Cedente
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showNovoSacado} onOpenChange={setShowNovoSacado}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Novo Sacado</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome do Sacado</Label>
              <Input
                value={novoSacadoNome}
                onChange={(e) => setNovoSacadoNome(e.target.value)}
                placeholder="Nome da empresa"
              />
            </div>
            <Button
              onClick={() => criarSacadoMutation.mutate(novoSacadoNome)}
              disabled={!novoSacadoNome || !cedenteId || criarSacadoMutation.isPending}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Criar Sacado
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}