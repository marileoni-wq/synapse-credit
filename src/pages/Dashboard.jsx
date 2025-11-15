import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Building2, AlertTriangle, DollarSign } from "lucide-react";
import { recalcularHealthCedentes } from "@/components/utils/healthCalculator";
import { formatarValor } from "@/components/utils/formatters";

import EvolucaoTemporal from "../components/dashboard/EvolucaoTemporal";
import TopCedentes from "../components/dashboard/TopCedentes";
import DistribuicaoHealth from "../components/dashboard/DistribuicaoHealth";
import TitulosVencer from "../components/dashboard/TitulosVencer";
import AnalisePreditiva from "../components/dashboard/AnalisePreditiva";

export default function Dashboard() {
  const { data: cedentesRaw = [], isLoading: loadingCedentes } = useQuery({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const cedentes = React.useMemo(
    () => recalcularHealthCedentes(cedentesRaw),
    [cedentesRaw]
  );

  const { data: sacados = [] } = useQuery({
    queryKey: ["sacados"],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ["alertas"],
    queryFn: () => base44.entities.Alerta.filter({ status: "Novo" }),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ["interacoes"],
    queryFn: () => base44.entities.Interacao.list("-created_date"),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ["titulos"],
    queryFn: () => base44.entities.Titulo.list("-data_vencimento"),
  });

  // Títulos em aberto / em atraso
  const titulosEmAberto = React.useMemo(
    () =>
      titulos.filter((t: any) =>
        ["Aberto", "Em Atraso"].includes(t.status as string)
      ),
    [titulos]
  );

  // Valor em aberto da carteira – prioriza campo valor_em_aberto, cai pra valor_nominal se necessário
  const valorTotalAberto = React.useMemo(
    () =>
      titulosEmAberto.reduce(
        (sum: number, t: any) =>
          sum + (t.valor_em_aberto ?? t.valor_nominal ?? 0),
        0
      ),
    [titulosEmAberto]
  );

  const quantidadeTitulosEmAberto = titulosEmAberto.length;

  // Cedentes ativos
  const cedentesAtivos = React.useMemo(
    () =>
      cedentes.filter(
        (c: any) => c.status_atividade === "Ativo"
      ).length,
    [cedentes]
  );

  // Sacados críticos
  const sacadosCriticos = React.useMemo(
    () => sacados.filter((s: any) => s.flag_critico).length,
    [sacados]
  );

  const percentualCriticos =
    sacados.length > 0 ? (sacadosCriticos / sacados.length) * 100 : 0;

  // Atrito médio
  const atritoTotal = cedentes.reduce(
    (sum: number, c: any) => sum + (c.media_indice_atrito ?? 0),
    0
  );
  const atritoMedio =
    cedentes.length > 0 ? atritoTotal / cedentes.length : 0;

  // Pré-cálculo de interações por cedente (performance)
  const interacoesPorCedente = React.useMemo(() => {
    const mapa = new Map<string | number, any[]>();

    interacoes.forEach((i: any) => {
      if (!i.cedente_id) return;
      const existentes = mapa.get(i.cedente_id) ?? [];
      existentes.push(i);
      mapa.set(i.cedente_id, existentes);
    });

    return mapa;
  }, [interacoes]);

  // Cedentes em risco (Crítico ou Atenção, ordenados por atrito)
  const cedentesRisco = React.useMemo(
    () =>
      cedentes
        .filter(
          (c: any) =>
            c.health_cedente === "Crítico" ||
            c.health_cedente === "Atenção"
        )
        .sort(
          (a: any, b: any) =>
            (b.media_indice_atrito ?? 0) - (a.media_indice_atrito ?? 0)
        )
        .slice(0, 5),
    [cedentes]
  );

  // Cedentes para expansão estruturada
  const cedentesExpansao = React.useMemo(
    () =>
      cedentes
        .filter((c: any) => {
          const atrito = c.media_indice_atrito ?? 0;
          const valorAberto = c.valor_em_aberto ?? 0;
          const percSacadosCriticos = c.percentual_sacados_criticos ?? 0;

          return (
            c.health_cedente === "Saudável" &&
            atrito < 30 &&
            valorAberto > 100000 &&
            percSacadosCriticos < 10
          );
        })
        .sort(
          (a: any, b: any) =>
            (b.valor_em_aberto ?? 0) - (a.valor_em_aberto ?? 0)
        )
        .slice(0, 5),
    [cedentes]
  );

  // Cedentes para "puxar operação"
  const cedentesPuxarOperacao = React.useMemo(
    () =>
      cedentes
        .filter((c: any) => {
          const valorAberto = c.valor_em_aberto ?? 0;
          const atrito = c.media_indice_atrito ?? 0;

          const interacoesCedente =
            interacoesPorCedente.get(c.id) ?? [];

          const interacoesRecentes = interacoesCedente.filter(
            (i: any) => {
              const dias =
                (new Date().getTime() -
                  new Date(i.created_date).getTime()) /
                (1000 * 60 * 60 * 24);
              return dias <= 60;
            }
          );

          return (
            c.status_atividade === "Ativo" &&
            c.health_cedente !== "Crítico" &&
            valorAberto > 0 &&
            valorAberto < 100000 &&
            interacoesRecentes.length >= 2 &&
            atrito < 50
          );
        })
        .sort((a: any, b: any) => {
          const interacoesA =
            (interacoesPorCedente.get(a.id) ?? []).length;
          const interacoesB =
            (interacoesPorCedente.get(b.id) ?? []).length;
          return interacoesB - interacoesA;
        })
        .slice(0, 5),
    [cedentes, interacoesPorCedente]
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center shadow-2xl shadow-indigo-500/30">
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900 tracking-tight">
                Dashboard Executivo
              </h1>
              <p className="text-slate-600 mt-1">
                Visão consolidada: Crédito, Relacionamento e Risco
              </p>
            </div>
          </div>

          {/* KPIs principais */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {/* Valor em Aberto */}
            <div className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative rounded-2xl">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-blue-100 text-sm font-medium mb-2">
                  Valor em Aberto
                </p>
                <p className="text-3xl font-bold mb-1">
                  {formatarValor(valorTotalAberto)}
                </p>
                <p className="text-blue-100 text-sm">
                  {quantidadeTitulosEmAberto} títulos em aberto
                </p>
              </div>
            </div>

            {/* Cedentes Ativos */}
            <div className="border-0 shadow-xl bg-gradient-to-br from-slate-700 to-slate-800 text-white overflow-hidden relative rounded-2xl">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-slate-100 text-sm font-medium mb-2">
                  Cedentes Ativos
                </p>
                <p className="text-3xl font-bold mb-1">{cedentesAtivos}</p>
                <p className="text-slate-100 text-sm">
                  {cedentes.length} total
                </p>
              </div>
            </div>

            {/* Sacados Críticos */}
            <div className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white overflow-hidden relative rounded-2xl">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-red-100 text-sm font-medium mb-2">
                  Sacados Críticos
                </p>
                <p className="text-3xl font-bold mb-1">
                  {percentualCriticos.toFixed(1)}%
                </p>
                <p className="text-red-100 text-sm">
                  {sacadosCriticos} de {sacados.length}
                </p>
              </div>
            </div>

            {/* Atrito Médio */}
            <div className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative rounded-2xl">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-orange-100 text-sm font-medium mb-2">
                  Atrito Médio
                </p>
                <p className="text-3xl font-bold mb-1">
                  {Math.round(atritoMedio)}
                </p>
                <p className="text-orange-100 text-sm">Escala 0–100</p>
              </div>
            </div>

            {/* Alertas Ativos */}
            <div className="border-0 shadow-xl bg-gradient-to-br from-purple-500 to-purple-600 text-white overflow-hidden relative rounded-2xl">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-purple-100 text-sm font-medium mb-2">
                  Alertas Ativos
                </p>
                <p className="text-3xl font-bold mb-1">
                  {alertas.length}
                </p>
                <p className="text-purple-100 text-sm">
                  Requerem ação
                </p>
              </div>
            </div>
          </div>

          {/* Títulos a vencer */}
          <TitulosVencer
            titulos={titulos}
            cedentes={cedentes}
            sacados={sacados}
          />

          {/* Bloco de análise preditiva */}
          <AnalisePreditiva
            cedentes={cedentes}
            sacados={sacados}
            interacoes={interacoes}
            titulos={titulos}
          />

          {/* Evolução temporal das interações */}
          <EvolucaoTemporal data={interacoes} />

          {/* Top cedentes – risco, expansão, puxar operação */}
          <div className="grid lg:grid-cols-3 gap-6">
            <TopCedentes
              title="Cedentes em Risco"
              subtitle="Prioridade máxima - ação imediata"
              cedentes={cedentesRisco}
              tipo="risco"
              loading={loadingCedentes}
            />
            <TopCedentes
              title="Expansão Estruturada"
              subtitle="Saudáveis + alto volume + baixo atrito"
              cedentes={cedentesExpansao}
              tipo="expansao"
              loading={loadingCedentes}
            />
            <TopCedentes
              title="Puxar Operação"
              subtitle="Engajados + limite baixo + espaço"
              cedentes={cedentesPuxarOperacao}
              tipo="puxar"
              loading={loadingCedentes}
            />
          </div>

          {/* Distribuição de health – cedentes e sacados */}
          <DistribuicaoHealth cedentes={cedentes} sacados={sacados} />
        </div>
      </div>
    </div>
  );
}
