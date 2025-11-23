import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Building2, TrendingUp, AlertCircle, CheckCircle2, Users, 
  FileText, DollarSign, Percent, Calendar, Target, Edit, Trash2,
  Lock, Unlock, MapPin, Sparkles
} from "lucide-react";
import { formatarValor, formatarCNPJ } from "@/components/utils/formatters";
import { excluirCedenteComConsistencia } from "@/components/utils/consistenciaDados";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import PageHeader from "../components/navigation/PageHeader";
import EditarCedenteModal from "../components/cedentes/EditarCedenteModal";
import InsightCedente from "../components/cedentes/InsightCedente";
import ModalDesbloquearLimite from "../components/detalhes/ModalDesbloquearLimite";
import ListaParcelasEntidade from "../components/parcelas/ListaParcelasEntidade";
import FeedAtividadesFiltrado from "../components/detalhes/FeedAtividadesFiltrado";
import NotasTimeline from "../components/comunicacao/NotasTimeline";
import TarefasCard from "../components/comunicacao/TarefasCard";
import CardDadosSerasa from "../components/serasa/CardDadosSerasa";
import GerenciadorArquivos from "../components/arquivos/GerenciadorArquivos";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const healthColors = {
  'Saudável': 'bg-green-100 text-green-800 border-green-200',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-red-100 text-red-800 border-red-200',
};

const arquetipoColors = {
  'Expansão Estruturada': 'bg-emerald-100 text-emerald-800',
  'Conservador Consistente': 'bg-blue-100 text-blue-800',
  'Sensível a Condições': 'bg-amber-100 text-amber-800',
  'Transacional de Baixo Engajamento': 'bg-slate-100 text-slate-800',
  'Crítico em Ajuste': 'bg-red-100 text-red-800',
};

