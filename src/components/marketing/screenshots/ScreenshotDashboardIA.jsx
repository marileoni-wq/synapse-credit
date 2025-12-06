import React from "react";
import { Brain, TrendingUp, Activity, AlertCircle, Target, Zap } from "lucide-react";

export default function ScreenshotDashboardIA() {
  return (
    <div className="bg-gradient-to-br from-slate-50 to-indigo-50 p-8" style={{ width: '1400px', height: '900px' }}>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Brain className="w-8 h-8 text-indigo-600" />
          <h1 className="text-3xl font-bold text-slate-900">Dashboard Analítico - Insights de IA</h1>
        </div>
        <p className="text-slate-600">Análise preditiva e inteligência artificial para tomada de decisão</p>
      </div>

      {/* Grid Principal */}
      <div className="grid grid-cols-3 gap-6">
        {/* Coluna 1: Insights e Tendências */}
        <div className="space-y-6">
          {/* Insights de IA */}
          <div className="bg-white rounded-xl p-6 shadow-lg border border-indigo-200">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-slate-900">Insights Preditivos</h3>
            </div>
            <div className="space-y-3">
              <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg p-3 border-l-4 border-blue-500">
                <p className="text-xs text-slate-600 mb-1">OPORTUNIDADE</p>
                <p className="text-sm font-semibold text-slate-900 leading-tight">
                  3 cedentes com limite subutilizado podem gerar R$ 4,2M em novas operações
                </p>
              </div>
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-lg p-3 border-l-4 border-emerald-500">
                <p className="text-xs text-slate-600 mb-1">TENDÊNCIA POSITIVA</p>
                <p className="text-sm font-semibold text-slate-900 leading-tight">
                  Taxa de conversão aumentou 12% nos últimos 30 dias
                </p>
              </div>
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg p-3 border-l-4 border-amber-500">
                <p className="text-xs text-slate-600 mb-1">ATENÇÃO</p>
                <p className="text-sm font-semibold text-slate-900 leading-tight">
                  2 cedentes mostraram aumento de 40% em interações negativas
                </p>
              </div>
            </div>
          </div>

          {/* Tendências */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-900">Tendências de Crédito</h3>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-700">Qualidade da Carteira</span>
                  <span className="text-lg font-bold text-emerald-600">↑ 8,5%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-green-600 transition-all" style={{ width: '85%' }}></div>
                </div>
                <p className="text-xs text-slate-500 mt-1">Melhoria consistente nos últimos 3 meses</p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-700">Pontualidade</span>
                  <span className="text-lg font-bold text-blue-600">↑ 4,2%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-600 transition-all" style={{ width: '92%' }}></div>
                </div>
                <p className="text-xs text-slate-500 mt-1">92% dos títulos pagos em dia</p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-700">Taxa de Conflito</span>
                  <span className="text-lg font-bold text-amber-600">↓ 3,1%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-amber-500 to-orange-600 transition-all" style={{ width: '12%' }}></div>
                </div>
                <p className="text-xs text-slate-500 mt-1">Redução de conflitos operacionais</p>
              </div>
            </div>
          </div>
        </div>

        {/* Coluna 2: Saúde e Performance */}
        <div className="space-y-6">
          {/* Health Score Geral */}
          <div className="bg-gradient-to-br from-white to-blue-50 rounded-xl p-6 shadow-lg border border-blue-200">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900">Health Score da Carteira</h3>
            </div>
            
            {/* Score Visual */}
            <div className="relative mb-6">
              <div className="w-40 h-40 mx-auto relative">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="80" cy="80" r="70" stroke="#e2e8f0" strokeWidth="12" fill="none" />
                  <circle 
                    cx="80" 
                    cy="80" 
                    r="70" 
                    stroke="url(#gradient)" 
                    strokeWidth="12" 
                    fill="none"
                    strokeDasharray="440"
                    strokeDashoffset="66"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="100%" stopColor="#3b82f6" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-4xl font-bold text-slate-900">85</span>
                  <span className="text-xs text-slate-500">de 100</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-emerald-50 rounded-lg p-3">
                <p className="text-2xl font-bold text-emerald-600">72%</p>
                <p className="text-xs text-slate-600">Saudáveis</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-3">
                <p className="text-2xl font-bold text-amber-600">21%</p>
                <p className="text-xs text-slate-600">Atenção</p>
              </div>
              <div className="bg-red-50 rounded-lg p-3">
                <p className="text-2xl font-bold text-red-600">7%</p>
                <p className="text-xs text-slate-600">Críticos</p>
              </div>
            </div>
          </div>

          {/* Performance do Mês */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <Target className="w-5 h-5 text-purple-600" />
              <h3 className="font-bold text-slate-900">Performance do Mês</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-700">Volume Operado</span>
                <span className="text-lg font-bold text-slate-900">R$ 12,8M</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-700">Operações Realizadas</span>
                <span className="text-lg font-bold text-slate-900">147</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-700">Ticket Médio</span>
                <span className="text-lg font-bold text-slate-900">R$ 87.075</span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t">
                <span className="text-sm text-slate-700">Taxa de Sucesso</span>
                <span className="text-lg font-bold text-emerald-600">94,2%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Coluna 3: Alertas e Ações */}
        <div className="space-y-6">
          {/* Alertas Inteligentes */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <h3 className="font-bold text-slate-900">Alertas Prioritários</h3>
            </div>
            <div className="space-y-3">
              <div className="bg-red-50 rounded-lg p-3 border-l-4 border-red-500">
                <div className="flex items-start justify-between mb-1">
                  <span className="text-xs font-semibold text-red-700">CRÍTICO</span>
                  <span className="text-xs text-slate-500">Agora</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mb-1">
                  Indústria Beta - Atraso de 15 dias
                </p>
                <p className="text-xs text-slate-600">
                  R$ 425.000 • Bloquear novas operações
                </p>
              </div>
              <div className="bg-amber-50 rounded-lg p-3 border-l-4 border-amber-500">
                <div className="flex items-start justify-between mb-1">
                  <span className="text-xs font-semibold text-amber-700">ATENÇÃO</span>
                  <span className="text-xs text-slate-500">2h atrás</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mb-1">
                  Comercial Omega - Health em queda
                </p>
                <p className="text-xs text-slate-600">
                  Score reduziu de 78 para 65 • Avaliar
                </p>
              </div>
              <div className="bg-blue-50 rounded-lg p-3 border-l-4 border-blue-500">
                <div className="flex items-start justify-between mb-1">
                  <span className="text-xs font-semibold text-blue-700">OPORTUNIDADE</span>
                  <span className="text-xs text-slate-500">5h atrás</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mb-1">
                  Distribuidora Alpha - Expansão
                </p>
                <p className="text-xs text-slate-600">
                  Janela de R$ 2,1M • Abordar cliente
                </p>
              </div>
            </div>
          </div>

          {/* Ações Recomendadas */}
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6 shadow-lg border border-indigo-200">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-slate-900">Ações Recomendadas</h3>
            </div>
            <div className="space-y-3">
              <button className="w-full bg-white rounded-lg p-3 text-left hover:shadow-md transition-shadow border border-indigo-100">
                <p className="text-sm font-semibold text-slate-900 mb-1">
                  Revisar 3 cedentes críticos
                </p>
                <p className="text-xs text-slate-600">Necessário análise de crédito urgente</p>
              </button>
              <button className="w-full bg-white rounded-lg p-3 text-left hover:shadow-md transition-shadow border border-indigo-100">
                <p className="text-sm font-semibold text-slate-900 mb-1">
                  Abordar 5 oportunidades comerciais
                </p>
                <p className="text-xs text-slate-600">Potencial de R$ 4,2M em 30 dias</p>
              </button>
              <button className="w-full bg-white rounded-lg p-3 text-left hover:shadow-md transition-shadow border border-indigo-100">
                <p className="text-sm font-semibold text-slate-900 mb-1">
                  Agendar reuniões estratégicas
                </p>
                <p className="text-xs text-slate-600">8 cedentes aguardam contato</p>
              </button>
            </div>
          </div>

          {/* Análise Preditiva */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <h4 className="font-bold text-slate-900 mb-3 text-sm">Previsão para Próximos 30 Dias</h4>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Volume Estimado</span>
                <span className="text-sm font-bold text-indigo-600">R$ 14,2M</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Taxa de Inadimplência</span>
                <span className="text-sm font-bold text-emerald-600">2,1%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-600">Risco Estimado</span>
                <span className="text-sm font-bold text-amber-600">Baixo</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}