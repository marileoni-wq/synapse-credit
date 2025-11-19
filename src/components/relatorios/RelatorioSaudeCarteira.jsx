import React, { useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Activity, Users, TrendingUp, AlertTriangle, Lock } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { calcularMetricasCedentes, calcularMetricasSacados } from "@/components/utils/metricasUnificadas";
import AcoesRecomendadas from "@/components/dashboard/AcoesRecomendadas";
import InsightsPreditivosIA from "@/components/ia/InsightsPreditivosIA";
import { createPageUrl } from "@/utils";

const COLORS = {
  'Saudável': '#10b981',
  'Atenção': '#f59e0b',
  'Crítico': '#ef4444',
};

export default function RelatorioSaudeCarteira({ cedentes, sacados, interacoes, filtros }) {
  const metricasCedentes = useMemo(
    () => calcularMetricasCedentes(cedentes, sacados, interacoes),
    [cedentes, sacados, interacoes]
  );

  const metricasSacados = useMemo(
    () => calcularMetricasSacados(sacados, interacoes),
    [sacados, interacoes]
  );

  const cedentesFiltrados = useMemo(() => {
    if (filtros.cedenteFilter === 'todos') return metricasCedentes.cedentesEnriquecidos;
    return metricasCedentes.cedentesEnriquecidos.filter(c => c.id === filtros.cedenteFilter);
  }, [metricasCedentes.cedentesEnriquecidos, filtros]);

  const sacadosFiltrados = useMemo(() => {
    if (filtros.cedenteFilter === 'todos') return metricasSacados.sacadosEnriquecidos;
    return metricasSacados.sacadosEnriquecidos.filter(s => 
      cedentesFiltrados.some(c => c.id === s.cedente_id)
    );
  }, [metricasSacados.sacadosEnriquecidos, cedentesFiltrados, filtros]);

  const healthMetrics = useMemo(() => {
    const healthCedentes = {
      'Saudável': cedentesFiltrados.filter(c => c.health_cedente === 'Saudável').length,
      'Atenção': cedentesFiltrados.filter(c => c.health_cedente === 'Atenção').length,
      'Crítico': cedentesFiltrados.filter(c => c.health_cedente === 'Crítico').length,
    };

    const healthSacados = {
      'Saudável': sacadosFiltrados.filter(s => s.is_saudavel_calculado).length,
      'Atenção': sacadosFiltrados.filter(s => s.is_atencao_calculado).length,
      'Crítico': sacadosFiltrados.filter(s => s.is_critico_calculado).length,
    };

    const atritorMedio = cedentesFiltrados.length > 0
      ? cedentesFiltrados.reduce((sum, c) => sum + (c.media_indice_atrito || 0), 0) / cedentesFiltrados.length
      : 0;

    const interacoesFiltradas = interacoes.filter(i => 
      cedentesFiltrados.some(c => c.id === i.cedente_id)
    );

    const interacoesCriticasTotal = interacoesFiltradas.filter(i => i.e_critica).length;
    const interacoesPositivasTotal = interacoesFiltradas.filter(i => i.e_positiva).length;

    const limitesBloqueados = cedentesFiltrados.filter(c => c.limite_bloqueado).length;

    return {
      healthCedentes,
      healthSacados,
      atritorMedio,
      interacoesCriticasTotal,
      interacoesPositivasTotal,
      totalCedentes: cedentesFiltrados.length,
      totalSacados: sacadosFiltrados.length,
      limitesBloqueados,
    };
  }, [cedentesFiltrados, sacadosFiltrados, interacoes]);

  const dadosHealthCedentes = Object.entries(healthMetrics.healthCedentes).map(([name, value]) => ({
    name,
    value,
    color: COLORS[name],
  }));

  const dadosHealthSacados = Object.entries(healthMetrics.healthSacados).map(([name, value]) => ({
    name,
    value,
    color: COLORS[name],
  }));

  const distribuicaoAtrito = useMemo(() => {
    const faixas = {
      'Baixo (0-30)': 0,
      'Médio (31-60)': 0,
      'Alto (61-100)': 0,
    };

    cedentesFiltrados.forEach(c => {
      const atrito = c.media_indice_atrito || 0;
      if (atrito <= 30) faixas['Baixo (0-30)']++;
      else if (atrito <= 60) faixas['Médio (31-60)']++;
      else faixas['Alto (61-100)']++;
    });

    return Object.entries(faixas).map(([name, value]) => ({ name, value }));
  }, [cedentesFiltrados]);

  const totalInteracoes = interacoes.filter(i => 
    cedentesFiltrados.some(c => c.id === i.cedente_id)
  ).length;

  const interacoesPositivas = healthMetrics.interacoesPositivasTotal;
  const interacoesCriticas = healthMetrics.interacoesCriticasTotal;

  const dadosParaIA = useMemo(() => ({
    cedentes: {
      total: healthMetrics.totalCedentes,
      criticos_percentual: (healthMetrics.healthCedentes['Crítico'] / healthMetrics.totalCedentes * 100) || 0,
      atencao_percentual: (healthMetrics.healthCedentes['Atenção'] / healthMetrics.totalCedentes * 100) || 0,
      saudaveis_percentual: (healthMetrics.healthCedentes['Saudável'] / healthMetrics.totalCedentes * 100) || 0,
      atrito_medio: healthMetrics.atritorMedio,
      limites_bloqueados: healthMetrics.limitesBloqueados
    },
    sacados: {
      total: healthMetrics.totalSacados,
      criticos_percentual: (healthMetrics.healthSacados['Crítico'] / healthMetrics.totalSacados * 100) || 0,
      atencao_percentual: (healthMetrics.healthSacados['Atenção'] / healthMetrics.totalSacados * 100) || 0,
      atrito_medio: metricasSacados.atritoMedio
    },
    interacoes: {
      total: totalInteracoes,
      positivas: interacoesPositivas,
      criticas: interacoesCriticas
    }
  }), [healthMetrics, metricasSacados, totalInteracoes, interacoesPositivas, interacoesCriticas]);

  const acoesSaude = useMemo(() => {
    const acoes = [];

    // Cedentes críticos
    if (healthMetrics.healthCedentes['Crítico'] > 0) {
      const percentualCritico = (healthMetrics.healthCedentes['Crítico'] / healthMetrics.totalCedentes) * 100;
      acoes.push({
        prioridade: percentualCritico > 20 ? 'Urgente' : 'Alta',
        categoria: 'Saúde',
        icone: 'alerta',
        titulo: `${healthMetrics.healthCedentes['Crítico']} cedente(s) em estado crítico`,
        descricao: 'Cedentes críticos representam alto risco de churn e inadimplência. Ação imediata necessária.',
        detalhes: [
          `${percentualCritico.toFixed(0)}% da carteira`,
          `Atrito médio: ${healthMetrics.atritorMedio.toFixed(0)}`
        ],
        acoes: [
          { label: 'Ver Cedentes Críticos', url: createPageUrl('Cedentes') },
          { label: 'Agendar Visita', url: createPageUrl('VisitasEmLoco') }
        ]
      });
    }

    // Limites bloqueados
    if (healthMetrics.limitesBloqueados > 0) {
      acoes.push({
        prioridade: 'Urgente',
        categoria: 'Crédito',
        icone: 'alerta',
        titulo: `${healthMetrics.limitesBloqueados} limite(s) bloqueado(s)`,
        descricao: 'Cedentes bloqueados não podem operar. Revisar urgentemente para desbloquear ou ajustar.',
        acoes: [
          { label: 'Revisar Bloqueios', url: createPageUrl('Cedentes') }
        ]
      });
    }

    // Atrito alto
    if (healthMetrics.atritorMedio > 60) {
      acoes.push({
        prioridade: 'Alta',
        categoria: 'Relacionamento',
        icone: 'contato',
        titulo: 'Índice de atrito médio elevado',
        descricao: `Atrito em ${healthMetrics.atritorMedio.toFixed(0)} indica tensão generalizada no relacionamento com cedentes.`,
        acoes: [
          { label: 'Analisar Interações', url: createPageUrl('ListaInteracoes') },
          { label: 'Dashboard Relacionamento', url: createPageUrl('DashboardRelacionamento') }
        ]
      });
    }

    // Interações críticas vs positivas
    if (healthMetrics.interacoesCriticasTotal > healthMetrics.interacoesPositivasTotal) {
      acoes.push({
        prioridade: 'Média',
        categoria: 'CS',
        icone: 'contato',
        titulo: 'Mais interações críticas que positivas',
        descricao: 'Desequilíbrio no relacionamento. Aumentar ações proativas e positivas com cedentes.',
        detalhes: [
          `${healthMetrics.interacoesCriticasTotal} críticas`,
          `${healthMetrics.interacoesPositivasTotal} positivas`
        ],
        acoes: [
          { label: 'Planejar Ações Positivas', url: createPageUrl('NovaInteracao') }
        ]
      });
    }

    // Sacados críticos
    const percentualSacadosCriticos = (healthMetrics.healthSacados['Crítico'] / healthMetrics.totalSacados) * 100;
    if (percentualSacadosCriticos > 25) {
      acoes.push({
        prioridade: 'Alta',
        categoria: 'Risco',
        icone: 'cliente',
        titulo: `${healthMetrics.healthSacados['Crítico']} sacado(s) crítico(s)`,
        descricao: 'Alto percentual de sacados críticos indica concentração de risco na carteira.',
        detalhes: [
          `${percentualSacadosCriticos.toFixed(0)}% do total`
        ],
        acoes: [
          { label: 'Ver Sacados Críticos', url: createPageUrl('Sacados') }
        ]
      });
    }

    // Oportunidade - carteira saudável
    if (healthMetrics.healthCedentes['Saudável'] > healthMetrics.totalCedentes * 0.7) {
      acoes.push({
        prioridade: 'Baixa',
        categoria: 'Oportunidade',
        icone: 'oportunidade',
        titulo: 'Carteira predominantemente saudável',
        descricao: 'Mais de 70% dos cedentes em estado saudável. Momento ideal para expansão e novas parcerias.',
        acoes: [
          { label: 'Cadastrar Novo Cedente', url: createPageUrl('CadastrarCedente') }
        ]
      });
    }

    return acoes.sort((a, b) => {
      const ordem = { 'Urgente': 0, 'Alta': 1, 'Média': 2, 'Baixa': 3 };
      return ordem[a.prioridade] - ordem[b.prioridade];
    });
  }, [healthMetrics, cedentesFiltrados]);

  return (
    <div className="space-y-6">
      <InsightsPreditivosIA
        contexto="Relatório de Saúde da Carteira - Análise de risco e relacionamento"
        tipoAnalise="Saúde e Risco"
        dados={dadosParaIA}
      />

      <AcoesRecomendadas acoes={acoesSaude} titulo="Ações de Saúde" />
      
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-600 to-green-700 text-white">
          <CardContent className="p-6">
            <Activity className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-emerald-100 text-sm font-medium mb-1">Cedentes Saudáveis</p>
            <p className="text-4xl font-bold">{healthMetrics.healthCedentes['Saudável']}</p>
            <p className="text-emerald-100 text-xs mt-2">
              {((healthMetrics.healthCedentes['Saudável'] / healthMetrics.totalCedentes) * 100 || 0).toFixed(0)}% do total
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <CardContent className="p-6">
            <AlertTriangle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-orange-100 text-sm font-medium mb-1">Em Atenção</p>
            <p className="text-4xl font-bold">{healthMetrics.healthCedentes['Atenção']}</p>
            <p className="text-orange-100 text-xs mt-2">Cedentes</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-600 to-red-700 text-white">
          <CardContent className="p-6">
            <AlertTriangle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-red-100 text-sm font-medium mb-1">Críticos</p>
            <p className="text-4xl font-bold">{healthMetrics.healthCedentes['Crítico']}</p>
            <p className="text-red-100 text-xs mt-2">Requerem ação imediata</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <CardContent className="p-6">
            <TrendingUp className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-blue-100 text-sm font-medium mb-1">Atrito Médio</p>
            <p className="text-4xl font-bold">{healthMetrics.atritorMedio.toFixed(0)}</p>
            <p className="text-blue-100 text-xs mt-2">Índice 0-100</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-600 to-purple-700 text-white">
          <CardContent className="p-6">
            <Lock className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-purple-100 text-sm font-medium mb-1">Bloqueados</p>
            <p className="text-4xl font-bold">{healthMetrics.limitesBloqueados}</p>
            <p className="text-purple-100 text-xs mt-2">Limites suspensos</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg">Health - Cedentes</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dadosHealthCedentes}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {dadosHealthCedentes.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg">Health - Sacados</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dadosHealthSacados}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {dadosHealthSacados.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg">Distribuição de Atrito - Cedentes</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={distribuicaoAtrito}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" name="Quantidade" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-50 to-green-50">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4">Interações Positivas</h3>
            <p className="text-5xl font-bold text-emerald-600 mb-2">{healthMetrics.interacoesPositivasTotal}</p>
            <p className="text-sm text-slate-600">Contribuem para melhoria do relacionamento</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-50 to-red-50">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4">Interações Críticas</h3>
            <p className="text-5xl font-bold text-rose-600 mb-2">{healthMetrics.interacoesCriticasTotal}</p>
            <p className="text-sm text-slate-600">Requerem atenção e intervenção</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}