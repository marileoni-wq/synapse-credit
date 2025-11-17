import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  Building2,
  TrendingDown,
  AlertTriangle,
  FileText,
  Calendar,
  MessageSquare,
  TrendingUp,
  CheckCircle,
  BarChart3,
  Clock,
  DollarSign,
  Target,
} from "lucide-react";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { format, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { recalcularValoresAberto } from "@/components/utils/recalcularValorAberto";
import { calcularHealthSacado } from "@/components/utils/healthCalculator";
import { formatarValor } from "@/components/utils/formatters";
import NotasTimeline from "../components/comunicacao/NotasTimeline";
import TarefasCard from "../components/comunicacao/TarefasCard";
import GerenciadorArquivos from "../components/arquivos/GerenciadorArquivos";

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
  const [searchParams] = useSearchParams();
  const sacadoId = searchParams.get("id");

  console.log("🔍 [DetalhesSacado] Iniciando com ID:", sacadoId);

  const { data: sacadoRaw, isLoading: loadingSacado, isError: errorSacado } = useQuery({
    queryKey: ["sacado", sacadoId],
    queryFn: async () => {
      console.log("🔍 [DetalhesSacado] Buscando sacado...");
      const sacados = await base44.entities.Sacado.list();
      console.log("🔍 [DetalhesSacado] Total de sacados:", sacados?.length);
      const found = sacados.find((s) => s.id === sacadoId);
      console.log("🔍 [DetalhesSacado] Sacado encontrado:", found);
      return found;
    },
    enabled: !!sacadoId,
  });

  const { data: titulos = [], isLoading: loadingTitulos } = useQuery({
    queryKey: ["titulos", sacadoId],
    queryFn: async () => {
      console.log("🔍 [DetalhesSacado] Buscando títulos...");
      const result = await base44.entities.Titulo.filter({ sacado_id: sacadoId });
      console.log("🔍 [DetalhesSacado] Títulos encontrados:", result?.length);
      return result || [];
    },
    enabled: !!sacadoId,
  });

  const { data: cedentes = [], isLoading: loadingCedentes } = useQuery({
    queryKey: ["cedentes"],
    queryFn: async () => {
      console.log("🔍 [DetalhesSacado] Buscando cedentes...");
      const result = await base44.entities.Cedente.list();
      console.log("🔍 [DetalhesSacado] Cedentes encontrados:", result?.length);
      return result || [];
    },
  });

  const { data: interacoes = [], isLoading: loadingInteracoes } = useQuery({
    queryKey: ["interacoes", sacadoId],
    queryFn: async () => {
      console.log("🔍 [DetalhesSacado] Buscando interações...");
      const result = await base44.entities.Interacao.filter(
        { sacado_id: sacadoId },
        "-created_date"
      );
      console.log("🔍 [DetalhesSacado] Interações encontradas:", result?.length);
      return result || [];
    },
    enabled: !!sacadoId,
  });

  const { data: parcelas = [], isLoading: loadingParcelas } = useQuery({
    queryKey: ["parcelas"],
    queryFn: async () => {
      console.log("🔍 [DetalhesSacado] Buscando parcelas...");
      const result = await base44.entities.Parcela.list();
      console.log("🔍 [DetalhesSacado] Parcelas encontradas:", result?.length);
      return result || [];
    },
  });

  const sacado = React.useMemo(() => {
    console.log("🔍 [DetalhesSacado] useMemo sacado - sacadoRaw:", sacadoRaw);
    console.log("🔍 [DetalhesSacado] useMemo sacado - titulos.length:", titulos?.length);
    
    if (!sacadoRaw) {
      console.log("🔍 [DetalhesSacado] sacadoRaw é null/undefined");
      return null;
    }
    
    try {
      const recalculado = recalcularValoresAberto([sacadoRaw], titulos, "sacado");
      console.log("🔍 [DetalhesSacado] Sacado recalculado:", recalculado?.[0]);
      return recalculado[0];
    } catch (error) {
      console.error("🔍 [DetalhesSacado] Erro ao recalcular:", error);
      return sacadoRaw;
    }
  }, [sacadoRaw, titulos]);

  const interacoesSacado = React.useMemo(
    () => (interacoes || []).filter((i) => i?.sacado_id === sacadoId),
    [interacoes, sacadoId]
  );

  const interacoesRecentes = React.useMemo(
    () =>
      interacoesSacado.filter((i) => {
        if (!i?.created_date) return false;
        try {
          const dias =
            (new Date().getTime() - new Date(i.created_date).getTime()) /
            (1000 * 60 * 60 * 24);
          return dias <= 30;
        } catch {
          return false;
        }
      }),
    [interacoesSacado]
  );

  const metricasInteracoes = React.useMemo(() => {
    const total = interacoesSacado.length;
    const recentes = interacoesRecentes.length;

    const criticas = interacoesRecentes.filter((i) => i?.e_critica).length;
    const positivas = interacoesRecentes.filter((i) => i?.e_positiva).length;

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

  const health = React.useMemo(() => {
    if (!sacado) return "Atenção";
    try {
      return calcularHealthSacado(sacado, interacoesSacado);
    } catch {
      return "Atenção";
    }
  }, [sacado, interacoesSacado]);

  const analiseFinanceira = React.useMemo(() => {
    const titulosSafe = titulos || [];
    const titulosPagos = titulosSafe.filter(t => t?.status === 'Pago').length;
    const titulosAtrasados = titulosSafe.filter(t => t?.status === 'Em Atraso').length;
    const taxaPagamento = titulosSafe.length > 0 ? (titulosPagos / titulosSafe.length) * 100 : 0;
    
    const valorPago = titulosSafe
      .filter(t => t?.status === 'Pago')
      .reduce((sum, t) => sum + (t?.valor_nominal || 0), 0);
    
    const valorTotal = titulosSafe.reduce((sum, t) => sum + (t?.valor_nominal || 0), 0);
    
    const titulosComAtraso = titulosSafe.filter(t => 
      t?.flag_pago_com_atraso || t?.status === 'Em Atraso'
    ).length;
    
    const percPagosComAtraso = titulosSafe.length > 0 
      ? (titulosComAtraso / titulosSafe.length) * 100 
      : 0;

    return {
      titulosPagos,
      titulosAtrasados,
      taxaPagamento,
      valorPago,
      valorTotal,
      percPagosComAtraso,
    };
  }, [titulos]);

  const analisePontualidade = React.useMemo(() => {
    const hoje = new Date();
    const parcelasSafe = parcelas || [];
    const titulosSafe = titulos || [];
    
    const parcelasSacado = parcelasSafe.filter(p => {
      if (!p) return false;
      const titulo = titulosSafe.find(t => t?.id === p.titulo_id);
      return titulo && titulo.sacado_id === sacadoId;
    });

    const proximasParcelas = parcelasSacado
      .filter(p => p && ['Aberta', 'Em Atraso'].includes(p.status))
      .map(p => {
        try {
          return {
            ...p,
            diasAteVencer: differenceInDays(new Date(p.data_vencimento), hoje)
          };
        } catch {
          return { ...p, diasAteVencer: 0 };
        }
      })
      .sort((a, b) => a.diasAteVencer - b.diasAteVencer)
      .slice(0, 3);

    const titulosComAtraso = titulosSafe.filter(t => t && t.atraso_dias > 0);
    const mediaAtraso = titulosComAtraso.length > 0
      ? titulosComAtraso.reduce((sum, t) => sum + (t.atraso_dias || 0), 0) / titulosComAtraso.length
      : 0;

    return {
      proximasParcelas,
      mediaAtraso: isNaN(mediaAtraso) ? 0 : mediaAtraso,
    };
  }, [parcelas, titulos, sacadoId]);

  const historicoPagamentos = React.useMemo(() => {
    const titulosSafe = titulos || [];
    return titulosSafe
      .filter(t => t && t.status === 'Pago' && t.data_pagamento)
      .sort((a, b) => {
        try {
          return new Date(b.data_pagamento) - new Date(a.data_pagamento);
        } catch {
          return 0;
        }
      })
      .slice(0, 5);
  }, [titulos]);

  const isLoading = loadingSacado || loadingTitulos || loadingCedentes || loadingInteracoes || loadingParcelas;

  console.log("🔍 [DetalhesSacado] Estados finais:", {
    isLoading,
    errorSacado,
    sacado: !!sacado,
    sacadoNome: sacado?.nome,
  });

  if (isLoading) {
    return (
      <div className="p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Carregando dados do sacado...</p>
      </div>
    );
  }

  if (!sacadoId) {
    return (
      <div className="p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen">
        <Link to={createPageUrl("Sacados")}>
          <Button variant="outline" size="icon" className="mb-4">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <p className="text-red-800 font-semibold mb-2">ID do sacado não fornecido</p>
          <p className="text-red-600 text-sm">Adicione ?id=... na URL</p>
        </div>
      </div>
    );
  }

  if (!sacado || errorSacado) {
    return (
      <div className="p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen">
        <Link to={createPageUrl("Sacados")}>
          <Button variant="outline" size="icon" className="mb-4">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <p className="text-red-800 font-semibold mb-2">Sacado não encontrado</p>
          <p className="text-red-600 text-sm">ID buscado: {sacadoId}</p>
          <p className="text-red-600 text-sm mt-2">Abra o console (F12) para ver mais detalhes de debug</p>
        </div>
      </div>
    );
  }

  const titulosEmAberto = (titulos || []).filter((t) =>
    t && ["Aberto", "Em Atraso"].includes(t.status)
  );

  return (
    <div className="p-6 md:p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-center gap-4">
          <Link to={createPageUrl("Sacados")}>
            <Button
              variant="outline"
              size="icon"
              className="hover:bg-purple-50 border-purple-200"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-700 flex items-center justify-center shadow-xl shadow-purple-500/20">
            <Users className="w-7 h-7 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-4xl font-bold text-slate-900 tracking-tight">
              {sacado?.nome || 'N/A'}
            </h1>
            <p className="text-slate-600 mt-2 text-lg">{sacado?.documento || 'N/A'}</p>
          </div>
          <Badge
            className={`${healthColors[health]} border-0 text-base px-4 py-2 shadow-lg`}
          >
            {health}
          </Badge>
        </div>

        {sacado?.cedente_id && (
          <Link to={`${createPageUrl("DetalhesCedente")}?id=${sacado.cedente_id}`}>
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
              <CardContent className="p-5">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md">
                    <Building2 className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 font-medium">
                      Cedente vinculado
                    </p>
                    <p className="text-xl font-bold text-slate-900">
                      {sacado?.cedente_nome || 'N/A'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
                {formatarValor(sacado?.valor_em_aberto || 0)}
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
                {(sacado?.indice_atrito || 0).toFixed(0)}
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
                {(sacado?.percentual_problematicos || 0).toFixed(0)}%
              </p>
              <p className="text-red-100 text-sm">
                {sacado?.titulos_aberto_atrasados || 0} atrasados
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
                {sacado?.quantidade_titulos_total || 0}
              </p>
              <p className="text-slate-100 text-sm">
                {titulosEmAberto.length} em aberto
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-green-50 to-transparent">
            <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-3">
              <BarChart3 className="w-6 h-6 text-green-600" />
              Performance de Pagamentos
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-green-50 to-green-100/50 rounded-xl p-4 border border-green-200">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-xs text-green-700 font-medium">Pagos</span>
                </div>
                <p className="text-2xl font-bold text-green-900">
                  {analiseFinanceira.titulosPagos}
                </p>
                <p className="text-xs text-green-700 mt-1">
                  {analiseFinanceira.taxaPagamento.toFixed(0)}% do total
                </p>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4 border border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="w-4 h-4 text-blue-600" />
                  <span className="text-xs text-blue-700 font-medium">Valor Pago</span>
                </div>
                <p className="text-2xl font-bold text-blue-900">
                  {formatarValor(analiseFinanceira.valorPago)}
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  {((analiseFinanceira.valorPago / analiseFinanceira.valorTotal) * 100 || 0).toFixed(0)}% do total
                </p>
              </div>

              <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 rounded-xl p-4 border border-amber-200">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span className="text-xs text-amber-700 font-medium">Com Atraso</span>
                </div>
                <p className="text-2xl font-bold text-amber-900">
                  {analiseFinanceira.percPagosComAtraso.toFixed(0)}%
                </p>
                <p className="text-xs text-amber-700 mt-1">Histórico de atrasos</p>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-xl p-4 border border-purple-200">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-purple-600" />
                  <span className="text-xs text-purple-700 font-medium">Média Atraso</span>
                </div>
                <p className="text-2xl font-bold text-purple-900">
                  {analisePontualidade.mediaAtraso.toFixed(0)}
                </p>
                <p className="text-xs text-purple-700 mt-1">dias</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {analisePontualidade.proximasParcelas.length > 0 && (
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-amber-50 to-transparent">
              <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-3">
                <Clock className="w-6 h-6 text-amber-600" />
                Próximas Parcelas
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="space-y-3">
                {analisePontualidade.proximasParcelas.map((parcela) => {
                  const titulo = titulos.find(t => t?.id === parcela.titulo_id);
                  const urgencia = parcela.diasAteVencer < 0 ? 'atrasado' : parcela.diasAteVencer <= 3 ? 'urgente' : 'proximo';
                  const bgColor = urgencia === 'atrasado' ? 'bg-red-50 border-red-200' : urgencia === 'urgente' ? 'bg-amber-50 border-amber-200' : 'bg-blue-50 border-blue-200';
                  
                  return (
                    <div key={parcela.id} className={`p-4 rounded-lg border ${bgColor}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-bold text-slate-900">{titulo?.numero_titulo || 'N/A'}</p>
                          <p className="text-sm text-slate-600 mt-1">Parcela {parcela.numero_parcela}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            Vencimento: {parcela.data_vencimento ? format(new Date(parcela.data_vencimento), 'dd/MM/yyyy', { locale: ptBR }) : 'N/A'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg text-slate-900">{formatarValor(parcela.valor)}</p>
                          <Badge className={
                            urgencia === 'atrasado' ? 'bg-red-500 text-white mt-2' : 
                            urgencia === 'urgente' ? 'bg-amber-500 text-white mt-2' : 
                            'bg-blue-500 text-white mt-2'
                          }>
                            {parcela.diasAteVencer < 0 ? `${Math.abs(parcela.diasAteVencer)}d atrasado` : 
                             parcela.diasAteVencer === 0 ? 'Vence hoje' : 
                             `${parcela.diasAteVencer} dias`}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        <GerenciadorArquivos 
          tipoEntidade="Sacado" 
          entidadeId={sacadoId} 
          entidadeNome={sacado?.nome || ''}
        />

        <div className="grid md:grid-cols-2 gap-6">
          <TarefasCard 
            tipoEntidade="Sacado" 
            entidadeId={sacadoId} 
            entidadeNome={sacado?.nome || ''}
          />
          <NotasTimeline 
            tipoEntidade="Sacado" 
            entidadeId={sacadoId} 
            entidadeNome={sacado?.nome || ''}
          />
        </div>
      </div>
    </div>
  );
}