import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Users,
  Building2,
  TrendingDown,
  AlertTriangle,
  FileText,
  Calendar,
  MessageSquare,
  TrendingUp,
  CheckCircle,
  Edit,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import PageHeader from "../components/navigation/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { recalcularValoresAberto } from "@/components/utils/recalcularValorAberto";
import { calcularHealthSacado } from "@/components/utils/healthCalculator";
import { formatarValor } from "@/components/utils/formatters";
import CardDadosSerasa from "../components/serasa/CardDadosSerasa";
import GerenciadorArquivos from "../components/arquivos/GerenciadorArquivos";
import TarefasCard from "../components/comunicacao/TarefasCard";
import NotasTimeline from "../components/comunicacao/NotasTimeline";
import EditarSacadoModal from "../components/sacados/EditarSacadoModal";
import ValorComTooltip from "../components/detalhes/ValorComTooltip";
import IndicadorCompletude from "../components/detalhes/IndicadorCompletude";
import BotoesAcaoContextuais from "../components/detalhes/BotoesAcaoContextuais";
import FeedAtividadesFiltrado from "../components/detalhes/FeedAtividadesFiltrado";
import ListaParcelasEntidade from "../components/parcelas/ListaParcelasEntidade";
import { excluirSacadoComConsistencia } from "@/components/utils/consistenciaDados";
import { toast } from "sonner";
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

const healthColors = {
  Saudável: "bg-emerald-500 text-white shadow-emerald-500/30",
  Atenção: "bg-amber-500 text-white shadow-amber-500/30",
  Crítico: "bg-rose-500 text-white shadow-rose-500/30",
};

const statusColors = {
  Pago: "bg-green-100 text-green-800 border-green-200",
  Aberto: "bg-blue-100 text-blue-800 border-blue-200",
  "Em Atraso": "bg-red-100 text-red-800 border-red-200",
};

