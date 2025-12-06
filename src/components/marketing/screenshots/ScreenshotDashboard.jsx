import React from "react";
import { TrendingUp, TrendingDown, AlertTriangle, Users, FileText, DollarSign } from "lucide-react";

export default function ScreenshotDashboard() {
  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-8" style={{ width: '1400px', height: '900px' }}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Dashboard Principal</h1>
        <p className="text-slate-600">Visão geral das operações de crédito</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 shadow-lg border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-600">Total Cedentes</span>
            <Users className="w-5 h-5 text-blue-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900">127</p>
          <div className="flex items-center gap-1 mt-2">
            <TrendingUp className="w-4 h-4 text-green-600" />
            <span className="text-sm text-green-600">+12% vs mês anterior</span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-lg border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-600">Carteira Ativa</span>
            <DollarSign className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900">R$ 52,8M</p>
          <div className="flex items-center gap-1 mt-2">
            <TrendingUp className="w-4 h-4 text-green-600" />
            <span className="text-sm text-green-600">+8,5% este mês</span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-lg border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-600">Títulos Ativos</span>
            <FileText className="w-5 h-5 text-purple-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900">1.847</p>
          <div className="flex items-center gap-1 mt-2">
            <span className="text-sm text-slate-600">98,4% saudável</span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-lg border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-600">Alertas Críticos</span>
            <AlertTriangle className="w-5 h-5 text-red-500" />
          </div>
          <p className="text-3xl font-bold text-red-600">8</p>
          <div className="flex items-center gap-1 mt-2">
            <span className="text-sm text-slate-600">Requer atenção</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-6">
        {/* Health Distribution */}
        <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200">
          <h3 className="font-bold text-slate-900 mb-4">Distribuição de Health Score</h3>
          <div className="flex items-center justify-center gap-8">
            <div className="flex flex-col items-center">
              <div className="w-32 h-32 rounded-full bg-emerald-100 flex items-center justify-center mb-2">
                <span className="text-3xl font-bold text-emerald-700">85%</span>
              </div>
              <span className="text-sm text-slate-600">Saudável</span>
              <span className="text-xs text-slate-500">108 cedentes</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-24 h-24 rounded-full bg-amber-100 flex items-center justify-center mb-2">
                <span className="text-2xl font-bold text-amber-700">11%</span>
              </div>
              <span className="text-sm text-slate-600">Atenção</span>
              <span className="text-xs text-slate-500">14 cedentes</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mb-2">
                <span className="text-xl font-bold text-red-700">4%</span>
              </div>
              <span className="text-sm text-slate-600">Crítico</span>
              <span className="text-xs text-slate-500">5 cedentes</span>
            </div>
          </div>
        </div>

        {/* Performance Chart */}
        <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200">
          <h3 className="font-bold text-slate-900 mb-4">Evolução da Carteira (6 meses)</h3>
          <div className="relative h-48">
            <svg className="w-full h-full" viewBox="0 0 500 180">
              <defs>
                <linearGradient id="chartGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.05" />
                </linearGradient>
              </defs>
              {/* Grid lines */}
              <line x1="50" y1="20" x2="50" y2="140" stroke="#E2E8F0" strokeWidth="1" />
              <line x1="50" y1="140" x2="480" y2="140" stroke="#E2E8F0" strokeWidth="1" />
              {/* Area */}
              <path
                d="M 50,120 L 120,110 L 190,95 L 260,85 L 330,95 L 400,75 L 470,60 L 470,140 L 50,140 Z"
                fill="url(#chartGrad)"
              />
              {/* Line */}
              <path
                d="M 50,120 L 120,110 L 190,95 L 260,85 L 330,95 L 400,75 L 470,60"
                stroke="#3B82F6"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
              {/* Points */}
              {[
                { x: 50, y: 120, label: "Jul" },
                { x: 120, y: 110, label: "Ago" },
                { x: 190, y: 95, label: "Set" },
                { x: 260, y: 85, label: "Out" },
                { x: 330, y: 95, label: "Nov" },
                { x: 400, y: 75, label: "Dez" },
                { x: 470, y: 60, label: "Jan" },
              ].map((point, idx) => (
                <g key={idx}>
                  <circle cx={point.x} cy={point.y} r="4" fill="#3B82F6" />
                  <text x={point.x} y="160" textAnchor="middle" className="text-xs fill-slate-600">
                    {point.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t">
            <div className="text-center">
              <p className="text-xs text-slate-500">Volume Total</p>
              <p className="text-lg font-bold text-slate-900">R$ 52,8M</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-500">Crescimento</p>
              <p className="text-lg font-bold text-emerald-600">+18,5%</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-500">Inadimplência</p>
              <p className="text-lg font-bold text-green-600">1,6%</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}