import React from "react";
import { AlertTriangle, Bell, TrendingUp, Clock } from "lucide-react";

export default function ScreenshotAlertas() {
  const alertas = [
    {
      tipo: "Crítico Crédito",
      cedente: "Transportes Epsilon Rodoviário",
      descricao: "Limite de crédito atingido: 96% do limite total utilizado (R$ 1.920.400 de R$ 2.000.000)",
      prioridade: "Alta",
      data: "Há 2 horas",
      acao: "Revisar limite ou bloquear novas operações",
      cor: "red"
    },
    {
      tipo: "Atenção Operacional",
      cedente: "Comércio Gamma Distribuição",
      descricao: "95% do limite utilizado - Considerar aumento de limite ou ajuste de carteira",
      prioridade: "Alta",
      data: "Há 5 horas",
      acao: "Contatar cedente para renegociação",
      cor: "red"
    },
    {
      tipo: "Risco de Churn",
      cedente: "Indústria Eta Metalúrgica S/A",
      descricao: "3 interações negativas nos últimos 30 dias - Cliente demonstrou insatisfação",
      prioridade: "Média",
      data: "Há 1 dia",
      acao: "Agendar reunião de alinhamento",
      cor: "amber"
    },
    {
      tipo: "Oportunidade de Expansão",
      cedente: "Distribuidora Alpha Comércio LTDA",
      descricao: "Cliente saudável com limite subutilizado (R$ 4.2M usado de R$ 5M disponível)",
      prioridade: "Média",
      data: "Há 1 dia",
      acao: "Propor aumento de operações",
      cor: "emerald"
    },
    {
      tipo: "Atenção Operacional",
      cedente: "Atacado Zeta Alimentos LTDA",
      descricao: "2 títulos vencendo em 7 dias - Total de R$ 450.800",
      prioridade: "Média",
      data: "Há 2 dias",
      acao: "Monitorar vencimentos",
      cor: "amber"
    },
    {
      tipo: "Oportunidade de Expansão",
      cedente: "Indústria Beta Manufatura S/A",
      descricao: "Histórico excelente - 100% pagamentos em dia nos últimos 12 meses",
      prioridade: "Baixa",
      data: "Há 3 dias",
      acao: "Oferecer condições especiais",
      cor: "emerald"
    }
  ];

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-8" style={{ width: '1400px', height: '900px' }}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Alertas Inteligentes</h1>
        <p className="text-slate-600">Sistema preditivo de monitoramento e oportunidades</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg p-4 shadow border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Total Alertas</span>
            <Bell className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">24</p>
        </div>
        <div className="bg-red-50 rounded-lg p-4 shadow border border-red-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-red-700">Alta Prioridade</span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-2xl font-bold text-red-700">8</p>
        </div>
        <div className="bg-amber-50 rounded-lg p-4 shadow border border-amber-200">
          <span className="text-sm text-amber-700">Média Prioridade</span>
          <p className="text-2xl font-bold text-amber-700">12</p>
        </div>
        <div className="bg-emerald-50 rounded-lg p-4 shadow border border-emerald-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-emerald-700">Oportunidades</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700">4</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg p-4 shadow mb-4 flex items-center gap-3">
        <button className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold">
          Todos
        </button>
        <button className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200">
          Alta Prioridade
        </button>
        <button className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200">
          Crítico Crédito
        </button>
        <button className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200">
          Oportunidades
        </button>
      </div>

      {/* Alertas List */}
      <div className="space-y-3">
        {alertas.map((alerta, idx) => (
          <div key={idx} className={`bg-white rounded-xl shadow-lg border-l-4 ${
            alerta.cor === 'red' ? 'border-red-500' :
            alerta.cor === 'amber' ? 'border-amber-500' :
            'border-emerald-500'
          } p-5 hover:shadow-xl transition-shadow`}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-start gap-3 flex-1">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  alerta.cor === 'red' ? 'bg-red-100' :
                  alerta.cor === 'amber' ? 'bg-amber-100' :
                  'bg-emerald-100'
                }`}>
                  {alerta.cor === 'red' ? <AlertTriangle className="w-5 h-5 text-red-600" /> :
                   alerta.cor === 'amber' ? <Bell className="w-5 h-5 text-amber-600" /> :
                   <TrendingUp className="w-5 h-5 text-emerald-600" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      alerta.cor === 'red' ? 'bg-red-100 text-red-700' :
                      alerta.cor === 'amber' ? 'bg-amber-100 text-amber-700' :
                      'bg-emerald-100 text-emerald-700'
                    }`}>
                      {alerta.tipo}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{alerta.cedente}</span>
                  </div>
                  <p className="text-slate-700 mb-2">{alerta.descricao}</p>
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1 text-slate-500">
                      <Clock className="w-4 h-4" />
                      {alerta.data}
                    </div>
                    <span className={`font-medium ${
                      alerta.prioridade === 'Alta' ? 'text-red-600' :
                      alerta.prioridade === 'Média' ? 'text-amber-600' :
                      'text-slate-600'
                    }`}>
                      Prioridade {alerta.prioridade}
                    </span>
                  </div>
                </div>
              </div>
              <button className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                alerta.cor === 'red' ? 'bg-red-600 text-white hover:bg-red-700' :
                alerta.cor === 'amber' ? 'bg-amber-600 text-white hover:bg-amber-700' :
                'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}>
                {alerta.acao}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}