export default function DetalhesCedenteNovo() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const cedenteId = urlParams.get('id');

  const [mostrarModalEditar, setMostrarModalEditar] = useState(false);
  const [mostrarModalDesbloquear, setMostrarModalDesbloquear] = useState(false);
  const [mostrarConfirmacaoExcluir, setMostrarConfirmacaoExcluir] = useState(false);

  const { data: cedente, isLoading } = useQuery({
    queryKey: ['cedente', cedenteId],
    queryFn: async () => {
      const cedentes = await base44.entities.Cedente.list();
      return cedentes.find(c => c.id === cedenteId);
    },
    enabled: !!cedenteId,
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados', cedenteId],
    queryFn: () => base44.entities.Sacado.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId,
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos', cedenteId],
    queryFn: () => base44.entities.Titulo.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId,
  });

  const { data: todasParcelas = [] } = useQuery({
    queryKey: ['parcelas'],
    queryFn: () => base44.entities.Parcela.list(),
  });

  const { data: oportunidades = [] } = useQuery({
    queryKey: ['oportunidades', cedenteId],
    queryFn: () => base44.entities.Oportunidade.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId,
  });

  const excluirCedenteMutation = useMutation({
    mutationFn: () => excluirCedenteComConsistencia(cedenteId),
    onSuccess: () => {
      toast.success('Cedente excluído com sucesso!');
      navigate(createPageUrl('Cedentes'));
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao excluir cedente');
    },
  });

  if (isLoading || !cedente) {
    return <div className="p-8 text-center">Carregando...</div>;
  }

  const tituloIds = titulos.map(t => t.id);
  const parcelas = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));
  
  const sacadosCriticos = sacados.filter(s => s.health_sacado === 'Crítico' || s.flag_sacado_critico).length;
  const sacadosAtencao = sacados.filter(s => s.health_sacado === 'Atenção' || s.flag_sacado_atencao).length;
  
  const titulosAtrasados = titulos.filter(t => t.status === 'Em Atraso').length;
  const titulosAbertos = titulos.filter(t => t.status === 'Aberto').length;

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const parcelasVencidas = parcelas.filter(p => 
    p.status !== 'Paga' && new Date(p.data_vencimento) < hoje
  );

  const proximaOportunidade = oportunidades
    .filter(o => o.status === 'Nova' && o.data_vencimento_mais_proxima)
    .sort((a, b) => new Date(a.data_vencimento_mais_proxima) - new Date(b.data_vencimento_mais_proxima))[0];

  const breadcrumbs = [
    { label: "Cedentes", url: createPageUrl("Cedentes") },
    { label: cedente.nome }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-50">
      <div className="p-4 md:p-6 lg:p-8">
        <div className="max-w-[1600px] mx-auto space-y-6">
          <PageHeader
            titulo={cedente.nome}
            subtitulo={formatarCNPJ(cedente.documento)}
            icon={Building2}
            breadcrumbs={breadcrumbs}
            voltarPara={createPageUrl("Cedentes")}
            voltarLabel="Voltar para Cedentes"
          />

          {/* HERO DO CEDENTE */}
          <Card className="bg-gradient-to-br from-white via-blue-50/30 to-white border-0 shadow-2xl overflow-hidden">
            <CardContent className="p-8">
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Coluna 1: Info Principal */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900 mb-2">{cedente.razao_social || cedente.nome}</h2>
                      <div className="flex items-center gap-3 flex-wrap">
                        <Badge className={`${healthColors[cedente.health_cedente]} border px-4 py-1.5 text-base font-semibold`}>
                          {cedente.health_cedente === 'Saudável' && <CheckCircle2 className="w-4 h-4 mr-2" />}
                          {cedente.health_cedente === 'Atenção' && <AlertCircle className="w-4 h-4 mr-2" />}
                          {cedente.health_cedente === 'Crítico' && <AlertCircle className="w-4 h-4 mr-2" />}
                          {cedente.health_cedente}
                        </Badge>
                        {cedente.arquetipo_sugerido && (
                          <Badge className={`${arquetipoColors[cedente.arquetipo_sugerido]} px-3 py-1`}>
                            {cedente.arquetipo_sugerido}
                          </Badge>
                        )}
                        {cedente.limite_bloqueado && (
                          <Badge className="bg-red-600 text-white px-3 py-1 flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            Bloqueado
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => setMostrarModalEditar(true)}
                        size="sm"
                        variant="outline"
                        className="border-blue-300 text-blue-700 hover:bg-blue-50"
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Editar
                      </Button>
                      <Button
                        onClick={() => setMostrarConfirmacaoExcluir(true)}
                        size="sm"
                        variant="outline"
                        className="border-red-300 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Excluir
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <DollarSign className="w-4 h-4 text-blue-600" />
                        <p className="text-xs text-blue-700 font-medium">Limite de Crédito</p>
                      </div>
                      <p className="text-xl font-bold text-blue-900">{formatarValor(cedente.limite_credito)}</p>
                    </div>

                    <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="w-4 h-4 text-emerald-600" />
                        <p className="text-xs text-emerald-700 font-medium">Faturamento Mensal</p>
                      </div>
                      <p className="text-xl font-bold text-emerald-900">
                        {cedente.faturamento_mensal ? formatarValor(cedente.faturamento_mensal) : 'Não informado'}
                      </p>
                    </div>

                    <div className={`rounded-xl p-4 ${
                      (cedente.percentual_limite_utilizado || 0) >= 90 
                        ? 'bg-gradient-to-br from-red-50 to-red-100/50' 
                        : 'bg-gradient-to-br from-amber-50 to-amber-100/50'
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        <Percent className={`w-4 h-4 ${
                          (cedente.percentual_limite_utilizado || 0) >= 90 ? 'text-red-600' : 'text-amber-600'
                        }`} />
                        <p className={`text-xs font-medium ${
                          (cedente.percentual_limite_utilizado || 0) >= 90 ? 'text-red-700' : 'text-amber-700'
                        }`}>Limite Utilizado</p>
                      </div>
                      <p className={`text-xl font-bold ${
                        (cedente.percentual_limite_utilizado || 0) >= 90 ? 'text-red-900' : 'text-amber-900'
                      }`}>
                        {(cedente.percentual_limite_utilizado || 0).toFixed(1)}%
                      </p>
                    </div>

                    <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Building2 className="w-4 h-4 text-purple-600" />
                        <p className="text-xs text-purple-700 font-medium">Segmento</p>
                      </div>
                      <p className="text-sm font-bold text-purple-900">{cedente.segmento_cedente || 'N/A'}</p>
                    </div>
                  </div>

                  {cedente.cnae_descricao && (
                    <div className="bg-slate-50 rounded-lg p-4">
                      <p className="text-sm text-slate-700"><strong>CNAE:</strong> {cedente.cnae_principal} - {cedente.cnae_descricao}</p>
                    </div>
                  )}
                </div>

                {/* Coluna 2: Ações Principais */}
                <div className="space-y-3">
                  {cedente.limite_bloqueado && (
                    <Button
                      onClick={() => setMostrarModalDesbloquear(true)}
                      className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-lg"
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      Análise de Desbloqueio
                    </Button>
                  )}
                  
                  {cedente.health_cedente === 'Crítico' && !cedente.limite_bloqueado && (
                    <Button
                      className="w-full bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white shadow-lg"
                    >
                      <MapPin className="w-4 h-4 mr-2" />
                      Agendar Visita Urgente
                    </Button>
                  )}

                  {proximaOportunidade && (
                    <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-lg p-4 border border-cyan-200">
                      <div className="flex items-center gap-2 mb-2">
                        <Target className="w-4 h-4 text-cyan-700" />
                        <p className="text-xs text-cyan-700 font-semibold">Próxima Oportunidade</p>
                      </div>
                      <p className="text-sm font-bold text-cyan-900 mb-1">{proximaOportunidade.titulo_curto}</p>
                      <p className="text-xs text-cyan-700">
                        {formatarValor(proximaOportunidade.valor_potencial)} • {proximaOportunidade.periodo_relevante}
                      </p>
                    </div>
                  )}

                  <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-4 border border-slate-200 space-y-2">
                    <p className="text-xs text-slate-600 font-medium">Informações de Contato</p>
                    {cedente.email_contato && (
                      <p className="text-sm text-slate-900">{cedente.email_contato}</p>
                    )}
                    {cedente.telefone_contato && (
                      <p className="text-sm text-slate-900">{cedente.telefone_contato}</p>
                    )}
                    {cedente.gestor_responsavel && (
                      <p className="text-xs text-slate-600">Gestor: {cedente.gestor_responsavel}</p>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* VISÃO RÁPIDA DE RISCO E OPORTUNIDADES */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-white border-slate-200 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Volume em Aberto</p>
                    <p className="text-2xl font-bold text-slate-900">{formatarValor(cedente.valor_em_aberto)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <Users className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Sacados</p>
                    <p className="text-2xl font-bold text-slate-900">{sacados.length}</p>
                    {sacadosCriticos > 0 && (
                      <p className="text-xs text-red-600 font-semibold">{sacadosCriticos} crítico(s)</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                    <FileText className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Títulos Ativos</p>
                    <p className="text-2xl font-bold text-slate-900">{titulosAbertos + titulosAtrasados}</p>
                    {titulosAtrasados > 0 && (
                      <p className="text-xs text-red-600 font-semibold">{titulosAtrasados} atrasado(s)</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                    <AlertCircle className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Parcelas Vencidas</p>
                    <p className="text-2xl font-bold text-slate-900">{parcelasVencidas.length}</p>
                    {parcelasVencidas.length > 0 && (
                      <p className="text-xs text-red-600 font-semibold">
                        {formatarValor(parcelasVencidas.reduce((s, p) => s + p.valor, 0))}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* TÍTULOS E PARCELAS */}
          <Tabs defaultValue="titulos" className="space-y-6">
            <TabsList className="bg-white border border-slate-200">
              <TabsTrigger value="titulos">Títulos ({titulos.length})</TabsTrigger>
              <TabsTrigger value="parcelas">Parcelas ({parcelas.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="titulos">
              <Card className="bg-white border-slate-200 shadow-lg">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-lg font-bold text-slate-900">Títulos do Cedente</CardTitle>
                </CardHeader>
                <CardContent className="pt-5">
                  {titulos.length === 0 ? (
                    <p className="text-slate-500 text-center py-8">Nenhum título cadastrado</p>
                  ) : (
                    <div className="space-y-3">
                      {titulos.slice(0, 10).map(titulo => (
                        <div key={titulo.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <p className="font-bold text-slate-900">{titulo.numero_titulo}</p>
                              <Badge className={`${statusColors[titulo.status] || 'bg-slate-100'} text-xs`}>
                                {titulo.status}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-slate-600">
                              <span>Valor: {formatarValor(titulo.valor_nominal)}</span>
                              <span>Vence: {format(new Date(titulo.data_vencimento), 'dd/MM/yyyy', { locale: ptBR })}</span>
                              {titulo.created_date && (
                                <span className="text-xs text-slate-500">
                                  Criado: {format(new Date(titulo.created_date), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                      {titulos.length > 10 && (
                        <p className="text-sm text-slate-500 text-center pt-2">
                          + {titulos.length - 10} título(s) adicional(is)
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="parcelas">
              <ListaParcelasEntidade tipo="Cedente" entidadeId={cedenteId} entidadeNome={cedente.nome} />
            </TabsContent>
          </Tabs>

          {/* RELACIONAMENTO E IA */}
          <Card className="bg-gradient-to-br from-indigo-50 via-purple-50/30 to-indigo-50 border-indigo-200 shadow-xl">
            <CardHeader className="border-b border-indigo-100">
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                Insight de Relacionamento
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <InsightCedente cedenteId={cedenteId} />
            </CardContent>
          </Card>

          {/* ATIVIDADES, TAREFAS E NOTAS */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <FeedAtividadesFiltrado entidadeId={cedenteId} tipoEntidade="Cedente" />
            </div>
            <div className="space-y-6">
              <TarefasCard tipoEntidade="Cedente" entidadeId={cedenteId} entidadeNome={cedente.nome} />
              <NotasTimeline tipoEntidade="Cedente" entidadeId={cedenteId} entidadeNome={cedente.nome} />
            </div>
          </div>

          {/* ARQUIVOS E SERASA (PARTE INFERIOR) */}
          <div className="grid lg:grid-cols-2 gap-6">
            <CardDadosSerasa tipoEntidade="Cedente" entidadeId={cedenteId} />
            <GerenciadorArquivos tipoEntidade="Cedente" entidadeId={cedenteId} entidadeNome={cedente.nome} />
          </div>
        </div>
      </div>

      {mostrarModalEditar && (
        <EditarCedenteModal
          cedente={cedente}
          onClose={() => setMostrarModalEditar(false)}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['cedente', cedenteId] })}
        />
      )}

      {mostrarModalDesbloquear && (
        <ModalDesbloquearLimite
          cedente={cedente}
          onClose={() => setMostrarModalDesbloquear(false)}
        />
      )}

      <AlertDialog open={mostrarConfirmacaoExcluir} onOpenChange={setMostrarConfirmacaoExcluir}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão do cedente</AlertDialogTitle>
            <AlertDialogDescription>
              Você está prestes a excluir o cedente <strong>{cedente.nome}</strong>.
              <br /><br />
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="font-semibold text-amber-900 mb-2">⚠️ Esta ação é irreversível e irá excluir:</p>
                <ul className="list-disc list-inside text-sm text-amber-800 space-y-1">
                  <li>{titulos.length} título(s)</li>
                  <li>{sacados.length} sacado(s)</li>
                  <li>{parcelas.length} parcela(s)</li>
                  <li>Todas as interações, alertas, notas e tarefas vinculadas</li>
                </ul>
              </div>
              <br />
              Tem certeza que deseja continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => excluirCedenteMutation.mutate()}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirCedenteMutation.isPending}
            >
              {excluirCedenteMutation.isPending ? 'Excluindo...' : 'Excluir Cedente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const statusColors = {
  'Pago': 'bg-emerald-500 text-white',
  'Aberto': 'bg-blue-500 text-white',
  'Em Atraso': 'bg-rose-500 text-white',
  'Cancelado': 'bg-slate-400 text-white',
};