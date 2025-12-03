import React from "react";
import { TrendingUp, TrendingDown, Clock, Users, Award, Quote, CheckCircle, Star } from "lucide-react";

const SynapseIcon = ({ className = "w-12 h-12" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="synapseGrad4" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="6" r="2.5" fill="url(#synapseGrad4)" />
    <circle cx="16" cy="10" r="2.5" fill="url(#synapseGrad4)" />
    <circle cx="8" cy="18" r="2.5" fill="url(#synapseGrad4)" />
    <path d="M10 7 L14 9.5" stroke="url(#synapseGrad4)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M14 11.5 L10 16.5" stroke="url(#synapseGrad4)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export default function FolderCases() {
  const diferenciais = [
    {
      titulo: "Gestão Inteligente de Cedentes",
      icon: Users,
      cor: "blue",
      beneficios: [
        { texto: "Health Score automático", icon: TrendingUp },
        { texto: "Bloqueio inteligente de limite", icon: TrendingDown },
        { texto: "Arquétipos de relacionamento", icon: CheckCircle },
      ],
      descricao: "Visão 360° de cada cedente com indicadores calculados em tempo real pela IA.",
    },
    {
      titulo: "Monitoramento de Sacados",
      icon: Users,
      cor: "emerald",
      beneficios: [
        { texto: "Índice de atrito calculado", icon: TrendingDown },
        { texto: "Bloqueio automático por atraso", icon: Clock },
        { texto: "Alertas preditivos", icon: CheckCircle },
      ],
      descricao: "Identifique riscos antes que se tornem inadimplência com IA preditiva.",
    },
  ];

  const funcionalidades = [
    { valor: "IA", label: "Inteligência Artificial" },
    { valor: "24/7", label: "Monitoramento" },
    { valor: "Cloud", label: "100% na Nuvem" },
    { valor: "LGPD", label: "Conformidade" },
  ];

  const corStyles = {
    blue: "from-blue-500 to-blue-700",
    emerald: "from-emerald-500 to-emerald-700",
  };

  return (
    <div className="bg-white shadow-2xl overflow-hidden" style={{ width: '800px', minHeight: '1131px' }}>
      {/* Header */}
      <div className="bg-gradient-to-br from-amber-500 via-amber-600 to-orange-600 text-white p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full -mr-36 -mt-36" />
        <div className="absolute bottom-0 left-0 w-56 h-56 bg-white/5 rounded-full -ml-28 -mb-28" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <SynapseIcon className="w-12 h-12" />
            </div>
            <div>
              <h1 className="text-4xl font-bold tracking-tight">Synapse Credit</h1>
              <p className="text-amber-100 text-xl">Cases de Sucesso</p>
            </div>
          </div>
          
          <p className="text-2xl font-light leading-relaxed max-w-2xl">
            Conheça os <span className="font-semibold">resultados reais</span> que nossos clientes 
            alcançaram com a plataforma
          </p>
        </div>
      </div>

      {/* Tecnologias */}
      <div className="bg-slate-900 text-white py-6">
        <div className="flex justify-around items-center">
          {funcionalidades.map((m, idx) => (
            <div key={idx} className="text-center">
              <p className="text-3xl font-bold text-amber-400">{m.valor}</p>
              <p className="text-slate-400 text-sm">{m.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Diferenciais */}
      <div className="p-10">
        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
          <Award className="w-7 h-7 text-amber-500" />
          Diferenciais da Plataforma
        </h2>
        
        <div className="space-y-6 mb-8">
          {diferenciais.map((item, idx) => (
            <div key={idx} className="border border-slate-200 rounded-2xl overflow-hidden">
              {/* Header */}
              <div className={`bg-gradient-to-r ${corStyles[item.cor]} text-white p-5`}>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                    <item.icon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl">{item.titulo}</h3>
                    <p className="text-white/80 text-sm">Funcionalidade exclusiva Synapse</p>
                  </div>
                </div>
              </div>
              
              {/* Benefícios */}
              <div className="p-5 bg-slate-50">
                <div className="grid grid-cols-3 gap-4 mb-4">
                  {item.beneficios.map((b, i) => (
                    <div key={i} className="text-center bg-white rounded-xl p-4">
                      <b.icon className={`w-6 h-6 mx-auto mb-2 ${item.cor === 'blue' ? 'text-blue-500' : 'text-emerald-500'}`} />
                      <p className="text-sm font-medium text-slate-900">{b.texto}</p>
                    </div>
                  ))}
                </div>
                
                {/* Descrição */}
                <div className="bg-white rounded-xl p-4 border-l-4 border-amber-400">
                  <p className="text-slate-700">{item.descricao}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="text-center bg-gradient-to-r from-amber-500 to-orange-600 rounded-2xl p-8 text-white">
          <h3 className="text-2xl font-bold mb-2">Seja o próximo case de sucesso</h3>
          <p className="text-amber-100 mb-4 text-lg">Comece sua jornada com o Synapse Credit</p>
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