export default function DetalhesSacado() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const sacadoId = urlParams.get("id");
  const origem = urlParams.get('origem');
  const cedenteOrigemId = urlParams.get('cedenteId');
  const [health, setHealth] = React.useState("Atenção");
  const [editandoSacado, setEditandoSacado] = useState(false);
  const [mostrarConfirmacaoExcluir, setMostrarConfirmacaoExcluir] = useState(false);
  const [mostrarDadosBasicos, setMostrarDadosBasicos] = useState(false);

  const { data: sacadoRaw, isLoading } = useQuery({
    queryKey: ["sacado", sacadoId],
    queryFn: async () => {
      const sacados = await base44.entities.Sacado.list();
      return sacados.find((s) => s.id === sacadoId);
    },
    enabled: !!sacadoId,
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ["titulos", sacadoId],
    queryFn: () => base44.entities.Titulo.filter({ sacado_id: sacadoId }),
    enabled: !!sacadoId,
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ["interacoes", sacadoId],
    queryFn: () =>
      base44.entities.Interacao.filter(
        { sacado_id: sacadoId },
        "-created_date"
      ),
    enabled: !!sacadoId,
  });

  const { data: todasParcelas = [] } = useQuery({
    queryKey: ['parcelas'],
    queryFn: () => base44.entities.Parcela.list(),
  });

  const excluirSacadoMutation = useMutation({
    mutationFn: () => excluirSacadoComConsistencia(sacado),
    onSuccess: () => {
      toast.success('Sacado e todos os dados relacionados foram excluídos!');
      navigate(createPageUrl('Sacados'));
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao excluir sacado');
    },
  });

  const sacado = React.useMemo(() => {
    if (!sacadoRaw) return null;
    const recalculado = recalcularValoresAberto([sacadoRaw], titulos, "sacado");
    return recalculado[0];
  }, [sacadoRaw, titulos]);

  const interacoesSacado = React.useMemo(
    () => interacoes.filter((i) => i.sacado_id === sacadoId),
    [interacoes, sacadoId]
  );

  const interacoesRecentes = React.useMemo(
    () =>
      interacoesSacado.filter((i) => {
        const dias =
          (new Date().getTime() - new Date(i.created_date).getTime()) /
          (1000 * 60 * 60 * 24);
        return dias <= 30;
      }),
    [interacoesSacado]
  );

  const metricasInteracoes = React.useMemo(() => {
    const total = interacoesSacado.length;
    const recentes = interacoesRecentes.length;

    const criticas = interacoesRecentes.filter((i) => i.e_critica).length;
    const positivas = interacoesRecentes.filter((i) => i.e_positiva).length;

    const percCriticas =
      recentes > 0 ? Math.round((criticas / recentes) * 100) : 0;
    const percPositivas =
      recentes > 0 ? Math.round((positivas / recentes) * 100) : 0;

    return {
      total,
      recentes,
      criticas,
      positivas,
      percCriticas,
      percPositivas,
    };
  }, [interacoesRecentes, interacoesSacado]);

  React.useEffect(() => {
    if (!sacado) return;
    
    calcularHealthSacado(sacado, interacoesSacado, titulos).then((resultado) => {
      setHealth(resultado);
    });
  }, [sacado, interacoesSacado, titulos]);

  if (isLoading) {
    return (
      <div className="p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Carregando dados do sacado...</p>
      </div>
    );
  }

  if (!sacado) {
    return (
      <div className="p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen">
        <p className="text-slate-400">Sacado não encontrado</p>
      </div>
    );
  }

  const titulosEmAberto = titulos.filter((t) =>
    ["Aberto", "Em Atraso"].includes(t.status)
  );

  const cedente = cedentes.find(c => c.id === sacado.cedente_id);
  
  const breadcrumbs = origem === 'cedente' && cedenteOrigemId
    ? [
        { label: "Cedentes", url: createPageUrl("Cedentes") },
        { label: cedente?.nome || "Cedente", url: `${createPageUrl("DetalhesCedente")}?id=${cedenteOrigemId}` },
        { label: sacado.nome }
      ]
    : [
        { label: "Sacados", url: createPageUrl("Sacados") },
        { label: sacado.nome }
      ];

  const voltarPara = origem === 'cedente' && cedenteOrigemId
    ? `${createPageUrl("DetalhesCedente")}?id=${cedenteOrigemId}`
    : createPageUrl("Sacados");

  const voltarLabel = origem === 'cedente' && cedenteOrigemId
    ? `Voltar para ${cedente?.nome || 'Cedente'}`
    : "Voltar para Sacados";

  return (
    <div className="p-4 md:p-6 lg:p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">
        <PageHeader
          titulo={sacado.nome}
          subtitulo={sacado.documento}
          icon={Users}
          breadcrumbs={breadcrumbs}
          voltarPara={voltarPara}
          voltarLabel={voltarLabel}
          acoes={
            <div className="flex items-center gap-2">
              <Badge className={`${healthColors[health]} border-0 text-sm md:text-base px-3 md:px-4 py-1.5 md:py-2 shadow-lg`}>
                {health}
              </Badge>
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
          }
        />

        {/* KPIs Principais - Topo */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <p className="text-sm text-slate-600 mb-1">CNPJ/CPF</p>
                <p className="font-semibold text-slate-900">{sacado.documento || '-'}</p>
              </div>
              {sacado.razao_social && (
                <div>
                  <p className="text-sm text-slate-600 mb-1">Razão Social</p>
                  <p className="font-semibold text-slate-900">{sacado.razao_social}</p>
                </div>
              )}
              {sacado.email_contato && (
                <div>
                  <p className="text-sm text-slate-600 mb-1">E-mail</p>
                  <p className="font-semibold text-slate-900">{sacado.email_contato}</p>
                </div>
              )}
              {sacado.telefone_contato && (
                <div>
                  <p className="text-sm text-slate-600 mb-1">Telefone</p>
                  <p className="font-semibold text-slate-900">{sacado.telefone_contato}</p>
                </div>
              )}
              {sacado.telefone_contato_2 && (
                <div>
                  <p className="text-sm text-slate-600 mb-1">Telefone 2</p>
                  <p className="font-semibold text-slate-900">{sacado.telefone_contato_2}</p>
                </div>
              )}
              <Link to={`${createPageUrl("DetalhesCedente")}?id=${sacado.cedente_id}`} className="col-span-2">
                <div className="bg-blue-50 rounded-lg p-3 hover:bg-blue-100 transition-colors cursor-pointer">
                  <p className="text-sm text-blue-600 mb-1 font-medium">Cedente Vinculado</p>
                  <p className="font-bold text-blue-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    {sacado.cedente_nome}
                  </p>
                </div>
              </Link>
            </div>

            {(sacado.endereco_logradouro || sacado.endereco_cidade) && (
              <div className="border-t border-slate-100 pt-6">
                <p className="text-sm text-slate-600 mb-3 font-semibold">Endereço</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {sacado.endereco_logradouro && (
                    <div className="col-span-2">
                      <p className="text-sm text-slate-600 mb-1">Logradouro</p>
                      <p className="font-semibold text-slate-900">
                        {sacado.endereco_logradouro}{sacado.endereco_numero ? `, ${sacado.endereco_numero}` : ''}
                      </p>
                    </div>
                  )}
                  {sacado.endereco_complemento && (
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Complemento</p>
                      <p className="font-semibold text-slate-900">{sacado.endereco_complemento}</p>
                    </div>
                  )}
                  {sacado.endereco_bairro && (
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Bairro</p>
                      <p className="font-semibold text-slate-900">{sacado.endereco_bairro}</p>
                    </div>
                  )}
                  {sacado.endereco_cidade && (
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Cidade</p>
                      <p className="font-semibold text-slate-900">{sacado.endereco_cidade}/{sacado.endereco_uf}</p>
                    </div>
                  )}
                  {sacado.endereco_cep && (
                    <div>
                      <p className="text-sm text-slate-600 mb-1">CEP</p>
                      <p className="font-semibold text-slate-900">{sacado.endereco_cep}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
            <CardContent className="p-6 relative z-10">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <TrendingDown className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-blue-100 text-sm font-medium mb-2">
                Valor em Aberto
              </p>
              <p className="text-3xl font-bold">
                <ValorComTooltip 
                  valor={sacado.valor_em_aberto || 0} 
                  tipo="moeda" 
                  className="text-white"
                />
              </p>
              <p className="text-blue-100 text-sm">
                {titulosEmAberto.length} títulos
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
            <CardContent className="p-6 relative z-10">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-orange-100 text-sm font-medium mb-2">
                Índice de Atrito
              </p>
              <p className="text-3xl font-bold">
                {(sacado.indice_atrito || 0).toFixed(0)}
              </p>
              <p className="text-orange-100 text-sm">Escala 0-100</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
            <CardContent className="p-6 relative z-10">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-red-100 text-sm font-medium mb-2">
                % Problemáticos
              </p>
              <p className="text-3xl font-bold">
                {(sacado.percentual_problematicos || 0).toFixed(0)}%
              </p>
              <p className="text-red-100 text-sm">
                {sacado.titulos_aberto_atrasados || 0} atrasados
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl bg-gradient-to-br from-slate-700 to-slate-800 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
            <CardContent className="p-6 relative z-10">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <FileText className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-slate-100 text-sm font-medium mb-2">
                Total de Títulos
              </p>
              <p className="text-3xl font-bold">
                {sacado.quantidade_titulos_total || 0}
              </p>
              <p className="text-slate-100 text-sm">
                {titulosEmAberto.length} em aberto
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Análise de Interações */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-purple-50 to-transparent">
            <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-3">
              <MessageSquare className="w-6 h-6 text-purple-600" />
              Análise de Interações (Últimos 30 dias)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl p-4 border border-slate-200">
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare className="w-4 h-4 text-slate-600" />
                  <span className="text-xs text-slate-600 font-medium">
                    Total
                  </span>
                </div>
                <p className="text-2xl font-bold text-slate-900">
                  {metricasInteracoes.total}
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {metricasInteracoes.recentes} recentes
                </p>
              </div>

              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-xl p-4 border border-emerald-200">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs text-emerald-700 font-medium">
                    Positivas
                  </span>
                </div>
                <p className="text-2xl font-bold text-emerald-900">
                  {metricasInteracoes.positivas}
                </p>
                <p className="text-xs text-emerald-700 mt-1">
                  {metricasInteracoes.percPositivas}% do período
                </p>
              </div>

              <div className="bg-gradient-to-br from-rose-50 to-rose-100/50 rounded-xl p-4 border border-rose-200">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span className="text-xs text-rose-700 font-medium">
                    Críticas
                  </span>
                </div>
                <p className="text-2xl font-bold text-rose-900">
                  {metricasInteracoes.criticas}
                </p>
                <p className="text-xs text-rose-700 mt-1">
                  {metricasInteracoes.percCriticas}% do período
                </p>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4 border border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  <span className="text-xs text-blue-700 font-medium">
                    Por Título
                  </span>
                </div>
                <p className="text-2xl font-bold text-blue-900">
                  {(sacado.interacoes_por_titulo || 0).toFixed(1)}
                </p>
                <p className="text-xs text-blue-700 mt-1">Média geral</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Títulos em Aberto */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Títulos em Aberto
              </CardTitle>
              <Badge className="bg-blue-100 text-blue-800 text-base px-3 py-1">
                {titulosEmAberto.length} título
                {titulosEmAberto.length !== 1 ? "s" : ""}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            {titulosEmAberto.length > 0 ? (
              <div className="space-y-3">
                {titulosEmAberto.map((titulo) => {
                  const cedente = cedentes.find((c) => c.id === titulo.cedente_id);
                  return (
                    <Card
                      key={titulo.id}
                      className="p-4 bg-slate-50 border-slate-200 hover:bg-white hover:shadow-md transition-all"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <p className="font-bold text-slate-900">
                              {titulo.numero_titulo}
                            </p>
                            <Badge
                              className={`${statusColors[titulo.status]} border`}
                            >
                              {titulo.status}
                            </Badge>
                          </div>
                          <div className="grid md:grid-cols-3 gap-4 text-sm">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-slate-400" />
                              <div>
                                <p className="text-slate-500 text-xs">
                                  Cedente
                                </p>
                                <p className="font-medium text-slate-900">
                                  {cedente?.nome || "N/A"}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-slate-400" />
                              <div>
                                <p className="text-slate-500 text-xs">
                                  Vencimento
                                </p>
                                <p className="font-medium text-slate-900">
                                  {format(
                                    new Date(titulo.data_vencimento),
                                    "dd/MM/yyyy",
                                    { locale: ptBR }
                                  )}
                                </p>
                              </div>
                            </div>
                            <div>
                              <p className="text-slate-500 text-xs">Valor</p>
                              <p className="font-bold text-lg text-slate-900">
                                {formatarValor(titulo.valor_nominal || 0)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-400">
                  Nenhum título em aberto para este sacado
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Parcelas - Com Saldo e Pagar */}
        <ListaParcelasEntidade tipo="Sacado" entidadeId={sacadoId} entidadeNome={sacado.nome} />

        {/* Métricas de Relacionamento e Comportamento */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent">
              <CardTitle className="text-lg font-bold text-slate-900">
                Métricas de Relacionamento
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="space-y-4">
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-500 mb-1 font-medium">
                    Conflitos
                  </p>
                  <p className="text-3xl font-bold text-slate-900">
                    {sacado.soma_conflitos || 0}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">
                    {(sacado.percentual_conflituosos || 0).toFixed(0)}% dos
                    títulos
                  </p>
                </div>
                <div className="bg-amber-50 rounded-lg p-4">
                  <p className="text-sm text-amber-600 mb-1 font-medium">
                    Dúvidas de Cobrança
                  </p>
                  <p className="text-3xl font-bold text-amber-700">
                    {sacado.soma_duvidas || 0}
                  </p>
                  <p className="text-xs text-amber-600 mt-2">
                    {(sacado.percentual_titulos_duvida || 0).toFixed(0)}% dos
                    títulos
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent">
              <CardTitle className="text-lg font-bold text-slate-900">
                Comportamento Digital
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="space-y-4">
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-500 mb-2 font-medium">
                    % Títulos Digitais
                  </p>
                  <p className="text-3xl font-bold text-slate-900">
                    {(sacado.percentual_titulos_digitais || 0).toFixed(0)}%
                  </p>
                </div>
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-500 mb-2 font-medium">
                    Score Digital
                  </p>
                  <div className="flex items-center gap-3">
                    <p className="text-3xl font-bold text-slate-900">
                      {(sacado.score_digital || 0).toFixed(0)}
                    </p>
                    {sacado.flag_digital_suave_ok && (
                      <Badge className="bg-green-100 text-green-800">
                        Digital Suave OK
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tarefas e Notas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <TarefasCard 
            tipoEntidade="Sacado" 
            entidadeId={sacadoId} 
            entidadeNome={sacado.nome} 
          />
          <NotasTimeline 
            tipoEntidade="Sacado" 
            entidadeId={sacadoId} 
            entidadeNome={sacado.nome} 
          />
        </div>

        {/* Feed de Atividades */}
        <FeedAtividadesFiltrado entidadeId={sacadoId} tipoEntidade="Sacado" />

        {/* Botões de Ação Contextuais */}
        <BotoesAcaoContextuais entidade={sacado} tipo="Sacado" />

        {/* Dados Básicos - Colapsável */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
          <CardHeader 
            className="border-b border-slate-100 bg-gradient-to-r from-purple-50 to-transparent cursor-pointer hover:bg-purple-100/50 transition-colors"
            onClick={() => setMostrarDadosBasicos(!mostrarDadosBasicos)}
          >
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg md:text-xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-600" />
                Dados Básicos e Cadastrais
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditandoSacado(true);
                  }}
                  className="hover:bg-purple-50 border-purple-200"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">Editar</span>
                </Button>
                {mostrarDadosBasicos ? (
                  <ChevronUp className="w-5 h-5 text-slate-600" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-slate-600" />
                )}
              </div>
            </div>
          </CardHeader>
          {mostrarDadosBasicos && (
            <CardContent className="pt-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                <div>
                  <p className="text-sm text-slate-600 mb-1">CNPJ/CPF</p>
                  <p className="font-semibold text-slate-900">{sacado.documento || '-'}</p>
                </div>
                {sacado.razao_social && (
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Razão Social</p>
                    <p className="font-semibold text-slate-900">{sacado.razao_social}</p>
                  </div>
                )}
                {sacado.email_contato && (
                  <div>
                    <p className="text-sm text-slate-600 mb-1">E-mail</p>
                    <p className="font-semibold text-slate-900 break-all">{sacado.email_contato}</p>
                  </div>
                )}
                {sacado.telefone_contato && (
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Telefone</p>
                    <p className="font-semibold text-slate-900">{sacado.telefone_contato}</p>
                  </div>
                )}
                {sacado.telefone_contato_2 && (
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Telefone 2</p>
                    <p className="font-semibold text-slate-900">{sacado.telefone_contato_2}</p>
                  </div>
                )}
                <Link to={`${createPageUrl("DetalhesCedente")}?id=${sacado.cedente_id}`} className="sm:col-span-2">
                  <div className="bg-blue-50 rounded-lg p-3 hover:bg-blue-100 transition-colors cursor-pointer">
                    <p className="text-sm text-blue-600 mb-1 font-medium">Cedente Vinculado</p>
                    <p className="font-bold text-blue-900 flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      {sacado.cedente_nome}
                    </p>
                  </div>
                </Link>
              </div>

              {(sacado.endereco_logradouro || sacado.endereco_cidade) && (
                <div className="border-t border-slate-100 pt-6">
                  <p className="text-sm text-slate-600 mb-3 font-semibold">Endereço</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    {sacado.endereco_logradouro && (
                      <div className="sm:col-span-2">
                        <p className="text-sm text-slate-600 mb-1">Logradouro</p>
                        <p className="font-semibold text-slate-900">
                          {sacado.endereco_logradouro}{sacado.endereco_numero ? `, ${sacado.endereco_numero}` : ''}
                        </p>
                      </div>
                    )}
                    {sacado.endereco_complemento && (
                      <div>
                        <p className="text-sm text-slate-600 mb-1">Complemento</p>
                        <p className="font-semibold text-slate-900">{sacado.endereco_complemento}</p>
                      </div>
                    )}
                    {sacado.endereco_bairro && (
                      <div>
                        <p className="text-sm text-slate-600 mb-1">Bairro</p>
                        <p className="font-semibold text-slate-900">{sacado.endereco_bairro}</p>
                      </div>
                    )}
                    {sacado.endereco_cidade && (
                      <div>
                        <p className="text-sm text-slate-600 mb-1">Cidade</p>
                        <p className="font-semibold text-slate-900">{sacado.endereco_cidade}/{sacado.endereco_uf}</p>
                      </div>
                    )}
                    {sacado.endereco_cep && (
                      <div>
                        <p className="text-sm text-slate-600 mb-1">CEP</p>
                        <p className="font-semibold text-slate-900">{sacado.endereco_cep}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>

        {/* Dados Serasa - Final da página */}
        <CardDadosSerasa tipoEntidade="Sacado" entidadeId={sacadoId} />

        {/* Arquivos e Documentos - Final da página */}
        <GerenciadorArquivos 
          tipoEntidade="Sacado" 
          entidadeId={sacadoId} 
          entidadeNome={sacado.nome}
        />
      </div>

      {/* Modal de Edição */}
      {editandoSacado && (
        <EditarSacadoModal
          sacado={sacado}
          onClose={() => setEditandoSacado(false)}
          onSuccess={() => {
            setEditandoSacado(false);
            window.location.reload();
          }}
        />
      )}

      {/* Modal de Confirmação de Exclusão */}
      <AlertDialog open={mostrarConfirmacaoExcluir} onOpenChange={setMostrarConfirmacaoExcluir}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão do sacado</AlertDialogTitle>
            <AlertDialogDescription>
              Você está prestes a excluir o sacado <strong>{sacado.nome}</strong>.
              <br /><br />
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="font-semibold text-amber-900 mb-2">⚠️ Esta ação é irreversível e irá excluir:</p>
                <ul className="list-disc list-inside text-sm text-amber-800 space-y-1">
                  <li>{titulos.length} título(s)</li>
                  <li>{todasParcelas.filter(p => titulos.map(t => t.id).includes(p.titulo_id)).length} parcela(s)</li>
                  <li>Todas as interações, notas e tarefas vinculadas</li>
                </ul>
              </div>
              <br />
              O cedente terá suas métricas recalculadas automaticamente.
              <br />
              Tem certeza que deseja continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => excluirSacadoMutation.mutate()}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirSacadoMutation.isPending}
            >
              {excluirSacadoMutation.isPending ? 'Excluindo...' : 'Excluir Sacado'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}