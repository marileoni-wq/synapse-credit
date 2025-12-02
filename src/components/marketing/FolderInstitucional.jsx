import React from "react";
import { CheckCircle, Brain, Shield, TrendingUp, Users, BarChart3, Bell, Zap, Target, Award } from "lucide-react";

const SynapseIcon = ({ className = "w-12 h-12" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="synapseGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="6" r="2.5" fill="url(#synapseGrad1)" />
    <circle cx="16" cy="10" r="2.5" fill="url(#synapseGrad1)" />
    <circle cx="8" cy="18" r="2.5" fill="url(#synapseGrad1)" />
    <path d="M10 7 L14 9.5" stroke="url(#synapseGrad1)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M14 11.5 L10 16.5" stroke="url(#synapseGrad1)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export default function FolderInstitucional() {
  const features = [
    { icon: Brain, title: "IA Preditiva", desc: "Machine learning para análise de risco" },
    { icon: Shield, title: "Bloqueio Automático", desc: "Proteção contra inadimplência" },
    { icon: TrendingUp, title: "Health Score", desc: "Saúde financeira em tempo real" },
    { icon: Users, title: "Gestão de Carteira", desc: "Visão 360° da operação" },
    { icon: BarChart3, title: "Dashboards", desc: "Relatórios e insights" },
    { icon: Bell, title: "Alertas Inteligentes", desc: "Notificações proativas" },
  ];

  const benefits = [
    "Redução de até 40% na inadimplência",
    "Decisões de crédito mais assertivas",
    "Automatização de processos manuais",
    "Visibilidade total da carteira",
    "Integração com Serasa e bureaus",
    "Suporte especializado em crédito",
  ];

  return (
    <div className="bg-white shadow-2xl overflow-hidden" style={{ width: '800px', minHeight: '1131px' }}>
      {/* Header */}
      <div className="bg-gradient-to-br from-cyan-600 via-blue-600 to-blue-800 text-white p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-24 -mb-24" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <SynapseIcon className="w-12 h-12" />
            </div>
            <div>
              <h1 className="text-4xl font-bold tracking-tight">Synapse Credit</h1>
              <p className="text-cyan-100 text-xl">Inteligência em Gestão de Crédito</p>
            </div>
          </div>
          
          <p className="text-2xl font-light leading-relaxed max-w-2xl">
            A plataforma que <span className="font-semibold">transforma dados em decisões</span> para 
            securitizadoras e FIDCs
          </p>
        </div>
      </div>

      {/* Sobre */}
      <div className="p-10 border-b border-slate-100">
        <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-3">
          <Award className="w-7 h-7 text-cyan-600" />
          Sobre o Synapse Credit
        </h2>
        <p className="text-slate-600 text-lg leading-relaxed">
          O Synapse Credit é uma plataforma SaaS desenvolvida especificamente para securitizadoras 
          e FIDCs que buscam otimizar sua gestão de crédito. Com tecnologia de ponta e inteligência 
          artificial, oferecemos uma solução completa para monitoramento, análise e tomada de decisão 
          em operações de crédito.
        </p>
      </div>

      {/* Features */}
      <div className="p-10">
        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
          <Zap className="w-7 h-7 text-cyan-600" />
          Funcionalidades Principais
        </h2>
        
        <div className="grid grid-cols-3 gap-6 mb-8">
          {features.map((feature, idx) => (
            <div key={idx} className="text-center p-4 bg-slate-50 rounded-xl">
              <div className="w-14 h-14 bg-gradient-to-br from-cyan-100 to-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                <feature.icon className="w-7 h-7 text-blue-600" />
              </div>
              <h3 className="font-bold text-slate-900 mb-1">{feature.title}</h3>
              <p className="text-sm text-slate-600">{feature.desc}</p>
            </div>
          ))}
        </div>

        {/* Benefits */}
        <div className="bg-gradient-to-br from-slate-50 to-cyan-50 rounded-2xl p-8 mb-8">
          <h2 className="text-xl font-bold text-slate-900 mb-5 flex items-center gap-3">
            <Target className="w-6 h-6 text-cyan-600" />
            Por que escolher o Synapse?
          </h2>
          
          <div className="grid grid-cols-2 gap-4">
            {benefits.map((benefit, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                <span className="text-slate-700">{benefit}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center bg-gradient-to-r from-cyan-600 to-blue-700 rounded-2xl p-8 text-white">
          <h3 className="text-2xl font-bold mb-2">Pronto para transformar sua gestão de crédito?</h3>
          <p className="text-cyan-100 mb-4 text-lg">Solicite uma demonstração gratuita</p>
          <div className="flex items-center justify-center gap-6 text-sm">
            <span className="bg-white/20 px-5 py-2 rounded-full">📧 contato@synapsecredit.com.br</span>
            <span className="bg-white/20 px-5 py-2 rounded-full">📱 (11) 99999-9999</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-slate-900 text-white px-10 py-5 flex items-center justify-between mt-auto">
        <div className="flex items-center gap-3">
          <SynapseIcon className="w-8 h-8" />
          <span className="font-semibold text-lg">Synapse Credit</span>
        </div>
        <p className="text-slate-400">www.synapsecredit.com.br</p>
      </div>
    </div>
  );
}