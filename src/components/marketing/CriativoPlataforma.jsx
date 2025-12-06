import React from "react";
import { TrendingUp, TrendingDown, Users, FileText, Bell, BarChart3, AlertTriangle, CheckCircle } from "lucide-react";

const SynapseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8">
    <defs>
      <linearGradient id="synapseGradMain" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="6" r="2.5" fill="url(#synapseGradMain)" />
    <circle cx="16" cy="10" r="2.5" fill="url(#synapseGradMain)" />
    <circle cx="8" cy="18" r="2.5" fill="url(#synapseGradMain)" />
    <path d="M10 7 L14 9.5" stroke="url(#synapseGradMain)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M14 11.5 L10 16.5" stroke="url(#synapseGradMain)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

// Mini Dashboard com KPIs
const MiniDashboard = () => (
  <div className="bg-white rounded-xl shadow-2xl p-6 w-[320px]">
    <div className="flex items-center justify-between mb-4">
      <h3 className="font-bold text-slate-900">Dashboard</h3>
      <span className="text-xs text-slate-500">Atualizado agora</span>
    </div>
    <div className="space-y-3">
      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-slate-600">Total Cedentes</span>
          <TrendingUp className="w-4 h-4 text-blue-500" />
        </div>
        <p className="text-3xl font-bold text-slate-900">127</p>
        <p className="text-xs text-green-600 mt-1">+12% vs mês anterior</p>
      </div>
      <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-slate-600">Carteira Ativa</span>
          <BarChart3 className="w-4 h-4 text-emerald-500" />
        </div>
        <p className="text-3xl font-bold text-slate-900">R$ 52,8M</p>
        <p className="text-xs text-emerald-600 mt-1">98,4% saudável</p>
      </div>
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-slate-600">Alertas Ativos</span>
          <Bell className="w-4 h-4 text-amber-500" />
        </div>
        <p className="text-3xl font-bold text-slate-900">8</p>
        <p className="text-xs text-slate-500 mt-1">3 críticos, 5 atenção</p>
      </div>
    </div>
  </div>
);

