import React, { useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { TrendingUp, Users, Building2, AlertTriangle, DollarSign, MessageSquare, CheckSquare, Bell, Lock } from "lucide-react";
import { formatarValor } from "@/components/utils/formatters";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { calcularMetricasCedentes, calcularMetricasSacados, calcularMetricasTitulos } from "@/components/utils/metricasUnificadas";
import AcoesRecomendadas from "@/components/dashboard/AcoesRecomendadas";
import { createPageUrl } from "@/utils";

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function DashboardConsolidado({ cedentes, sacados, titulos, interacoes, alertas, notas, tarefas, filtros }) {
  // Usar métricas unificadas
  const metricasCedentes = useMemo(
    () => calcularMetricasCedentes(cedentes, sacados, interacoes),
    [cedentes, sacados, interacoes]
  );

  const metricasSacados = useMemo(
    () => calcularMetricasSacados(sacados, interacoes),
    [sacados, interacoes]
  );

  const metricasTitulos = useMemo(
    () => calcularMetricasTitulos(titulos),
    [titulos]
  );

  const kpis = useMemo(() => {
    const interacoesCriticas = interacoes.filter(i => i.e_critica).length;
    const alertasAtivos = alertas.filter(a => ['Novo', 'Em Andamento'].includes(a.status)).length;
    
    const tarefasPendentes = tarefas.filter(t => t.status === 'Pendente').length;
    const notasRecentes = notas.filter(n => {
      const dias = (new Date() - new Date(n.created_date)) / (1000 * 60 * 60 * 24);
      return dias <= 30;
    }).length;

    return {
      totalCedentes: metricasCedentes.totalCedentes,
      cedentesCriticos: metricasCedentes.cedentesCriticos,
      percCedentesCriticos: metricasCedentes.percentualCriticos,
      limitesBloqueados: metricasCedentes.limitesBloqueados,
      totalSacados: metricasSacados.totalSacados,
      sacadosCriticos: metricasSacados.sacadosCriticos,
      percSacadosCriticos: metricasSacados.percentualCriticos,
      valorEmAberto: metricasTitulos.valorAberto,
      titulosAtrasados: metricasTitulos.titulosAtrasados,
      taxaInadimplencia: metricasTitulos.taxaInadimplencia,
      exposicaoCritica: metricasCedentes.exposicaoCritica,
      interacoesCriticas,
      alertasAtivos,
      tarefasPendentes,
      notasRecentes,
    };
  }, [metricasCedentes, metricasSacados, metricasTitulos, interacoes, alertas, notas, tarefas]);

  const distribuicaoHealth = useMemo(() => {
    return [
      { name: 'Saudável', value: metricasCedentes.cedentesSaudaveis, color: COLORS[1] },
      { name: 'Atenção', value: metricasCedentes.cedentesAtencao, color: COLORS[2] },
      { name: 'Crítico', value: metricasCedentes.cedentesCriticos, color: COLORS[3] },
    ];
  }, [metricasCedentes]);

  const topCedentesRisco = useMemo(() => {
    return metricasCedentes.cedentesEnriquecidos
      .filter(c => c.health_cedente === 'Crítico' || c.health_cedente === 'Atenção')
      .sort((a, b) => (b.media_indice_atrito || 0) - (a.media_indice_atrito || 0))
      .slice(0, 10)
      .map(c => ({
        nome: c.nome.length > 20 ? c.nome.substring(0, 20) + '...' : c.nome,
        atrito: c.media_indice_atrito || 0,
        health: c.health_cedente,
        bloqueado: c.limite_bloqueado,
      }));
  }, [metricasCedentes.cedentesEnriquecidos]);

  const acoesRecomendadas = useMemo(() => {
    const acoes = [];

    // Alertas críticos - limites bloqueados
    if (kpis.limitesBloqueados > 0) {
      acoes.push({
        prioridade: 'Urgente',
        categoria: 'Crédito',
        icone: 'alerta',
        titulo: `${kpis.limitesBloqueados} cedente(s) com limite bloqueado`,
        descricao: 'Estes cedentes não podem operar. Ação imediata necessária para revisar situação e desbloquear ou ajustar limites.',
        acoes: [
          { label: 'Ver Cedentes', url: createPageUrl('Cedentes') }
        ]
      });
    }

    // Taxa de inadimplência alta
    if (kpis.taxaInadimplencia > 15) {
      acoes.push({
        prioridade: 'Alta',
        categoria: 'Cobrança',
        icone: 'alerta',
        titulo: `Taxa de inadimplência em ${kpis.taxaInadimplencia.toFixed(1)}%`,
        descricao: 'Taxa acima do ideal. Revisar títulos atrasados e intensificar ações de cobrança.',
        detalhes: [
          `${kpis.titulosAtrasados} títulos atrasados`,
          `${formatarValor(kpis.valorEmAberto)} em aberto`
        ],
        acoes: [
          { label: 'Ver Títulos', url: createPageUrl('Titulos') },
          { label: 'Registrar Cobrança', url: createPageUrl('NovaInteracao') }
        ]
      });
    }

    // Cedentes críticos
    if (kpis.cedentesCriticos > 0) {
      acoes.push({
        prioridade: kpis.cedentesCriticos >= 3 ? 'Alta' : 'Média',
        categoria: 'Relacionamento',
        icone: 'cliente',
        titulo: `${kpis.cedentesCriticos} cedente(s) em situação crítica`,
        descricao: 'Cedentes com health crítico requerem atenção prioritária. Considerar reunião executiva ou visita em loco.',
        detalhes: [
          `${kpis.percCedentesCriticos.toFixed(0)}% da carteira`,
          `${formatarValor(kpis.exposicaoCritica)} de exposição`
        ],
        acoes: [
          { label: 'Ver Cedentes Críticos', url: createPageUrl('Cedentes') },
          { label: 'Agendar Visita', url: createPageUrl('VisitasEmLoco') }
        ]
      });
    }

    // Interações críticas
    if (kpis.interacoesCriticas > 5) {
      acoes.push({
        prioridade: 'Alta',
        categoria: 'CS',
        icone: 'contato',
        titulo: `${kpis.interacoesCriticas} interações críticas registradas`,
        descricao: 'Alto volume de interações críticas indica tensão no relacionamento. Revisar casos e criar planos de ação.',
        acoes: [
          { label: 'Ver Interações', url: createPageUrl('ListaInteracoes') },
          { label: 'Gerar Alertas', url: createPageUrl('Alertas') }
        ]
      });
    }

    // Sacados críticos
    if (kpis.sacadosCriticos > kpis.totalSacados * 0.2) {
      acoes.push({
        prioridade: 'Média',
        categoria: 'Risco',
        icone: 'cliente',
        titulo: `${kpis.sacadosCriticos} sacado(s) crítico(s)`,
        descricao: 'Mais de 20% dos sacados estão críticos. Revisar concentração de risco e considerar limites por sacado.',
        detalhes: [
          `${kpis.percSacadosCriticos.toFixed(0)}% do total`,
        ],
        acoes: [
          { label: 'Ver Sacados', url: createPageUrl('Sacados') }
        ]
      });
    }

    // Tarefas pendentes
    if (kpis.tarefasPendentes > 10) {
      acoes.push({
        prioridade: 'Média',
        categoria: 'Operacional',
        icone: 'pendencia',
        titulo: `${kpis.tarefasPendentes} tarefas pendentes`,
        descricao: 'Alto volume de tarefas pendentes pode indicar gargalo operacional.',
        acoes: [
          { label: 'Ver Tarefas', url: createPageUrl('MinhasTarefas') }
        ]
      });
    }

    // Se não há ações críticas, mostrar oportunidades
    if (acoes.length === 0) {
      if (kpis.taxaInadimplencia < 5) {
        acoes.push({
          prioridade: 'Baixa',
          categoria: 'Oportunidade',
          icone: 'oportunidade',
          titulo: 'Carteira com performance saudável',
          descricao: 'Taxa de inadimplência baixa e poucos cedentes críticos. Momento ideal para expansão controlada.',
          acoes: [
            { label: 'Cadastrar Cedente', url: createPageUrl('CadastrarCedente') }
          ]
        });
      }
    }

    return acoes.sort((a, b) => {
      const ordem = { 'Urgente': 0, 'Alta': 1, 'Média': 2, 'Baixa': 3 };
      return ordem[a.prioridade] - ordem[b.prioridade];
    });
  }, [kpis, metricasCedentes]);

  return (
    <div className="space-y-6">
      <AcoesRecomendadas acoes={acoesRecomendadas} />
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <Building2 className="w-8 h-8 opacity-80" />
              <div className="text-right">
                <p className="text-blue-100 text-xs font-medium">Cedentes</p>
                <p className="text-3xl font-bold">{kpis.totalCedentes}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-blue-100">Críticos</span>
              <span className="font-bold">{kpis.cedentesCriticos} ({kpis.percCedentesCriticos.toFixed(0)}%)</span>
            </div>
            {kpis.limitesBloqueados > 0 && (
              <div className="flex items-center gap-1 mt-2 text-xs bg-white/20 rounded px-2 py-1">
                <Lock className="w-3 h-3" />
                <span>{kpis.limitesBloqueados} bloqueados</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-600 to-green-700 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <Users className="w-8 h-8 opacity-80" />
              <div className="text-right">
                <p className="text-emerald-100 text-xs font-medium">Sacados</p>
                <p className="text-3xl font-bold">{kpis.totalSacados}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-emerald-100">Críticos</span>
              <span className="font-bold">{kpis.sacadosCriticos} ({kpis.percSacadosCriticos.toFixed(0)}%)</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <DollarSign className="w-8 h-8 opacity-80" />
              <div className="text-right">
                <p className="text-orange-100 text-xs font-medium">Em Aberto</p>
                <p className="text-2xl font-bold">{formatarValor(kpis.valorEmAberto)}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-orange-100">Inadimplência</span>
              <span className="font-bold">{kpis.taxaInadimplencia.toFixed(1)}%</span>
            </div>
            <div className="flex items-center justify-between text-xs mt-1">
              <span className="text-orange-100">Exposição crítica</span>
              <span className="font-bold">{formatarValor(kpis.exposicaoCritica)}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <AlertTriangle className="w-8 h-8 opacity-80" />
              <div className="text-right">
                <p className="text-red-100 text-xs font-medium">Alertas Ativos</p>
                <p className="text-3xl font-bold">{kpis.alertasAtivos}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-red-100">Int. Críticas</span>
              <span className="font-bold">{kpis.interacoesCriticas}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <MessageSquare className="w-5 h-5 text-purple-600" />
              <h3 className="font-semibold text-slate-900">Comunicação Interna</h3>
            </div>
            <div className="space-y-3 mt-4">
              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                <span className="text-sm text-slate-700">Notas Recentes (30d)</span>
                <span className="font-bold text-purple-600 text-lg">{kpis.notasRecentes}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                <span className="text-sm text-slate-700">Tarefas Pendentes</span>
                <span className="font-bold text-blue-600 text-lg">{kpis.tarefasPendentes}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-lg">Distribuição Health - Cedentes</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={distribuicaoHealth}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {distribuicaoHealth.map((entry, index) => (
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
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            Top 10 Cedentes em Risco
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={topCedentesRisco} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" stroke="#64748b" />
              <YAxis type="category" dataKey="nome" width={150} stroke="#64748b" style={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="atrito" fill="#ef4444" name="Índice Atrito" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}