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
  const cases = [
    {
      empresa: "FIDC Crescer",
      segmento: "Securitizadora de Recebíveis",
      logo: "FC",
      cor: "blue",
      resultados: [
        { metrica: "Redução Inadimplência", valor: "-45%", icon: TrendingDown },
        { metrica: "Tempo de Análise", valor: "-70%", icon: Clock },
        { metrica: "Carteira Monitorada", valor: "R$ 180M", icon: TrendingUp },
      ],
      depoimento: "O Synapse transformou nossa operação. Conseguimos escalar nossa carteira com segurança e controle que antes não tínhamos.",
      autor: "Maria Silva",
      cargo: "Diretora de Operações",
    },
    {
      empresa: "SEC Capital",
      segmento: "FIDC Multicedente",
      logo: "SC",
      cor: "emerald",
      resultados: [
        { metrica: "Novos Cedentes", valor: "+120", icon: Users },
        { metrica: "ROI em 6 meses", valor: "4.2x", icon: TrendingUp },
        { metrica: "Alertas Atendidos", valor: "98%", icon: CheckCircle },
      ],
      depoimento: "A visibilidade em tempo real nos permite tomar decisões muito mais assertivas. O ROI superou todas as expectativas.",
      autor: "Carlos Mendes",
      cargo: "CEO",
    },
  ];

  const metricas = [
    { valor: "50+", label: "Clientes Ativos" },
    { valor: "R$ 2B+", label: "Carteira Monitorada" },
    { valor: "99.9%", label: "Uptime" },
    { valor: "4.9/5", label: "Satisfação" },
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

      {/* Métricas Gerais */}
      <div className="bg-slate-900 text-white py-6">
        <div className="flex justify-around items-center">
          {metricas.map((m, idx) => (
            <div key={idx} className="text-center">
              <p className="text-3xl font-bold text-amber-400">{m.valor}</p>
              <p className="text-slate-400 text-sm">{m.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Cases */}
      <div className="p-10">
        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
          <Award className="w-7 h-7 text-amber-500" />
          Histórias de Sucesso
        </h2>
        
        <div className="space-y-6 mb-8">
          {cases.map((caseItem, idx) => (
            <div key={idx} className="border border-slate-200 rounded-2xl overflow-hidden">
              {/* Header do Case */}
              <div className={`bg-gradient-to-r ${corStyles[caseItem.cor]} text-white p-5`}>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center font-bold text-xl">
                    {caseItem.logo}
                  </div>
                  <div>
                    <h3 className="font-bold text-xl">{caseItem.empresa}</h3>
                    <p className="text-white/80 text-sm">{caseItem.segmento}</p>
                  </div>
                </div>
              </div>
              
              {/* Resultados */}
              <div className="p-5 bg-slate-50">
                <div className="grid grid-cols-3 gap-4 mb-4">
                  {caseItem.resultados.map((r, i) => (
                    <div key={i} className="text-center bg-white rounded-xl p-4">
                      <r.icon className={`w-6 h-6 mx-auto mb-2 ${caseItem.cor === 'blue' ? 'text-blue-500' : 'text-emerald-500'}`} />
                      <p className="text-2xl font-bold text-slate-900">{r.valor}</p>
                      <p className="text-xs text-slate-500">{r.metrica}</p>
                    </div>
                  ))}
                </div>
                
                {/* Depoimento */}
                <div className="bg-white rounded-xl p-4 border-l-4 border-amber-400">
                  <Quote className="w-6 h-6 text-amber-400 mb-2" />
                  <p className="text-slate-700 italic mb-3">"{caseItem.depoimento}"</p>
                  <div className="flex items-center gap-2">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
                      ))}
                    </div>
                    <span className="text-slate-900 font-semibold text-sm">{caseItem.autor}</span>
                    <span className="text-slate-500 text-sm">- {caseItem.cargo}</span>
                  </div>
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