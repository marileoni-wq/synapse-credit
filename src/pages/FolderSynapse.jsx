import React, { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Download, CheckCircle, Brain, Shield, TrendingUp, Users, BarChart3, Bell, Zap, Target } from "lucide-react";

// Ícone SVG da Synapse
const SynapseIcon = ({ className = "w-12 h-12" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="synapseGradientFolder" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="6" r="2.5" fill="url(#synapseGradientFolder)" />
    <circle cx="16" cy="10" r="2.5" fill="url(#synapseGradientFolder)" />
    <circle cx="8" cy="18" r="2.5" fill="url(#synapseGradientFolder)" />
    <path d="M10 7 L14 9.5" stroke="url(#synapseGradientFolder)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M14 11.5 L10 16.5" stroke="url(#synapseGradientFolder)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export default function FolderSynapse() {
  const folderRef = useRef(null);

  const handleDownload = async () => {
    const element = folderRef.current;
    if (!element) return;

    // Importar html2canvas dinamicamente
    const html2canvas = (await import('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/+esm')).default;
    
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    });

    const link = document.createElement('a');
    link.download = 'Synapse_Credit_Folder.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const features = [
    { icon: Brain, title: "IA Preditiva", desc: "Análise inteligente de risco com machine learning" },
    { icon: Shield, title: "Bloqueio Automático", desc: "Proteção contra inadimplência em tempo real" },
    { icon: TrendingUp, title: "Health Score", desc: "Métricas de saúde financeira de cedentes e sacados" },
    { icon: Users, title: "Gestão de Carteira", desc: "Visão 360° de toda sua operação de crédito" },
    { icon: BarChart3, title: "Dashboards", desc: "Relatórios e insights acionáveis" },
    { icon: Bell, title: "Alertas Inteligentes", desc: "Notificações proativas de riscos e oportunidades" },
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
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      {/* Botão de Download */}
      <div className="max-w-4xl mx-auto mb-6 flex justify-end">
        <Button 
          onClick={handleDownload}
          className="bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-700 hover:to-blue-800 shadow-lg"
        >
          <Download className="w-4 h-4 mr-2" />
          Baixar Folder (PNG)
        </Button>
      </div>

      {/* Folder para Download */}
      <div 
        ref={folderRef} 
        className="max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden"
        style={{ aspectRatio: '1/1.414' }} // Proporção A4
      >
        {/* Header */}
        <div className="bg-gradient-to-br from-cyan-600 via-blue-600 to-blue-800 text-white p-8 md:p-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-24 -mb-24" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <SynapseIcon className="w-10 h-10" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Synapse Credit</h1>
                <p className="text-cyan-100 text-lg">Inteligência em Gestão de Crédito</p>
              </div>
            </div>
            
            <p className="text-xl md:text-2xl font-light leading-relaxed max-w-2xl">
              A plataforma que <span className="font-semibold">transforma dados em decisões</span> para 
              securitizadoras e FIDCs
            </p>
          </div>
        </div>

        {/* Features */}
        <div className="p-8 md:p-12">
          <h2 className="text-2xl font-bold text-slate-900 mb-8 flex items-center gap-3">
            <Zap className="w-7 h-7 text-cyan-600" />
            Funcionalidades Principais
          </h2>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-10">
            {features.map((feature, idx) => (
              <div key={idx} className="text-center p-4">
                <div className="w-14 h-14 bg-gradient-to-br from-cyan-50 to-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <feature.icon className="w-7 h-7 text-blue-600" />
                </div>
                <h3 className="font-bold text-slate-900 mb-1">{feature.title}</h3>
                <p className="text-sm text-slate-600 leading-tight">{feature.desc}</p>
              </div>
            ))}
          </div>

          {/* Benefits */}
          <div className="bg-gradient-to-br from-slate-50 to-cyan-50 rounded-2xl p-6 md:p-8 mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-5 flex items-center gap-3">
              <Target className="w-6 h-6 text-cyan-600" />
              Por que escolher o Synapse?
            </h2>
            
            <div className="grid md:grid-cols-2 gap-3">
              {benefits.map((benefit, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  <span className="text-slate-700">{benefit}</span>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="text-center bg-gradient-to-r from-cyan-600 to-blue-700 rounded-2xl p-6 text-white">
            <h3 className="text-xl font-bold mb-2">Pronto para transformar sua gestão de crédito?</h3>
            <p className="text-cyan-100 mb-4">Solicite uma demonstração gratuita</p>
            <div className="flex flex-col md:flex-row items-center justify-center gap-4 text-sm">
              <span className="bg-white/20 px-4 py-2 rounded-full">📧 contato@synapsecredit.com.br</span>
              <span className="bg-white/20 px-4 py-2 rounded-full">📱 (11) 99999-9999</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-900 text-white px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SynapseIcon className="w-8 h-8" />
            <span className="font-semibold">Synapse Credit</span>
          </div>
          <p className="text-slate-400 text-sm">www.synapsecredit.com.br</p>
        </div>
      </div>
    </div>
  );
}