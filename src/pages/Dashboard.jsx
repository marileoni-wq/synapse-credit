import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Building2, AlertTriangle, DollarSign, Lock } from "lucide-react";
import { formatarValor } from "@/components/utils/formatters";
import { calcularMetricasCedentes, calcularMetricasSacados, calcularMetricasTitulos } from "@/components/utils/metricasUnificadas";

import EvolucaoTemporal from "../components/dashboard/EvolucaoTemporal";
import TopCedentes from "../components/dashboard/TopCedentes";
import DistribuicaoHealth from "../components/dashboard/DistribuicaoHealth";
import TitulosVencer from "../components/dashboard/TitulosVencer";
import AnalisePreditiva from "../components/dashboard/AnalisePreditiva";

export default function Dashboard() {
  const { data: cedentes = [], isLoading: loadingCedentes } = useQuery({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list(),
    refetchInterval: 20000,
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ["sacados"],
    queryFn: () => base44.entities.Sacado.list(),
    refetchInterval: 20000,
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ["alertas"],
    queryFn: () => base44.entities.Alerta.filter({ status: "Novo" }),
    refetchInterval: 15000,
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ["interacoes"],
    queryFn: () => base44.entities.Interacao.list("-created_date"),
    refetchInterval: 20000,
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ["titulos"],
    queryFn: () => base44.entities.Titulo.list("-data_vencimento"),
    refetchInterval: 20000,
  });

  const { data: parcelas = [] } = useQuery({
    queryKey: ["parcelas"],
    queryFn: () => base44.entities.Parcela.list(),
    refetchInterval: 20000,
  });

  const metricasCedentes = React.useMemo(
    () => calcularMetricasCedentes(cedentes, sacados, interacoes),
    [cedentes, sacados, interacoes]
  );

  const metricasSacados = React.useMemo(
    () => calcularMetricasSacados(sacados, interacoes),
    [sacados, interacoes]
  );

  const metricasTitulos = React.useMemo(
    () => calcularMetricasTitulos(titulos),
    [titulos]
  );

  const parcelasAtrasadas = React.useMemo(() => {
    const hoje = new Date();
    return parcelas.filter(p => {
      if (p.status !== 'Em Atraso') return false;
      if (!p.data_vencimento) return false;
      const vencimento = new Date(p.data_vencimento);
      const diasAtraso = Math.floor((hoje.getTime() - vencimento.getTime()) / (1000 * 60 * 60 * 24));
      return diasAtraso >= 2;
    });
  }, [parcelas]);

  const valorParcelasAtrasadas = React.useMemo(() => {
    return parcelasAtrasadas.reduce((sum, p) => sum + (p.valor || 0), 0);
  }, [parcelasAtrasadas]);

  const valorTotalAberto = metricasTitulos.valorAberto + valorParcelasAtrasadas;

  const interacoesPorCedente = React.useMemo(() => {
    const mapa = new Map();
    interacoes.forEach((i) => {
      if (!i.cedente_id) return;
      const existentes = mapa.get(i.cedente_id) ?? [];
      existentes.push(i);
      mapa.set(i.cedente_id, existentes);
    });
    return mapa;
  }, [interacoes]);

  const sacadosPorCedente = React.useMemo(() => {
    const mapa = new Map();
    sacados.forEach((s) => {
      if (!s.cedente_id) return;
      const existentes = mapa.get(s.cedente_id) ?? [];
      existentes.push(s);
      mapa.set(s.cedente_id, existentes);
    });
    return mapa;
  }, [sacados]);

  const calcularScoreRisco = React.useCallback((cedente, sacadosCedente, titulosCedente, interacoesCedente) => {
    const dataLimite = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const interacoesRecentes = interacoesCedente.filter(i => new Date(i.created_date) >= dataLimite);
    
    let scoreRisco = 0;
    
    const percLimite = cedente.percentual_limite_utilizado || 0;
    if (cedente.limite_bloqueado || percLimite >= 100) {
      scoreRisco += 30;
    } else if (percLimite >= 95) {
      scoreRisco += 25;
    } else if (percLimite >= 85) {
      scoreRisco += 15;
    }
    
    if (cedente.health_cedente === 'Crítico') scoreRisco += 25;
    else if (cedente.health_cedente === 'Atenção') scoreRisco += 12;
    
    const sacadosCriticos = sacadosCedente.filter(sacado => {
      const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
      const interacoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
      return interacoesCriticas > 2 || sacado.flag_sacado_critico || sacado.health_sacado === 'Crítico';
    }).length;
    
    const percSacadosCriticos = sacadosCedente.length > 0 
      ? (sacadosCriticos / sacadosCedente.length) * 100 
      : 0;
    
    if (percSacadosCriticos >= 40) scoreRisco += 25;
    else if (percSacadosCriticos >= 25) scoreRisco += 20;
    else if (percSacadosCriticos >= 15) scoreRisco += 10;
    
    const atrito = cedente.media_indice_atrito || 0;
    if (atrito >= 70) scoreRisco += 15;
    else if (atrito >= 50) scoreRisco += 10;
    else if (atrito >= 30) scoreRisco += 5;
    
    const interacoesCriticas = interacoesRecentes.filter(i => i.e_critica).length;
    if (interacoesCriticas >= 5) scoreRisco += 10;
    else if (interacoesCriticas >= 3) scoreRisco += 7;
    else if (interacoesCriticas >= 1) scoreRisco += 3;
    
    const titulosAtrasados = titulosCedente.filter(t => t.status === 'Em Atraso').length;
    const titulosTotal = titulosCedente.length || 1;
    const taxaAtraso = (titulosAtrasados / titulosTotal) * 100;
    if (taxaAtraso >= 30) scoreRisco += 10;
    else if (taxaAtraso >= 15) scoreRisco += 7;
    else if (taxaAtraso >= 5) scoreRisco += 3;
    
    const conflitos = cedente.conflitos_totais || 0;
    const ratioConflito = cedente.interacoes_totais > 0 
      ? conflitos / cedente.interacoes_totais 
      : 0;
    if (ratioConflito >= 0.3) scoreRisco += 5;
    else if (ratioConflito >= 0.15) scoreRisco += 3;
    
    scoreRisco = Math.min(100, scoreRisco);
    
    const dataLimite60 = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const interacoes30_60 = interacoesCedente.filter(i => {
      const data = new Date(i.created_date);
      return data >= dataLimite60 && data < dataLimite;
    });
    
    const criticas30 = interacoesRecentes.filter(i => i.e_critica).length;
    const criticas30_60 = interacoes30_60.filter(i => i.e_critica).length;
    let tendencia = 'estavel';
    if (criticas30 > criticas30_60) {
      tendencia = 'subindo';
    } else if (criticas30 < criticas30_60) {
      tendencia = 'descendo';
    }
    
    return { scoreRisco, tendencia };
  }, [interacoes]);

  const cedentesRisco = React.useMemo(
    () =>
      metricasCedentes.cedentesEnriquecidos
        .filter(c => {
          const isHealthRuim = c.health_cedente === "Crítico" || c.health_cedente === "Atenção";
          
          const sacadosCedente = sacadosPorCedente.get(c.id) ?? [];
          const titulosCedente = titulos.filter(t => t.cedente_id === c.id);
          const interacoesCedente = interacoesPorCedente.get(c.id) ?? [];
          
          const { scoreRisco, tendencia } = calcularScoreRisco(c, sacadosCedente, titulosCedente, interacoesCedente);
          
          if (tendencia === 'estavel' && scoreRisco < 50) {
            return false;
          }
          
          return isHealthRuim;
        })
        .sort((a, b) => {
          const sacadosCedenteA = sacadosPorCedente.get(a.id) ?? [];
          const titulosCedenteA = titulos.filter(t => t.cedente_id === a.id);
          const interacoesCedenteA = interacoesPorCedente.get(a.id) ?? [];
          const scoreA = calcularScoreRisco(a, sacadosCedenteA, titulosCedenteA, interacoesCedenteA).scoreRisco;

          const sacadosCedenteB = sacadosPorCedente.get(b.id) ?? [];
          const titulosCedenteB = titulos.filter(t => t.cedente_id === b.id);
          const interacoesCedenteB = interacoesPorCedente.get(b.id) ?? [];
          const scoreB = calcularScoreRisco(b, sacadosCedenteB, titulosCedenteB, interacoesCedenteB).scoreRisco;

          return scoreB - scoreA;
        })
        .slice(0, 5),
    [metricasCedentes.cedentesEnriquecidos, sacadosPorCedente, titulos, interacoesPorCedente, calcularScoreRisco]
  );

  const cedentesExpansao = React.useMemo(
    () =>
      metricasCedentes.cedentesEnriquecidos
        .filter((c) => {
          const atrito = c.media_indice_atrito ?? 0;
          const valorAberto = c.valor_em_aberto ?? 0;
          const percSacadosCriticos = c.percentual_sacados_criticos ?? 0;

          return (
            c.health_cedente === "Saudável" &&
            !c.limite_bloqueado &&
            atrito < 30 &&
            valorAberto > 100000 &&
            percSacadosCriticos < 10
          );
        })
        .sort((a, b) => (b.valor_em_aberto ?? 0) - (a.valor_em_aberto ?? 0))
        .slice(0, 5),
    [metricasCedentes.cedentesEnriquecidos]
  );

  const cedentesPuxarOperacao = React.useMemo(
    () => {
      const cedentesComAlertaOportunidade = new Set(
        alertas
          .filter(a => a.tipo === 'Oportunidade de Expansão' && ['Novo', 'Em Andamento'].includes(a.status))
          .map(a => a.cedente_id)
      );

      return metricasCedentes.cedentesEnriquecidos
        .filter((c) => {
          if (cedentesComAlertaOportunidade.has(c.id)) {
            return true;
          }

          const titulosCedente = titulos.filter(t => t.cedente_id === c.id);
          const valorEmAberto = titulosCedente
            .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
            .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
          
          const percLimite = c.limite_credito > 0
            ? (valorEmAberto / c.limite_credito) * 100
            : 0;

          const sacadosCedente = sacadosPorCedente.get(c.id) ?? [];
          const temSacadoSaudavel = sacadosCedente.some(s => 
            s.flag_saudavel || s.flag_sacado_saudavel || s.health_sacado === 'Saudável'
          );

          const interacoesCedente = interacoesPorCedente.get(c.id) ?? [];

          return (
            c.status_atividade === "Ativo" &&
            !c.limite_bloqueado &&
            percLimite < 100 &&
            temSacadoSaudavel &&
            interacoesCedente.length >= 1
          );
        })
        .sort((a, b) => {
          const aTemAlerta = cedentesComAlertaOportunidade.has(a.id) ? 1 : 0;
          const bTemAlerta = cedentesComAlertaOportunidade.has(b.id) ? 1 : 0;
          
          if (aTemAlerta !== bTemAlerta) {
            return bTemAlerta - aTemAlerta;
          }

          const sacadosA = sacadosPorCedente.get(a.id) ?? [];
          const sacadosB = sacadosPorCedente.get(b.id) ?? [];
          const saudaveisA = sacadosA.filter(s => s.flag_saudavel || s.flag_sacado_saudavel || s.health_sacado === 'Saudável').length;
          const saudaveisB = sacadosB.filter(s => s.flag_saudavel || s.flag_sacado_saudavel || s.health_sacado === 'Saudável').length;
          return saudaveisB - saudaveisA;
        })
        .slice(0, 5);
    },
    [metricasCedentes.cedentesEnriquecidos, titulos, sacadosPorCedente, interacoesPorCedente, alertas]
  );

  return (
    <div className="min-h-screen bg-[#020617]">
      <div className="p-8 md:p-10">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex items-center gap-5 mb-12">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-2xl shadow-cyan-500/20">
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white tracking-tight mb-3">
                Dashboard Executivo
              </h1>
              <p className="text-slate-400 text-lg">
                Visão consolidada: Crédito, Relacionamento e Risco
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="border border-slate-800 shadow-xl bg-slate-900/80 backdrop-blur overflow-hidden relative rounded-2xl transition-all duration-150 hover:shadow-2xl hover:shadow-cyan-500/5">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-cyan-500/10 to-transparent rounded-full -mr-16 -mt-16" />
              <div className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-cyan-500/10 backdrop-blur-sm flex items-center justify-center border border-cyan-500/20">
                    <DollarSign className="w-6 h-6 text-cyan-400" />
                  </div>
                </div>
                <p className="text-slate-500 text-sm font-medium mb-2">
                  Valor em Aberto
                </p>
                <p className="text-3xl font-bold text-cyan-400 mb-1">
                  {formatarValor(valorTotalAberto)}
                </p>
                <p className="text-slate-600 text-sm">
                  {metricasTitulos.titulosAbertos + metricasTitulos.titulosAtrasados} títulos + {parcelasAtrasadas.length} parcelas
                </p>
              </div>
            </div>

            <div className="border border-slate-800 shadow-xl bg-slate-900/80 backdrop-blur overflow-hidden relative rounded-2xl transition-all duration-150 hover:shadow-2xl hover:shadow-blue-500/5">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/10 to-transparent rounded-full -mr-16 -mt-16" />
              <div className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 backdrop-blur-sm flex items-center justify-center border border-blue-500/20">
                    <Building2 className="w-6 h-6 text-blue-400" />
                  </div>
                </div>
                <p className="text-slate-500 text-sm font-medium mb-2">
                  Cedentes Ativos
                </p>
                <p className="text-3xl font-bold text-blue-400 mb-1">{metricasCedentes.cedentesAtivos}</p>
                <p className="text-slate-600 text-sm">
                  {metricasCedentes.totalCedentes} total
                </p>
              </div>
            </div>

            <div className="border border-slate-800 shadow-xl bg-slate-900/80 backdrop-blur overflow-hidden relative rounded-2xl transition-all duration-150 hover:shadow-2xl hover:shadow-rose-500/5">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-rose-500/10 to-transparent rounded-full -mr-16 -mt-16" />
              <div className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-rose-500/10 backdrop-blur-sm flex items-center justify-center border border-rose-500/20">
                    <AlertTriangle className="w-6 h-6 text-rose-400" />
                  </div>
                </div>
                <p className="text-slate-500 text-sm font-medium mb-2">
                  Sacados Críticos
                </p>
                <p className="text-3xl font-bold text-rose-400 mb-1">
                  {metricasSacados.percentualCriticos.toFixed(1)}%
                </p>
                <p className="text-slate-600 text-sm">
                  {metricasSacados.sacadosCriticos} de {metricasSacados.totalSacados}
                </p>
              </div>
            </div>

            <div className="border border-slate-800 shadow-xl bg-slate-900/80 backdrop-blur overflow-hidden relative rounded-2xl transition-all duration-150 hover:shadow-2xl hover:shadow-amber-500/5">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-500/10 to-transparent rounded-full -mr-16 -mt-16" />
              <div className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 backdrop-blur-sm flex items-center justify-center border border-amber-500/20">
                    <TrendingUp className="w-6 h-6 text-amber-400" />
                  </div>
                </div>
                <p className="text-slate-500 text-sm font-medium mb-2">
                  Atrito Médio
                </p>
                <p className="text-3xl font-bold text-amber-400 mb-1">
                  {Math.round(metricasCedentes.atritoMedio)}
                </p>
                <p className="text-slate-600 text-sm">Escala 0–100</p>
              </div>
            </div>

            <div className="border border-slate-800 shadow-xl bg-slate-900/80 backdrop-blur overflow-hidden relative rounded-2xl transition-all duration-150 hover:shadow-2xl hover:shadow-purple-500/5">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-500/10 to-transparent rounded-full -mr-16 -mt-16" />
              <div className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/10 backdrop-blur-sm flex items-center justify-center border border-purple-500/20">
                    <Lock className="w-6 h-6 text-purple-400" />
                  </div>
                </div>
                <p className="text-slate-500 text-sm font-medium mb-2">
                  Limites Bloqueados
                </p>
                <p className="text-3xl font-bold text-purple-400 mb-1">
                  {metricasCedentes.limitesBloqueados}
                </p>
                <p className="text-slate-600 text-sm">
                  {alertas.length} alertas ativos
                </p>
              </div>
            </div>
          </div>

          <TitulosVencer
            titulos={titulos}
            cedentes={metricasCedentes.cedentesEnriquecidos}
            sacados={metricasSacados.sacadosEnriquecidos}
          />

          <AnalisePreditiva
            cedentes={metricasCedentes.cedentesEnriquecidos}
            sacados={metricasSacados.sacadosEnriquecidos}
            interacoes={interacoes}
            titulos={titulos}
          />

          <EvolucaoTemporal data={interacoes} />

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
              subtitle="Limite disponível + sacados saudáveis + engajados"
              cedentes={cedentesPuxarOperacao}
              tipo="puxar"
              loading={loadingCedentes}
            />
          </div>

          <DistribuicaoHealth 
            cedentes={metricasCedentes.cedentesEnriquecidos} 
            sacados={metricasSacados.sacadosEnriquecidos} 
          />
        </div>
      </div>
    </div>
  );
}