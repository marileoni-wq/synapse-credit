import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { TrendingUp, Building2, AlertTriangle, DollarSign, Lock, Users, RefreshCw } from "lucide-react";
import { formatarValor } from "@/components/utils/formatters";
import { calcularMetricasCedentes, calcularMetricasSacados, calcularMetricasTitulos } from "@/components/utils/metricasUnificadas";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

import EvolucaoTemporal from "../components/dashboard/EvolucaoTemporal";
import TopCedentes from "../components/dashboard/TopCedentes";
import DistribuicaoHealth from "../components/dashboard/DistribuicaoHealth";
import TitulosVencer from "../components/dashboard/TitulosVencer";
import AnalisePreditiva from "../components/dashboard/AnalisePreditiva";
import InsightsPreditivosIA from "../components/ia/InsightsPreditivosIA";

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["cedentes"] }),
      queryClient.invalidateQueries({ queryKey: ["sacados"] }),
      queryClient.invalidateQueries({ queryKey: ["titulos"] }),
      queryClient.invalidateQueries({ queryKey: ["parcelas"] }),
      queryClient.invalidateQueries({ queryKey: ["interacoes"] }),
      queryClient.invalidateQueries({ queryKey: ["alertas"] }),
      queryClient.invalidateQueries({ queryKey: ["oportunidades"] }),
    ]);
    toast.success("Dashboard atualizado!");
    setIsRefreshing(false);
  };

  const { data: cedentes = [], isLoading: loadingCedentes } = useQuery({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list(),
    refetchInterval: 5000,
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ["sacados"],
    queryFn: () => base44.entities.Sacado.list(),
    refetchInterval: 5000,
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ["alertas"],
    queryFn: () => base44.entities.Alerta.filter({ status: "Novo" }),
    refetchInterval: 5000,
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ["interacoes"],
    queryFn: () => base44.entities.Interacao.list("-created_date"),
    refetchInterval: 5000,
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ["titulos"],
    queryFn: () => base44.entities.Titulo.list("-data_vencimento"),
    refetchInterval: 5000,
  });

  const { data: parcelas = [] } = useQuery({
    queryKey: ["parcelas"],
    queryFn: () => base44.entities.Parcela.list(),
    refetchInterval: 5000,
  });

  const { data: oportunidades = [] } = useQuery({
    queryKey: ["oportunidades"],
    queryFn: () => base44.entities.Oportunidade.list(),
    refetchInterval: 5000,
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

  const cedentesComTitulosAberto = React.useMemo(() => {
    const cedentesComAberto = new Set();
    titulos.forEach(t => {
      if ((t.status === 'Aberto' || t.status === 'Em Atraso') && t.cedente_id) {
        cedentesComAberto.add(t.cedente_id);
      }
    });
    return cedentesComAberto;
  }, [titulos]);

  const cedentesRisco = React.useMemo(
    () =>
      metricasCedentes.cedentesEnriquecidos
        .filter(c => {
          if (!cedentesComTitulosAberto.has(c.id)) return false;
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
    [metricasCedentes.cedentesEnriquecidos, sacadosPorCedente, titulos, interacoesPorCedente, calcularScoreRisco, cedentesComTitulosAberto]
  );

  const cedentesExpansao = React.useMemo(
    () => {
      const riscoIds = new Set(cedentesRisco.map(c => c.id));
      
      return metricasCedentes.cedentesEnriquecidos
        .filter((c) => {
          if (riscoIds.has(c.id)) return false;
          if (!cedentesComTitulosAberto.has(c.id)) return false;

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
        .slice(0, 5);
    },
    [metricasCedentes.cedentesEnriquecidos, cedentesRisco, cedentesComTitulosAberto]
  );

  const cedentesPuxarOperacao = React.useMemo(
    () => {
      const riscoIds = new Set(cedentesRisco.map(c => c.id));
      const expansaoIds = new Set(cedentesExpansao.map(c => c.id));
      
      const cedentesComAlertaOportunidade = new Set(
        alertas
          .filter(a => a.tipo === 'Oportunidade de Expansão' && ['Novo', 'Em Andamento'].includes(a.status))
          .map(a => a.cedente_id)
      );

      return metricasCedentes.cedentesEnriquecidos
        .filter((c) => {
          if (riscoIds.has(c.id) || expansaoIds.has(c.id)) return false;
          if (c.status_atividade !== "Ativo") return false;
          if (!cedentesComTitulosAberto.has(c.id)) return false;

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
    [metricasCedentes.cedentesEnriquecidos, titulos, sacadosPorCedente, interacoesPorCedente, alertas, cedentesRisco, cedentesExpansao, cedentesComTitulosAberto]
  );

  const dadosParaIA = React.useMemo(() => {
    const cedentesPorSegmento = cedentes.reduce((acc, c) => {
      const seg = c.segmento_cedente || 'Não informado';
      acc[seg] = (acc[seg] || 0) + 1;
      return acc;
    }, {});

    const valorAbertoPorSegmento = cedentes.reduce((acc, c) => {
      const seg = c.segmento_cedente || 'Não informado';
      acc[seg] = (acc[seg] || 0) + (c.valor_em_aberto || 0);
      return acc;
    }, {});

    return {
      resumo: {
        cedentes_total: metricasCedentes.totalCedentes,
        cedentes_criticos: metricasCedentes.cedentesCriticos,
        cedentes_ativos: metricasCedentes.cedentesAtivos,
        sacados_total: metricasSacados.totalSacados,
        sacados_criticos: metricasSacados.sacadosCriticos,
        valor_aberto_total: valorTotalAberto,
        taxa_inadimplencia: metricasTitulos.taxaInadimplencia,
        limites_bloqueados: metricasCedentes.limitesBloqueados,
        atrito_medio: metricasCedentes.atritoMedio,
        distribuicao_por_segmento: cedentesPorSegmento,
        valor_aberto_por_segmento: valorAbertoPorSegmento
      },
      cedentes_risco: cedentesRisco.slice(0, 3).map(c => ({
        nome: c.nome,
        segmento: c.segmento_cedente,
        health: c.health_cedente,
        valor_aberto: c.valor_em_aberto
      })),
      cedentes_expansao: cedentesExpansao.slice(0, 3).map(c => ({
        nome: c.nome,
        segmento: c.segmento_cedente,
        valor_aberto: c.valor_em_aberto
      }))
    };
  }, [metricasCedentes, metricasSacados, metricasTitulos, valorTotalAberto, cedentesRisco, cedentesExpansao, cedentes]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50/20 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-700 flex items-center justify-center shadow-xl shadow-cyan-500/20">
                <TrendingUp className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">
                  Dashboard Executivo
                </h1>
                <p className="text-slate-600 mt-1">Visão consolidada: Crédito, Relacionamento e Risco</p>
              </div>
            </div>
            <Button
              onClick={handleRefresh}
              disabled={isRefreshing}
              variant="outline"
              className="gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Atualizar Agora
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <AlertTriangle className="w-8 h-8 opacity-80" />
                  <div className="text-right">
                    <p className="text-red-100 text-xs font-medium">Cedentes em Risco</p>
                    <p className="text-4xl font-bold">{cedentesRisco.length}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-red-100">Críticos Totais</span>
                  <span className="font-bold">{metricasCedentes.cedentesCriticos}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-600 to-green-700 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <TrendingUp className="w-8 h-8 opacity-80" />
                  <div className="text-right">
                    <p className="text-emerald-100 text-xs font-medium">Oportunidades</p>
                    <p className="text-4xl font-bold">{cedentesExpansao.length + cedentesPuxarOperacao.length}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-emerald-100">Expansão</span>
                  <span className="font-bold">{cedentesExpansao.length}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <DollarSign className="w-8 h-8 opacity-80" />
                  <div className="text-right">
                    <p className="text-orange-100 text-xs font-medium">Alertas Ativos</p>
                    <p className="text-4xl font-bold">{alertas.length}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-orange-100">Inadimplência</span>
                  <span className="font-bold">{metricasTitulos.taxaInadimplencia.toFixed(1)}%</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <AnalisePreditiva
            cedentes={metricasCedentes.cedentesEnriquecidos}
            sacados={metricasSacados.sacadosEnriquecidos}
            interacoes={interacoes}
            titulos={titulos}
          />

          <div className="space-y-4">
            <div className="px-1">
              <h2 className="text-base font-medium text-slate-700">Suporte Visual</h2>
              <p className="text-xs text-slate-500 mt-1">Complemento aos insights da IA</p>
            </div>

            <div className="grid lg:grid-cols-3 gap-4">
              <TopCedentes
                title="Cedentes em Risco"
                subtitle="Prioridade máxima"
                cedentes={cedentesRisco}
                tipo="risco"
                loading={loadingCedentes}
              />
              <TopCedentes
                title="Expansão Estruturada"
                subtitle="Saudáveis + alto volume"
                cedentes={cedentesExpansao}
                tipo="expansao"
                loading={loadingCedentes}
              />
              <TopCedentes
                title="Puxar Operação"
                subtitle="Limite + engajamento"
                cedentes={cedentesPuxarOperacao}
                tipo="puxar"
                loading={loadingCedentes}
              />
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <TitulosVencer
                titulos={titulos}
                cedentes={metricasCedentes.cedentesEnriquecidos}
                sacados={metricasSacados.sacadosEnriquecidos}
              />
              
              <DistribuicaoHealth 
                cedentes={metricasCedentes.cedentesEnriquecidos} 
                sacados={metricasSacados.sacadosEnriquecidos} 
              />
            </div>

            <EvolucaoTemporal data={interacoes} />
          </div>
        </div>
      </div>
    </div>
  );
}