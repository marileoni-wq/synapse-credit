import React, { useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, DollarSign, AlertTriangle, Lock } from "lucide-react";
import { formatarValor } from "@/components/utils/formatters";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { calcularTendenciasTemporais, calcularMetricasCedentes } from "@/components/utils/metricasUnificadas";
import AcoesRecomendadas from "@/components/dashboard/AcoesRecomendadas";
import InsightsPreditivosIA from "@/components/ia/InsightsPreditivosIA";
import { createPageUrl } from "@/utils";

export default function RelatorioTendenciasCredito({ cedentes, sacados, titulos, interacoes, alertas, filtros }) {
  const metricasCedentes = useMemo(
    () => calcularMetricasCedentes(cedentes, sacados, interacoes),
    [cedentes, sacados, interacoes]
  );

  const tendenciasTemporais = useMemo(
    () => calcularTendenciasTemporais(titulos, interacoes, alertas),
    [titulos, interacoes, alertas]
  );

  const metricas = useMemo(() => {
    const totalValorAberto = titulos
      .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

    const titulosAtrasados = titulos.filter(t => t.status === 'Em Atraso').length;
    const taxaInadimplenciaAtual = titulos.length > 0 ? (titulosAtrasados / titulos.length) * 100 : 0;

    const alertasAlta = alertas.filter(a => a.prioridade === 'Alta' && ['Novo', 'Em Andamento'].includes(a.status)).length;

    const crescimentoCarteira = tendenciasTemporais.length >= 2
      ? ((tendenciasTemporais[tendenciasTemporais.length - 1].valorAberto - tendenciasTemporais[0].valorAberto) / tendenciasTemporais[0].valorAberto) * 100
      : 0;

    return {
      totalValorAberto,
      taxaInadimplenciaAtual,
      cedentesCriticos: metricasCedentes.cedentesCriticos,
      exposicaoCritica: metricasCedentes.exposicaoCritica,
      limitesBloqueados: metricasCedentes.limitesBloqueados,
      alertasAlta,
      crescimentoCarteira,
    };
  }, [titulos, alertas, tendenciasTemporais, metricasCedentes]);

  const concentracaoRisco = useMemo(() => {
    return metricasCedentes.cedentesEnriquecidos
      .sort((a, b) => (b.valor_em_aberto || 0) - (a.valor_em_aberto || 0))
      .slice(0, 10)
      .map(c => ({
        nome: c.nome.length > 20 ? c.nome.substring(0, 20) + '...' : c.nome,
        exposicao: (c.valor_em_aberto || 0) / 1000,
        health: c.health_cedente,
        percCriticos: c.percentual_sacados_criticos || 0,
        bloqueado: c.limite_bloqueado,
      }));
  }, [metricasCedentes.cedentesEnriquecidos]);

  const acoesTendencias = useMemo(() => {
    const acoes = [];

    // Taxa de inadimplência crescente
    if (metricas.taxaInadimplenciaAtual > 10) {
      const tendencia = tendenciasTemporais.length >= 2 
        ? tendenciasTemporais[tendenciasTemporais.length - 1].taxaInadimplencia - tendenciasTemporais[0].taxaInadimplencia
        : 0;

      acoes.push({
        prioridade: tendencia > 0 ? 'Alta' : 'Média',
        categoria: 'Tendência',
        icone: 'alerta',
        titulo: `Taxa de inadimplência em ${metricas.taxaInadimplenciaAtual.toFixed(1)}%`,
        descricao: tendencia > 0 
          ? 'Tendência de crescimento. Intensificar ações de cobrança e revisar política de crédito.'
          : 'Taxa elevada mas estável. Manter acompanhamento próximo.',
        acoes: [
          { label: 'Ver Títulos Atrasados', url: createPageUrl('Titulos') },
          { label: 'Análise Preditiva', url: createPageUrl('Dashboard') }
        ]
      });
    }

    // Crescimento da carteira
    if (Math.abs(metricas.crescimentoCarteira) > 20) {
      acoes.push({
        prioridade: metricas.crescimentoCarteira < -20 ? 'Alta' : 'Média',
        categoria: 'Carteira',
        icone: metricas.crescimentoCarteira > 0 ? 'oportunidade' : 'alerta',
        titulo: metricas.crescimentoCarteira > 0 
          ? `Crescimento de ${metricas.crescimentoCarteira.toFixed(1)}% vs 6 meses`
          : `Redução de ${Math.abs(metricas.crescimentoCarteira).toFixed(1)}% vs 6 meses`,
        descricao: metricas.crescimentoCarteira > 0
          ? 'Crescimento significativo da carteira. Garantir que estrutura de cobrança e CS acompanhe expansão.'
          : 'Redução significativa da carteira. Investigar causas e criar plano de reversão.',
        acoes: [
          { label: 'Análise Detalhada', url: createPageUrl('DashboardRelacionamento') }
        ]
      });
    }

    // Exposição crítica alta
    if (metricas.exposicaoCritica > metricas.totalValorAberto * 0.3) {
      acoes.push({
        prioridade: 'Alta',
        categoria: 'Risco',
        icone: 'alerta',
        titulo: 'Concentração crítica de exposição',
        descricao: `${formatarValor(metricas.exposicaoCritica)} em cedentes críticos representa mais de 30% da carteira.`,
        detalhes: [
          `${metricas.cedentesCriticos} cedentes críticos`
        ],
        acoes: [
          { label: 'Revisar Limites', url: createPageUrl('Cedentes') },
          { label: 'Agendar Visitas', url: createPageUrl('VisitasEmLoco') }
        ]
      });
    }

    // Alertas de alta prioridade
    if (metricas.alertasAlta > 5) {
      acoes.push({
        prioridade: 'Alta',
        categoria: 'Alertas',
        icone: 'alerta',
        titulo: `${metricas.alertasAlta} alerta(s) de alta prioridade ativos`,
        descricao: 'Volume elevado de alertas críticos requer atenção imediata.',
        acoes: [
          { label: 'Ver Alertas', url: createPageUrl('Alertas') }
        ]
      });
    }

    // Limites bloqueados
    if (metricas.limitesBloqueados > 0) {
      acoes.push({
        prioridade: 'Urgente',
        categoria: 'Crédito',
        icone: 'alerta',
        titulo: `${metricas.limitesBloqueados} limite(s) bloqueado(s)`,
        descricao: 'Operações suspensas impedem crescimento e podem gerar churn.',
        acoes: [
          { label: 'Revisar Bloqueios', url: createPageUrl('Cedentes') }
        ]
      });
    }

    // Concentração em poucos cedentes
    const top3Exposicao = concentracaoRisco.slice(0, 3).reduce((sum, c) => sum + c.exposicao, 0) * 1000;
    if (top3Exposicao > metricas.totalValorAberto * 0.5) {
      acoes.push({
        prioridade: 'Média',
        categoria: 'Concentração',
        icone: 'alerta',
        titulo: 'Alta concentração nos top 3 cedentes',
        descricao: 'Mais de 50% da exposição em apenas 3 cedentes. Diversificar carteira reduz risco sistêmico.',
        acoes: [
          { label: 'Estratégia de Diversificação', url: createPageUrl('Cedentes') }
        ]
      });
    }

    return acoes.sort((a, b) => {
      const ordem = { 'Urgente': 0, 'Alta': 1, 'Média': 2, 'Baixa': 3 };
      return ordem[a.prioridade] - ordem[b.prioridade];
    });
  }, [metricas, tendenciasTemporais, concentracaoRisco]);

  const dadosParaIA = useMemo(() => ({
    metricas_atuais: {
      exposicao_total: metricas.totalValorAberto,
      taxa_inadimplencia: metricas.taxaInadimplenciaAtual,
      exposicao_critica: metricas.exposicaoCritica,
      limites_bloqueados: metricas.limitesBloqueados,
      crescimento_carteira: metricas.crescimentoCarteira
    },
    evolucao_temporal: tendenciasTemporais,
    top_cedentes_concentracao: concentracaoRisco.slice(0, 5).map(c => ({
      nome: c.nome,
      exposicao: c.exposicao,
      health: c.health
    }))
  }), [metricas, tendenciasTemporais, concentracaoRisco]);

  return (
    <div className="space-y-6">
      <InsightsPreditivosIA
        contexto="Relatório de Tendências de Crédito - Análise de exposição e risco de crédito"
        tipoAnalise="Tendências de Crédito"
        dados={dadosParaIA}
      />

      <AcoesRecomendadas acoes={acoesTendencias} titulo="Sinais e Tendências" />
      
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <CardContent className="p-6">
            <DollarSign className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-blue-100 text-sm font-medium mb-1">Exposição Total</p>
            <p className="text-3xl font-bold">{formatarValor(metricas.totalValorAberto)}</p>
            <div className="flex items-center gap-1 mt-2 text-xs">
              {metricas.crescimentoCarteira >= 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              <span>{Math.abs(metricas.crescimentoCarteira).toFixed(1)}% vs 6 meses atrás</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-600 to-red-700 text-white">
          <CardContent className="p-6">
            <AlertTriangle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-red-100 text-sm font-medium mb-1">Taxa Inadimplência</p>
            <p className="text-4xl font-bold">{metricas.taxaInadimplenciaAtual.toFixed(1)}%</p>
            <p className="text-red-100 text-xs mt-2">Carteira atual</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <CardContent className="p-6">
            <AlertTriangle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-orange-100 text-sm font-medium mb-1">Exposição Crítica</p>
            <p className="text-3xl font-bold">{formatarValor(metricas.exposicaoCritica)}</p>
            <p className="text-orange-100 text-xs mt-2">{metricas.cedentesCriticos} cedentes críticos</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-600 to-purple-700 text-white">
          <CardContent className="p-6">
            <AlertTriangle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-purple-100 text-sm font-medium mb-1">Alertas Alta</p>
            <p className="text-4xl font-bold">{metricas.alertasAlta}</p>
            <p className="text-purple-100 text-xs mt-2">Requerem ação imediata</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-slate-600 to-slate-700 text-white">
          <CardContent className="p-6">
            <Lock className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-slate-100 text-sm font-medium mb-1">Limites Bloqueados</p>
            <p className="text-4xl font-bold">{metricas.limitesBloqueados}</p>
            <p className="text-slate-100 text-xs mt-2">Operações suspensas</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Evolução da Carteira (6 meses)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={tendenciasTemporais}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" style={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="valorAberto"
                stroke="#3b82f6"
                strokeWidth={3}
                name="Valor Aberto (R$ mil)"
                dot={{ fill: '#3b82f6', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            Tendência de Inadimplência
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={tendenciasTemporais}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" style={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="taxaInadimplencia"
                stroke="#ef4444"
                strokeWidth={3}
                name="Taxa Inadimplência (%)"
                dot={{ fill: '#ef4444', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
            Concentração de Risco - Top 10 Cedentes
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={concentracaoRisco}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="nome" stroke="#64748b" style={{ fontSize: 11 }} angle={-45} textAnchor="end" height={100} />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Legend />
              <Bar dataKey="exposicao" fill="#3b82f6" name="Exposição (R$ mil)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-purple-600" />
            Indicadores de Alerta
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={tendenciasTemporais}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Legend />
              <Bar dataKey="interacoesCriticas" fill="#ef4444" name="Interações Críticas" radius={[8, 8, 0, 0]} />
              <Bar dataKey="alertasAlta" fill="#a855f7" name="Alertas Alta" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}