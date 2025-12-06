import React from "react";
import { Target, TrendingUp, Calendar, DollarSign } from "lucide-react";

export default function ScreenshotWarRoom() {
  const oportunidades = [
    {
      cedente: "Distribuidora Alpha Comércio LTDA",
      periodo: "Março/2025",
      valor: "R$ 2.150.000",
      tipo: "Antecipação",
      prioridade: "Alta",
      justificativa: "Janela de vencimentos concentrada com cedente saudável",
      titulos: 18,
      dias: "15-30 dias",
      cor: "blue"
    },
    {
      cedente: "Indústria Beta Manufatura S/A",
      periodo: "Abril/2025",
      valor: "R$ 1.850.000",
      tipo: "Desconto",
      prioridade: "Alta",
      justificativa: "Cliente com histórico 100% pontual e limite subutilizado",
      titulos: 22,
      dias: "45-60 dias",
      cor: "blue"
    },
    {
      cedente: "Atacado Zeta Alimentos LTDA",
      periodo: "Março/2025",
      valor: "R$ 980.500",
      tipo: "Cessão",
      prioridade: "Média",
      justificativa: "Oportunidade de expandir relacionamento comercial",
      titulos: 12,
      dias: "20-35 dias",
      cor: "cyan"
    },
    {
      cedente: "Serviços Delta Logística LTDA",
      periodo: "Abril/2025",
      valor: "R$ 1.420.800",
      tipo: "Programa Recorrente",
      prioridade: "Média",
      justificativa: "Padrão de operações mensais consistente",
      titulos: 16,
      dias: "50-65 dias",
      cor: "cyan"
    },
    {
      cedente: "Comércio Theta Equipamentos",
      periodo: "Maio/2025",
      valor: "R$ 750.300",
      tipo: "Antecipação",
      prioridade: "Baixa",
      justificativa: "Cliente novo com potencial de crescimento",
      titulos: 8,
      dias: "75-90 dias",
      cor: "slate"
    }
  ];

  return (
    <div className="bg-gradient-to-br from-slate-50 to-blue-50 p-8" style={{ width: '1400px', height: '900px' }}>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Target className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-slate-900">War Room - Oportunidades Comerciais</h1>
        </div>
        <p className="text-slate-600">Inteligência comercial para maximizar operações</p>
      </div>

      {/* Command Bar */}
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl p-6 shadow-2xl mb-6">
        <div className="grid grid-cols-4 gap-6 text-white">
          <div>
            <p className="text-blue-100 text-sm mb-1">Oportunidades Mapeadas</p>
            <p className="text-4xl font-bold">18</p>
          </div>
          <div>
            <p className="text-blue-100 text-sm mb-1">Potencial Total</p>
            <p className="text-4xl font-bold">R$ 28,5M</p>
          </div>
          <div>
            <p className="text-blue-100 text-sm mb-1">Próximos 90 dias</p>
            <p className="text-4xl font-bold">R$ 12,8M</p>
          </div>
          <div>
            <p className="text-blue-100 text-sm mb-1">Taxa de Conversão</p>
            <p className="text-4xl font-bold">67%</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg p-4 shadow mb-4 flex items-center gap-3">
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold">
          Todas
        </button>
        <button className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200">
          Alta Prioridade
        </button>
        <button className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200">
          Próximos 30 dias
        </button>
        <button className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200">
          Acima de R$ 1M
        </button>
      </div>

      {/* Oportunidades Grid */}
      <div className="grid grid-cols-2 gap-4">
        {oportunidades.map((op, idx) => (
          <div key={idx} className="bg-white rounded-xl shadow-lg p-5 border border-slate-200 hover:shadow-xl transition-shadow">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="font-bold text-slate-900 mb-1">{op.cedente}</h3>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                    op.prioridade === 'Alta' ? 'bg-blue-100 text-blue-700' :
                    op.prioridade === 'Média' ? 'bg-cyan-100 text-cyan-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {op.prioridade}
                  </span>
                  <span className="text-xs px-2 py-1 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
                    {op.tipo}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className={`text-2xl font-bold ${
                  op.cor === 'blue' ? 'text-blue-600' :
                  op.cor === 'cyan' ? 'text-cyan-600' :
                  'text-slate-600'
                }`}>{op.valor}</p>
                <p className="text-xs text-slate-500">{op.titulos} títulos</p>
              </div>
            </div>

            {/* Info */}
            <div className="space-y-2 mb-4">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span className="text-slate-600">Período: <strong>{op.periodo}</strong></span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <TrendingUp className="w-4 h-4 text-slate-400" />
                <span className="text-slate-600">Timing: <strong>{op.dias}</strong></span>
              </div>
            </div>

            {/* Justificativa */}
            <div className="bg-slate-50 rounded-lg p-3 mb-4">
              <p className="text-sm text-slate-700">
                <strong className="text-slate-900">Justificativa:</strong> {op.justificativa}
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-2 rounded-lg text-sm font-semibold hover:shadow-lg transition-shadow">
                Abordar Cliente
              </button>
              <button className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-semibold hover:bg-slate-50">
                Detalhes
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}