// Lista de Cedentes com Health Score
const MiniCedentes = () => (
  <div className="bg-white rounded-xl shadow-2xl p-6 w-[380px]">
    <div className="flex items-center justify-between mb-4">
      <h3 className="font-bold text-slate-900">Cedentes</h3>
      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">127 ativos</span>
    </div>
    <div className="space-y-2">
      {[
        { nome: "Distribuidora Alpha", health: "Saudável", valor: "R$ 4,2M", color: "emerald" },
        { nome: "Comércio Beta LTDA", health: "Atenção", valor: "R$ 2,8M", color: "amber" },
        { nome: "Indústria Gamma S/A", health: "Saudável", valor: "R$ 6,5M", color: "emerald" },
        { nome: "Transportes Delta", health: "Crítico", valor: "R$ 1,9M", color: "red" },
        { nome: "Serviços Omega", health: "Saudável", valor: "R$ 3,1M", color: "emerald" },
      ].map((cedente, idx) => (
        <div key={idx} className="border border-slate-100 rounded-lg p-3 hover:border-blue-200 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-sm text-slate-900">{cedente.nome}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              cedente.color === 'emerald' ? 'bg-emerald-100 text-emerald-700' :
              cedente.color === 'amber' ? 'bg-amber-100 text-amber-700' :
              'bg-red-100 text-red-700'
            }`}>
              {cedente.health}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">Valor em aberto</span>
            <span className="text-sm font-medium text-slate-700">{cedente.valor}</span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

// Health Score com gráfico
const MiniHealthScore = () => (
  <div className="bg-white rounded-xl shadow-2xl p-6 w-[300px]">
    <h3 className="font-bold text-slate-900 mb-4">Health Score</h3>
    <div className="flex items-center justify-center mb-6">
      <div className="relative w-32 h-32">
        <svg className="transform -rotate-90 w-32 h-32">
          <circle cx="64" cy="64" r="56" stroke="#E2E8F0" strokeWidth="12" fill="none" />
          <circle 
            cx="64" cy="64" r="56" 
            stroke="url(#healthGradient)" 
            strokeWidth="12" 
            fill="none"
            strokeDasharray={`${2 * Math.PI * 56 * 0.87} ${2 * Math.PI * 56}`}
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="healthGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-slate-900">87</span>
          <span className="text-xs text-slate-500">Excelente</span>
        </div>
      </div>
    </div>
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-600">Saudáveis</span>
        <span className="font-semibold text-emerald-600">108 (85%)</span>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-600">Atenção</span>
        <span className="font-semibold text-amber-600">14 (11%)</span>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-600">Críticos</span>
        <span className="font-semibold text-red-600">5 (4%)</span>
      </div>
    </div>
  </div>
);

// Gráfico de Performance
const MiniGrafico = () => (
  <div className="bg-white rounded-xl shadow-2xl p-6 w-[400px]">
    <div className="flex items-center justify-between mb-4">
      <h3 className="font-bold text-slate-900">Performance Mensal</h3>
      <span className="text-xs text-slate-500">Últimos 6 meses</span>
    </div>
    <div className="relative h-40">
      <svg className="w-full h-full" viewBox="0 0 400 160">
        <defs>
          <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        {/* Área do gráfico */}
        <path
          d="M 20,120 L 80,100 L 140,80 L 200,70 L 260,85 L 320,60 L 380,50 L 380,140 L 20,140 Z"
          fill="url(#areaGradient)"
        />
        {/* Linha do gráfico */}
        <path
          d="M 20,120 L 80,100 L 140,80 L 200,70 L 260,85 L 320,60 L 380,50"
          stroke="#3B82F6"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Pontos */}
        {[
          { x: 20, y: 120 },
          { x: 80, y: 100 },
          { x: 140, y: 80 },
          { x: 200, y: 70 },
          { x: 260, y: 85 },
          { x: 320, y: 60 },
          { x: 380, y: 50 },
        ].map((point, idx) => (
          <circle key={idx} cx={point.x} cy={point.y} r="4" fill="#3B82F6" />
        ))}
      </svg>
    </div>
    <div className="grid grid-cols-3 gap-3 mt-4">
      <div className="text-center">
        <p className="text-xs text-slate-500">Volume</p>
        <p className="text-lg font-bold text-slate-900">R$ 52M</p>
      </div>
      <div className="text-center">
        <p className="text-xs text-slate-500">Operações</p>
        <p className="text-lg font-bold text-slate-900">1.847</p>
      </div>
      <div className="text-center">
        <p className="text-xs text-slate-500">Taxa</p>
        <p className="text-lg font-bold text-emerald-600">98,4%</p>
      </div>
    </div>
  </div>
);

// Alertas Inteligentes
const MiniAlertas = () => (
  <div className="bg-white rounded-xl shadow-2xl p-6 w-[350px]">
    <div className="flex items-center justify-between mb-4">
      <h3 className="font-bold text-slate-900">Alertas Inteligentes</h3>
      <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">3 novos</span>
    </div>
    <div className="space-y-3">
      <div className="border-l-4 border-red-500 bg-red-50 rounded-r-lg p-3">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-red-900">Limite Crítico</p>
            <p className="text-xs text-red-700">Distribuidora Alpha: 95% do limite utilizado</p>
            <p className="text-xs text-slate-500 mt-1">Há 2 horas</p>
          </div>
        </div>
      </div>
      <div className="border-l-4 border-amber-500 bg-amber-50 rounded-r-lg p-3">
        <div className="flex items-start gap-2">
          <Bell className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-900">Atenção</p>
            <p className="text-xs text-amber-700">Comércio Beta: 2 títulos vencendo em 5 dias</p>
            <p className="text-xs text-slate-500 mt-1">Há 5 horas</p>
          </div>
        </div>
      </div>
      <div className="border-l-4 border-emerald-500 bg-emerald-50 rounded-r-lg p-3">
        <div className="flex items-start gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-900">Oportunidade</p>
            <p className="text-xs text-emerald-700">Indústria Gamma: potencial de R$ 2M</p>
            <p className="text-xs text-slate-500 mt-1">Há 1 dia</p>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Títulos
const MiniTitulos = () => (
  <div className="bg-white rounded-xl shadow-2xl p-6 w-[360px]">
    <div className="flex items-center justify-between mb-4">
      <h3 className="font-bold text-slate-900">Títulos</h3>
      <span className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded-full">1.847 ativos</span>
    </div>
    <div className="space-y-2">
      {[
        { numero: "NF-45829", cedente: "Alpha", valor: "R$ 125.400", status: "Aberto", dias: "15 dias" },
        { numero: "NF-45830", cedente: "Beta", valor: "R$ 89.200", status: "Vencendo", dias: "5 dias" },
        { numero: "NF-45831", cedente: "Gamma", valor: "R$ 210.500", status: "Pago", dias: "-" },
        { numero: "NF-45832", cedente: "Delta", valor: "R$ 156.800", status: "Atrasado", dias: "-8 dias" },
      ].map((titulo, idx) => (
        <div key={idx} className="border border-slate-100 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-sm text-slate-900">{titulo.numero}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              titulo.status === 'Pago' ? 'bg-emerald-100 text-emerald-700' :
              titulo.status === 'Aberto' ? 'bg-blue-100 text-blue-700' :
              titulo.status === 'Vencendo' ? 'bg-amber-100 text-amber-700' :
              'bg-red-100 text-red-700'
            }`}>
              {titulo.status}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">{titulo.cedente}</span>
            <span className="font-medium text-slate-700">{titulo.valor}</span>
          </div>
          {titulo.dias !== '-' && (
            <p className="text-xs text-slate-500 mt-1">{titulo.dias}</p>
          )}
        </div>
      ))}
    </div>
  </div>
);

