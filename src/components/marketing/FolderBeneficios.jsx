import React from "react";
import { CheckCircle, TrendingDown, Clock, Eye, Shield, Zap, DollarSign, Users, BarChart2 } from "lucide-react";

const SynapseIcon = ({ className = "w-12 h-12" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="synapseGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="6" r="2.5" fill="url(#synapseGrad2)" />
    <circle cx="16" cy="10" r="2.5" fill="url(#synapseGrad2)" />
    <circle cx="8" cy="18" r="2.5" fill="url(#synapseGrad2)" />
    <path d="M10 7 L14 9.5" stroke="url(#synapseGrad2)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M14 11.5 L10 16.5" stroke="url(#synapseGrad2)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export default function FolderBeneficios() {
  const beneficiosPrincipais = [
    {
      icon: TrendingDown,
      titulo: "Redução de 40% na Inadimplência",
      descricao: "Identificação precoce de riscos com bloqueio automático de operações suspeitas",
      destaque: "-40%",
      cor: "emerald"
    },
    {
      icon: Clock,
      titulo: "80% Menos Tempo em Análises",
      descricao: "Automatização de processos manuais com IA preditiva e relatórios instantâneos",
      destaque: "-80%",
      cor: "blue"
    },
    {
      icon: Eye,
      titulo: "Visibilidade Total em Tempo Real",
      descricao: "Dashboards completos com health score de cedentes e sacados atualizados constantemente",
      destaque: "100%",
      cor: "purple"
    },
    {
      icon: DollarSign,
      titulo: "ROI Comprovado em 3 Meses",
      descricao: "Retorno sobre investimento garantido com redução de perdas e otimização operacional",
      destaque: "3x",
      cor: "amber"
    },
  ];

  const beneficiosSecundarios = [
    { icon: Shield, texto: "Proteção contra fraudes e inadimplência" },
    { icon: Zap, texto: "Decisões de crédito em segundos" },
    { icon: Users, texto: "Gestão unificada de cedentes e sacados" },
    { icon: BarChart2, texto: "Relatórios gerenciais automatizados" },
  ];

  const corStyles = {
    emerald: "from-emerald-500 to-emerald-700",
    blue: "from-blue-500 to-blue-700",
    purple: "from-purple-500 to-purple-700",
    amber: "from-amber-500 to-amber-700",
  };

  return (
    <div className="bg-white shadow-2xl overflow-hidden" style={{ width: '800px', minHeight: '1131px' }}>
      {/* Header */}
      <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full -mr-36 -mt-36" />
        <div className="absolute bottom-0 left-0 w-56 h-56 bg-white/5 rounded-full -ml-28 -mb-28" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <SynapseIcon className="w-12 h-12" />
            </div>
            <div>
              <h1 className="text-4xl font-bold tracking-tight">Synapse Credit</h1>
              <p className="text-emerald-100 text-xl">Benefícios que Transformam</p>
            </div>
          </div>
          
          <p className="text-2xl font-light leading-relaxed max-w-2xl">
            Conheça os <span className="font-semibold">resultados reais</span> que nossos clientes 
            alcançam com a plataforma
          </p>
        </div>
      </div>

      {/* Benefícios Principais */}
      <div className="p-10">
        <h2 className="text-2xl font-bold text-slate-900 mb-8 text-center">
          Resultados Comprovados
        </h2>
        
        <div className="grid grid-cols-2 gap-6 mb-10">
          {beneficiosPrincipais.map((beneficio, idx) => (
            <div key={idx} className="bg-slate-50 rounded-2xl p-6 relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${corStyles[beneficio.cor]} opacity-10 rounded-full -mr-8 -mt-8`} />
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${corStyles[beneficio.cor]} flex items-center justify-center`}>
                    <beneficio.icon className="w-6 h-6 text-white" />
                  </div>
                  <span className={`text-3xl font-black bg-gradient-to-r ${corStyles[beneficio.cor]} bg-clip-text text-transparent`}>
                    {beneficio.destaque}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-lg mb-2">{beneficio.titulo}</h3>
                <p className="text-slate-600 text-sm">{beneficio.descricao}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Benefícios Secundários */}
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl p-8 mb-8">
          <h3 className="text-xl font-bold text-slate-900 mb-6 text-center">E muito mais...</h3>
          <div className="grid grid-cols-2 gap-4">
            {beneficiosSecundarios.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 bg-white rounded-xl p-4">
                <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <item.icon className="w-5 h-5 text-emerald-600" />
                </div>
                <span className="text-slate-700 font-medium">{item.texto}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Depoimento */}
        <div className="bg-slate-900 rounded-2xl p-8 text-white mb-8">
          <p className="text-xl italic mb-4 leading-relaxed">
            "O Synapse Credit revolucionou nossa operação. Reduzimos a inadimplência em 45% 
            nos primeiros 6 meses e ganhamos uma visibilidade que nunca tivemos antes."
          </p>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center font-bold text-lg">
              JM
            </div>
            <div>
              <p className="font-semibold">João Mendes</p>
              <p className="text-slate-400 text-sm">Diretor de Crédito - FIDC Alpha</p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-8 text-white">
          <h3 className="text-2xl font-bold mb-2">Comece a transformar seus resultados hoje</h3>
          <p className="text-emerald-100 mb-4 text-lg">Trial gratuito de 14 dias</p>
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