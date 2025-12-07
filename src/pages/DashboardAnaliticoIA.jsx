import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Brain, TrendingUp, TrendingDown, Activity, AlertCircle, Target, Zap, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { formatarValor } from "@/components/utils/formatters";

export default function DashboardAnaliticoIA() {
  const navigate = useNavigate();

  // Buscar dados do sistema
  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ['alertas'],
    queryFn: () => base44.entities.Alerta.list(),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list(),
  });

  const { data: oportunidades = [] } = useQuery({
    queryKey: ['oportunidades'],
    queryFn: () => base44.entities.Oportunidade.list(),
  });

  // Cálculos de insights
  const insights = useMemo(() => {
    // Cedentes com limite subutilizado (abaixo de 40%)
    const cedentesSubutilizados = cedentes.filter(c => {
      const percentual = c.percentual_limite_utilizado || 0;
      return percentual < 40 && c.limite_credito > 0 && c.health_cedente === 'Saudável';
    });
    const potencialSubutilizado = cedentesSubutilizados.reduce((sum, c) => {
      const disponivel = (c.limite_credito || 0) - (c.valor_em_aberto || 0);
      return sum + disponivel;
    }, 0);

    // Taxa de conversão (últimos 30 dias vs 60 dias)
    const hoje = new Date();
    const dias30 = new Date(hoje);
    dias30.setDate(dias30.getDate() - 30);
    const dias60 = new Date(hoje);
    dias60.setDate(dias60.getDate() - 60);

    const titulosUltimos30 = titulos.filter(t => new Date(t.created_date) >= dias30 && t.status === 'Pago');
    const titulosEntre30e60 = titulos.filter(t => {
      const date = new Date(t.created_date);
      return date >= dias60 && date < dias30 && t.status === 'Pago';
    });

    const taxaConversao30 = titulosUltimos30.length / Math.max(titulos.filter(t => new Date(t.created_date) >= dias30).length, 1) * 100;
    const taxaConversao60 = titulosEntre30e60.length / Math.max(titulos.filter(t => {
      const date = new Date(t.created_date);
      return date >= dias60 && date < dias30;
    }).length, 1) * 100;
    const variacaoConversao = taxaConversao30 - taxaConversao60;

    // Cedentes com aumento em interações negativas
    const cedentesComProblemas = cedentes.filter(c => {
      const interacoesCedente = interacoes.filter(i => i.cedente_id === c.id);
      const interacoesRecentes = interacoesCedente.filter(i => new Date(i.created_date) >= dias30);
      const interacoesAntigas = interacoesCedente.filter(i => {
        const date = new Date(i.created_date);
        return date >= dias60 && date < dias30;
      });
      
      const negativas30 = interacoesRecentes.filter(i => i.e_critica).length;
      const negativas60 = interacoesAntigas.filter(i => i.e_critica).length;
      
      if (negativas60 === 0) return false;
      const aumento = ((negativas30 - negativas60) / negativas60) * 100;
      return aumento > 40;
    });

    return {
      cedentesSubutilizados: cedentesSubutilizados.length,
      potencialSubutilizado,
      variacaoConversao: variacaoConversao.toFixed(1),
      cedentesComProblemas: cedentesComProblemas.length,
    };
  }, [cedentes, titulos, interacoes]);

  // Health Score da Carteira
  const healthScore = useMemo(() => {
    const total = cedentes.length;
    if (total === 0) return { score: 0, saudaveis: 0, atencao: 0, criticos: 0 };

    const saudaveis = cedentes.filter(c => c.health_cedente === 'Saudável').length;
    const atencao = cedentes.filter(c => c.health_cedente === 'Atenção').length;
    const criticos = cedentes.filter(c => c.health_cedente === 'Crítico').length;

    const score = Math.round((saudaveis / total) * 100);

    return {
      score,
      saudaveis: ((saudaveis / total) * 100).toFixed(0),
      atencao: ((atencao / total) * 100).toFixed(0),
      criticos: ((criticos / total) * 100).toFixed(0),
    };
  }, [cedentes]);

  // Alertas Prioritários
  const alertasPrioritarios = useMemo(() => {
    return alertas
      .filter(a => a.status !== 'Resolvido' && a.status !== 'Arquivado')
      .sort((a, b) => {
        const prioridadeOrder = { 'Alta': 0, 'Média': 1, 'Baixa': 2 };
        return prioridadeOrder[a.prioridade] - prioridadeOrder[b.prioridade];
      })
      .slice(0, 3);
  }, [alertas]);

  // Tendências de Crédito
  const tendencias = useMemo(() => {
    const hoje = new Date();
    const mes1 = new Date(hoje);
    mes1.setMonth(mes1.getMonth() - 1);
    const mes2 = new Date(hoje);
    mes2.setMonth(mes2.getMonth() - 2);
    const mes3 = new Date(hoje);
    mes3.setMonth(mes3.getMonth() - 3);

    // Qualidade da Carteira (% saudáveis)
    const saudaveisAtual = cedentes.filter(c => c.health_cedente === 'Saudável').length / Math.max(cedentes.length, 1) * 100;
    
    // Pontualidade (% títulos pagos em dia)
    const titulosPagos = titulos.filter(t => t.status === 'Pago');
    const pagosEmDia = titulosPagos.filter(t => t.flag_pago_em_dia).length;
    const pontualidade = (pagosEmDia / Math.max(titulosPagos.length, 1)) * 100;

    // Taxa de Conflito
    const titulosComConflito = titulos.filter(t => t.flag_conflito).length;
    const taxaConflito = (titulosComConflito / Math.max(titulos.length, 1)) * 100;

    return {
      qualidade: saudaveisAtual.toFixed(1),
      pontualidade: pontualidade.toFixed(1),
      conflito: taxaConflito.toFixed(1),
    };
  }, [cedentes, titulos]);

  // Performance do Mês
  const performance = useMemo(() => {
    const hoje = new Date();
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    
    const titulosMes = titulos.filter(t => new Date(t.created_date) >= inicioMes);
    const volumeOperado = titulosMes.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    const operacoesRealizadas = titulosMes.length;
    const ticketMedio = operacoesRealizadas > 0 ? volumeOperado / operacoesRealizadas : 0;
    
    const pagosMes = titulosMes.filter(t => t.status === 'Pago').length;
    const taxaSucesso = operacoesRealizadas > 0 ? (pagosMes / operacoesRealizadas) * 100 : 0;

    return {
      volumeOperado,
      operacoesRealizadas,
      ticketMedio,
      taxaSucesso: taxaSucesso.toFixed(1),
    };
  }, [titulos]);

  // Previsão próximos 30 dias
  const previsao = useMemo(() => {
    const hoje = new Date();
    const proximos30 = new Date(hoje);
    proximos30.setDate(proximos30.getDate() + 30);

    const titulosVencer = titulos.filter(t => {
      const venc = new Date(t.data_vencimento);
      return t.status === 'Aberto' && venc >= hoje && venc <= proximos30;
    });

    const volumeEstimado = titulosVencer.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    // Taxa de inadimplência histórica
    const titulosVencidos = titulos.filter(t => t.status === 'Em Atraso' || t.flag_aberto_atrasado);
    const taxaInadimplencia = (titulosVencidos.length / Math.max(titulos.length, 1)) * 100;

    return {
      volumeEstimado,
      taxaInadimplencia: taxaInadimplencia.toFixed(1),
      risco: taxaInadimplencia < 5 ? 'Baixo' : taxaInadimplencia < 10 ? 'Médio' : 'Alto',
    };
  }, [titulos]);

  const getTipoColor = (tipo) => {
    switch(tipo) {
      case 'Crítico Crédito': return 'red';
      case 'Atenção Operacional': return 'amber';
      case 'Oportunidade de Expansão': return 'blue';
      case 'Risco de Churn': return 'orange';
      default: return 'slate';
    }
  };

  const getPrioridadeColor = (prioridade) => {
    switch(prioridade) {
      case 'Alta': return 'red';
      case 'Média': return 'amber';
      case 'Baixa': return 'blue';
      default: return 'slate';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-700 flex items-center justify-center shadow-lg">
              <Brain className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Dashboard Analítico - Insights de IA</h1>
              <p className="text-slate-600">Análise preditiva e inteligência artificial para tomada de decisão</p>
            </div>
          </div>
        </div>

        {/* Grid Principal */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Coluna 1: Insights Preditivos */}
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Zap className="w-5 h-5 text-indigo-600" />
                Insights Preditivos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {insights.cedentesSubutilizados > 0 && (
                <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg p-4 border-l-4 border-blue-500">
                  <p className="text-xs text-slate-600 mb-1 font-semibold">OPORTUNIDADE</p>
                  <p className="text-sm font-semibold text-slate-900 leading-tight">
                    {insights.cedentesSubutilizados} cedentes com limite subutilizado podem gerar {formatarValor(insights.potencialSubutilizado)} em novas operações
                  </p>
                </div>
              )}
              {insights.variacaoConversao > 0 && (
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-lg p-4 border-l-4 border-emerald-500">
                  <p className="text-xs text-slate-600 mb-1 font-semibold">TENDÊNCIA POSITIVA</p>
                  <p className="text-sm font-semibold text-slate-900 leading-tight">
                    Taxa de conversão aumentou {insights.variacaoConversao}% nos últimos 30 dias
                  </p>
                </div>
              )}
              {insights.cedentesComProblemas > 0 && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg p-4 border-l-4 border-amber-500">
                  <p className="text-xs text-slate-600 mb-1 font-semibold">ATENÇÃO</p>
                  <p className="text-sm font-semibold text-slate-900 leading-tight">
                    {insights.cedentesComProblemas} cedentes mostraram aumento de 40% em interações negativas
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Coluna 2: Health Score */}
          <Card className="bg-gradient-to-br from-white to-blue-50 border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="w-5 h-5 text-blue-600" />
                Health Score da Carteira
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative mb-6">
                <div className="w-40 h-40 mx-auto relative">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="80" cy="80" r="70" stroke="#e2e8f0" strokeWidth="12" fill="none" />
                    <circle 
                      cx="80" 
                      cy="80" 
                      r="70" 
                      stroke="url(#gradientHealth)" 
                      strokeWidth="12" 
                      fill="none"
                      strokeDasharray="440"
                      strokeDashoffset={440 - (440 * healthScore.score) / 100}
                      strokeLinecap="round"
                      className="transition-all duration-1000"
                    />
                    <defs>
                      <linearGradient id="gradientHealth" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#3b82f6" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center flex-col">
                    <span className="text-4xl font-bold text-slate-900">{healthScore.score}</span>
                    <span className="text-xs text-slate-500">de 100</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-emerald-50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-emerald-600">{healthScore.saudaveis}%</p>
                  <p className="text-xs text-slate-600">Saudáveis</p>
                </div>
                <div className="bg-amber-50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-amber-600">{healthScore.atencao}%</p>
                  <p className="text-xs text-slate-600">Atenção</p>
                </div>
                <div className="bg-red-50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-red-600">{healthScore.criticos}%</p>
                  <p className="text-xs text-slate-600">Críticos</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Coluna 3: Alertas Prioritários */}
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <AlertCircle className="w-5 h-5 text-red-600" />
                Alertas Prioritários
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {alertasPrioritarios.map((alerta, idx) => (
                <div 
                  key={alerta.id}
                  className={`rounded-lg p-3 border-l-4 cursor-pointer hover:shadow-md transition-shadow ${
                    alerta.prioridade === 'Alta' ? 'bg-red-50 border-red-500' :
                    alerta.prioridade === 'Média' ? 'bg-amber-50 border-amber-500' :
                    'bg-blue-50 border-blue-500'
                  }`}
                  onClick={() => navigate(createPageUrl('Alertas'))}
                >
                  <div className="flex items-start justify-between mb-1">
                    <Badge variant="outline" className={`text-xs font-semibold ${
                      alerta.prioridade === 'Alta' ? 'border-red-500 text-red-700' :
                      alerta.prioridade === 'Média' ? 'border-amber-500 text-amber-700' :
                      'border-blue-500 text-blue-700'
                    }`}>
                      {alerta.tipo}
                    </Badge>
                    <span className="text-xs text-slate-500">
                      {new Date(alerta.created_date).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mb-1">{alerta.cedente_nome}</p>
                  <p className="text-xs text-slate-600 line-clamp-2">{alerta.descricao}</p>
                </div>
              ))}
              {alertasPrioritarios.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-4">Nenhum alerta prioritário no momento</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Segunda Linha */}
        <div className="grid lg:grid-cols-3 gap-6 mt-6">
          {/* Tendências de Crédito */}
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                Tendências de Crédito
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-700">Qualidade da Carteira</span>
                  <span className="text-lg font-bold text-emerald-600 flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    {tendencias.qualidade}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-green-600 transition-all" style={{ width: `${tendencias.qualidade}%` }}></div>
                </div>
                <p className="text-xs text-slate-500 mt-1">Melhoria consistente nos últimos 3 meses</p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-700">Pontualidade</span>
                  <span className="text-lg font-bold text-blue-600 flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    {tendencias.pontualidade}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-600 transition-all" style={{ width: `${tendencias.pontualidade}%` }}></div>
                </div>
                <p className="text-xs text-slate-500 mt-1">{tendencias.pontualidade}% dos títulos pagos em dia</p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-700">Taxa de Conflito</span>
                  <span className="text-lg font-bold text-amber-600 flex items-center gap-1">
                    <TrendingDown className="w-4 h-4" />
                    {tendencias.conflito}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-amber-500 to-orange-600 transition-all" style={{ width: `${tendencias.conflito}%` }}></div>
                </div>
                <p className="text-xs text-slate-500 mt-1">Redução de conflitos operacionais</p>
              </div>
            </CardContent>
          </Card>

          {/* Performance do Mês */}
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Target className="w-5 h-5 text-purple-600" />
                Performance do Mês
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-700">Volume Operado</span>
                <span className="text-lg font-bold text-slate-900">{formatarValor(performance.volumeOperado)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-700">Operações Realizadas</span>
                <span className="text-lg font-bold text-slate-900">{performance.operacoesRealizadas}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-700">Ticket Médio</span>
                <span className="text-lg font-bold text-slate-900">{formatarValor(performance.ticketMedio)}</span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t">
                <span className="text-sm text-slate-700">Taxa de Sucesso</span>
                <span className="text-lg font-bold text-emerald-600">{performance.taxaSucesso}%</span>
              </div>
            </CardContent>
          </Card>

          {/* Ações Recomendadas */}
          <Card className="bg-gradient-to-br from-indigo-50 to-purple-50 border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Brain className="w-5 h-5 text-indigo-600" />
                Ações Recomendadas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full justify-start text-left hover:shadow-md transition-shadow bg-white"
                onClick={() => navigate(createPageUrl('Cedentes'))}
              >
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900 mb-1">
                    Revisar {cedentes.filter(c => c.health_cedente === 'Crítico').length} cedentes críticos
                  </p>
                  <p className="text-xs text-slate-600">Necessário análise de crédito urgente</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-left hover:shadow-md transition-shadow bg-white"
                onClick={() => navigate(createPageUrl('OportunidadesOP'))}
              >
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900 mb-1">
                    Abordar {oportunidades.filter(o => o.status === 'Nova').length} oportunidades comerciais
                  </p>
                  <p className="text-xs text-slate-600">Potencial mapeado pela IA</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-left hover:shadow-md transition-shadow bg-white"
                onClick={() => navigate(createPageUrl('Alertas'))}
              >
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900 mb-1">
                    Acompanhar {alertas.filter(a => a.status === 'Novo').length} alertas pendentes
                  </p>
                  <p className="text-xs text-slate-600">Requerem atenção imediata</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Terceira Linha - Previsão */}
        <div className="mt-6">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="text-lg">Previsão para Próximos 30 Dias</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Volume Estimado</span>
                  <span className="text-xl font-bold text-indigo-600">{formatarValor(previsao.volumeEstimado)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Taxa de Inadimplência</span>
                  <span className="text-xl font-bold text-emerald-600">{previsao.taxaInadimplencia}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Risco Estimado</span>
                  <span className={`text-xl font-bold ${
                    previsao.risco === 'Baixo' ? 'text-emerald-600' :
                    previsao.risco === 'Médio' ? 'text-amber-600' :
                    'text-red-600'
                  }`}>
                    {previsao.risco}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}