// Componente Principal do Criativo
export default function CriativoPlataforma() {
  return (
    <div 
      className="relative overflow-hidden"
      style={{ 
        width: '1920px', 
        height: '1080px',
        background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 25%, #2563eb 50%, #3b82f6 75%, #60a5fa 100%)'
      }}
    >
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <svg className="w-full h-full">
          <defs>
            <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M 50 0 L 0 0 0 50" fill="none" stroke="white" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      {/* Elementos decorativos */}
      <div className="absolute top-20 right-20 w-96 h-96 bg-cyan-400/20 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-20 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />

      {/* Título Principal */}
      <div className="absolute top-16 left-0 right-0 text-center z-20">
        <h1 className="text-7xl font-black text-white mb-4 tracking-tight drop-shadow-2xl">
          TODOS OS DADOS,
        </h1>
        <h2 className="text-7xl font-black text-white tracking-tight drop-shadow-2xl">
          UMA SÓ PLATAFORMA
        </h2>
      </div>

      {/* Logo Central */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-12 shadow-2xl border border-white/20">
          <div className="flex flex-col items-center gap-4">
            <SynapseIcon />
            <div className="text-center">
              <h3 className="text-4xl font-bold text-white">Synapse</h3>
              <p className="text-2xl text-cyan-200 font-light">Credit</p>
            </div>
          </div>
        </div>
      </div>

      {/* Cards flutuantes - Lado Esquerdo */}
      <div className="absolute top-1/4 left-12 transform -rotate-3 z-20">
        <MiniDashboard />
      </div>

      <div className="absolute top-2/3 left-24 transform rotate-2 z-20">
        <MiniHealthScore />
      </div>

      {/* Cards flutuantes - Lado Direito */}
      <div className="absolute top-1/3 right-16 transform rotate-2 z-20">
        <MiniCedentes />
      </div>

      <div className="absolute top-2/3 right-32 transform -rotate-2 z-20">
        <MiniAlertas />
      </div>

      {/* Cards flutuantes - Centro Superior */}
      <div className="absolute top-52 left-1/4 transform -rotate-1 z-15">
        <MiniGrafico />
      </div>

      {/* Cards flutuantes - Centro Inferior */}
      <div className="absolute bottom-28 right-1/4 transform rotate-1 z-15">
        <MiniTitulos />
      </div>

      {/* Linhas conectoras decorativas */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-5">
        <defs>
          <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(255,255,255,0)" />
            <stop offset="50%" stopColor="rgba(255,255,255,0.3)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>
        {/* Linhas conectando os cards ao centro */}
        <line x1="200" y1="300" x2="960" y2="540" stroke="url(#lineGrad)" strokeWidth="2" />
        <line x1="1720" y1="400" x2="960" y2="540" stroke="url(#lineGrad)" strokeWidth="2" />
        <line x1="960" y1="300" x2="960" y2="540" stroke="url(#lineGrad)" strokeWidth="2" />
        <line x1="200" y1="800" x2="960" y2="540" stroke="url(#lineGrad)" strokeWidth="2" />
        <line x1="1720" y1="800" x2="960" y2="540" stroke="url(#lineGrad)" strokeWidth="2" />
      </svg>
    </div>
  );
}