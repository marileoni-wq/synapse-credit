import React from "react";
import { Brain, Users, FileText, Target, Bell, Upload, Activity, Zap } from "lucide-react";

const SynapseIcon = ({ className = "w-8 h-8" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="synapseGradPlat" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="6" r="2.5" fill="url(#synapseGradPlat)" />
    <circle cx="16" cy="10" r="2.5" fill="url(#synapseGradPlat)" />
    <circle cx="8" cy="18" r="2.5" fill="url(#synapseGradPlat)" />
    <path d="M10 7 L14 9.5" stroke="url(#synapseGradPlat)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M14 11.5 L10 16.5" stroke="url(#synapseGradPlat)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export default function FolderPlataforma() {
  const funcionalidades = [
    {
      icon: Activity,
      titulo: "Dashboard Executivo",
      descricao: "Visão consolidada com KPIs, health score e performance em tempo real",
      cor: "blue",
      screenshot: "/assets/dashboard.png"
    },
    {
      icon: Brain,
      titulo: "Insights de IA",
      descricao: "Análise preditiva com tendências, alertas inteligentes e ações recomendadas",
      cor: "indigo",
      screenshot: "/assets/ia.png"
    },
    {
      icon: Users,
      titulo: "Gestão de Cedentes",
      descricao: "Health score automático, limite de crédito e bloqueio inteligente",
      cor: "emerald",
      screenshot: "/assets/cedentes.png"
    },
    {
      icon: FileText,
      titulo: "Gestão de Títulos",
      descricao: "Controle completo de recebíveis com status e alertas de vencimento",
      cor: "purple",
      screenshot: "/assets/titulos.png"
    },
    {
      icon: Bell,
      titulo: "Alertas Inteligentes",
      descricao: "Monitoramento preditivo com priorização automática de riscos",
      cor: "red",
      screenshot: "/assets/alertas.png"
    },
    {
      icon: Target,
      titulo: "War Room Comercial",
      descricao: "Oportunidades mapeadas por IA com timing ideal de abordagem",
      cor: "cyan",
      screenshot: "/assets/warroom.png"
    },
    {
      icon: Zap,
      titulo: "Oráculo - Análise de Crédito",
      descricao: "IA analisa dados internos e externos para decisão de crédito em segundos",
      cor: "slate",
      screenshot: "/assets/oraculo.png"
    },
    {
      icon: Upload,
      titulo: "Upload Inteligente NF-e",
      descricao: "IA extrai automaticamente todos os dados da nota fiscal",
      cor: "purple",
      screenshot: "/assets/nfe.png"
    }
  ];

  const corStyles = {
    blue: "from-blue-500 to-blue-600",
    indigo: "from-indigo-500 to-indigo-600",
    emerald: "from-emerald-500 to-emerald-600",
    purple: "from-purple-500 to-purple-600",
    red: "from-red-500 to-red-600",
    cyan: "from-cyan-500 to-cyan-600",
    slate: "from-slate-700 to-slate-800",
  };

  return (
    <div className="bg-white shadow-2xl overflow-hidden" style={{ width: '800px', minHeight: '1131px' }}>
      {/* Header */}
      <div className="bg-gradient-to-br from-cyan-600 via-blue-600 to-blue-800 text-white p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-24 -mb-24" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <SynapseIcon className="w-10 h-10" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Synapse Credit</h1>
              <p className="text-cyan-100 text-lg">Plataforma Completa</p>
            </div>
          </div>
          
          <p className="text-xl font-light leading-relaxed">
            8 módulos integrados para <span className="font-semibold">transformar sua gestão de crédito</span>
          </p>
        </div>
      </div>

      {/* Funcionalidades Grid */}
      <div className="p-6">
        <div className="grid grid-cols-2 gap-4">
          {funcionalidades.map((func, idx) => (
            <div key={idx} className="bg-slate-50 rounded-xl p-4 hover:shadow-md transition-shadow border border-slate-200">
              <div className="flex items-start gap-3 mb-2">
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${corStyles[func.cor]} flex items-center justify-center flex-shrink-0`}>
                  <func.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm leading-tight mb-1">{func.titulo}</h3>
                  <p className="text-xs text-slate-600 leading-tight">{func.descricao}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Diferenciais */}
        <div className="mt-6 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-5 border border-blue-200">
          <h3 className="text-lg font-bold text-slate-900 mb-3">Por que Synapse Credit?</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5"></div>
              <p className="text-sm text-slate-700">IA preditiva para análise de risco</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5"></div>
              <p className="text-sm text-slate-700">Bloqueio automático de inadimplência</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5"></div>
              <p className="text-sm text-slate-700">Health score em tempo real</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5"></div>
              <p className="text-sm text-slate-700">Automação de processos manuais</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5"></div>
              <p className="text-sm text-slate-700">Integração com Serasa e bureaus</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5"></div>
              <p className="text-sm text-slate-700">Dashboards executivos e analíticos</p>
            </div>
          </div>
        </div>

        {/* Resultados */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="bg-white rounded-lg p-4 text-center border border-slate-200">
            <p className="text-3xl font-bold text-emerald-600 mb-1">↓</p>
            <p className="text-xs text-slate-600 font-medium">Redução de Inadimplência</p>
          </div>
          <div className="bg-white rounded-lg p-4 text-center border border-slate-200">
            <p className="text-3xl font-bold text-blue-600 mb-1">⚡</p>
            <p className="text-xs text-slate-600 font-medium">Decisões em Segundos</p>
          </div>
          <div className="bg-white rounded-lg p-4 text-center border border-slate-200">
            <p className="text-3xl font-bold text-purple-600 mb-1">👁</p>
            <p className="text-xs text-slate-600 font-medium">Visibilidade Total</p>
          </div>
        </div>

        {/* Proposta de Valor */}
        <div className="mt-4 bg-slate-900 rounded-xl p-5 text-white">
          <p className="text-sm italic mb-3 leading-relaxed">
            "A única plataforma que combina inteligência artificial, automação e visibilidade 
            em tempo real para securitizadoras e FIDCs."
          </p>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-cyan-500 rounded-full flex items-center justify-center font-bold">
              SC
            </div>
            <div>
              <p className="font-semibold text-sm">Synapse Credit</p>
              <p className="text-slate-400 text-xs">Inteligência em Gestão de Crédito</p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-4 text-center bg-gradient-to-r from-cyan-600 to-blue-700 rounded-xl p-6 text-white">
          <h3 className="text-xl font-bold mb-2">Solicite uma Demonstração</h3>
          <p className="text-cyan-100 mb-3 text-sm">Trial gratuito de 14 dias • Sem compromisso</p>
          <div className="flex items-center justify-center gap-4 text-xs">
            <span className="bg-white/20 px-4 py-2 rounded-full">📧 contato@synapsecredit.com.br</span>
            <span className="bg-white/20 px-4 py-2 rounded-full">📱 (11) 99999-9999</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-slate-900 text-white px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SynapseIcon className="w-6 h-6" />
          <span className="font-semibold">Synapse Credit</span>
        </div>
        <p className="text-slate-400 text-sm">www.synapsecredit.com.br</p>
      </div>
    </div>
  );
}