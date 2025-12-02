import React from "react";
import { Brain, Shield, TrendingUp, Users, BarChart3, Bell, FileText, Upload, Target, Zap, Database, Lock } from "lucide-react";

const SynapseIcon = ({ className = "w-12 h-12" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <defs>
      <linearGradient id="synapseGrad3" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#6D28D9" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="6" r="2.5" fill="url(#synapseGrad3)" />
    <circle cx="16" cy="10" r="2.5" fill="url(#synapseGrad3)" />
    <circle cx="8" cy="18" r="2.5" fill="url(#synapseGrad3)" />
    <path d="M10 7 L14 9.5" stroke="url(#synapseGrad3)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M14 11.5 L10 16.5" stroke="url(#synapseGrad3)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export default function FolderFuncionalidades() {
  const modulos = [
    {
      titulo: "Gestão de Cedentes",
      icon: Users,
      funcionalidades: [
        "Cadastro completo com validação de CNPJ",
        "Health Score automático em tempo real",
        "Limite de crédito com bloqueio automático",
        "Arquétipo de relacionamento inteligente",
      ]
    },
    {
      titulo: "Gestão de Sacados",
      icon: Target,
      funcionalidades: [
        "Monitoramento de inadimplência",
        "Bloqueio automático por atraso",
        "Índice de atrito calculado por IA",
        "Histórico completo de operações",
      ]
    },
    {
      titulo: "Gestão de Títulos",
      icon: FileText,
      funcionalidades: [
        "Upload de NF-e com leitura por IA",
        "Controle de parcelas e vencimentos",
        "Status automático de pagamentos",
        "Alertas de títulos a vencer",
      ]
    },
    {
      titulo: "Dashboards & Relatórios",
      icon: BarChart3,
      funcionalidades: [
        "Dashboard executivo consolidado",
        "Relatórios financeiros completos",
        "Análise de relacionamento",
        "Exportação em múltiplos formatos",
      ]
    },
  ];

  const tecnologias = [
    { icon: Brain, titulo: "IA Preditiva", desc: "Machine Learning para análise de risco" },
    { icon: Database, titulo: "Dados em Nuvem", desc: "Infraestrutura escalável e segura" },
    { icon: Lock, titulo: "Segurança", desc: "Criptografia e conformidade LGPD" },
    { icon: Zap, titulo: "Performance", desc: "Atualizações em tempo real" },
  ];

  return (
    <div className="bg-white shadow-2xl overflow-hidden" style={{ width: '800px', minHeight: '1131px' }}>
      {/* Header */}
      <div className="bg-gradient-to-br from-purple-600 via-purple-700 to-violet-800 text-white p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full -mr-36 -mt-36" />
        <div className="absolute bottom-0 left-0 w-56 h-56 bg-white/5 rounded-full -ml-28 -mb-28" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <SynapseIcon className="w-12 h-12" />
            </div>
            <div>
              <h1 className="text-4xl font-bold tracking-tight">Synapse Credit</h1>
              <p className="text-purple-100 text-xl">Funcionalidades Completas</p>
            </div>
          </div>
          
          <p className="text-2xl font-light leading-relaxed max-w-2xl">
            Uma plataforma <span className="font-semibold">completa e integrada</span> para 
            todas as suas necessidades de gestão de crédito
          </p>
        </div>
      </div>

      {/* Módulos */}
      <div className="p-10">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Módulos da Plataforma</h2>
        
        <div className="grid grid-cols-2 gap-5 mb-8">
          {modulos.map((modulo, idx) => (
            <div key={idx} className="border border-slate-200 rounded-xl p-5 hover:border-purple-300 transition-colors">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <modulo.icon className="w-5 h-5 text-purple-600" />
                </div>
                <h3 className="font-bold text-slate-900">{modulo.titulo}</h3>
              </div>
              <ul className="space-y-2">
                {modulo.funcionalidades.map((func, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                    <span className="text-purple-500 mt-1">•</span>
                    {func}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Funcionalidades Especiais */}
        <div className="bg-gradient-to-r from-purple-50 to-violet-50 rounded-2xl p-6 mb-8">
          <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-purple-600" />
            Funcionalidades Especiais
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-xl p-4 text-center">
              <Bell className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <p className="font-semibold text-slate-900 text-sm">Alertas Inteligentes</p>
              <p className="text-xs text-slate-500">Notificações proativas</p>
            </div>
            <div className="bg-white rounded-xl p-4 text-center">
              <Upload className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <p className="font-semibold text-slate-900 text-sm">Upload Serasa</p>
              <p className="text-xs text-slate-500">Integração automática</p>
            </div>
            <div className="bg-white rounded-xl p-4 text-center">
              <Shield className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <p className="font-semibold text-slate-900 text-sm">War Room</p>
              <p className="text-xs text-slate-500">Oportunidades comerciais</p>
            </div>
          </div>
        </div>

        {/* Tecnologias */}
        <div className="mb-8">
          <h3 className="text-xl font-bold text-slate-900 mb-4">Tecnologia de Ponta</h3>
          <div className="grid grid-cols-4 gap-4">
            {tecnologias.map((tech, idx) => (
              <div key={idx} className="text-center">
                <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <tech.icon className="w-6 h-6 text-slate-700" />
                </div>
                <p className="font-semibold text-slate-900 text-sm">{tech.titulo}</p>
                <p className="text-xs text-slate-500">{tech.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center bg-gradient-to-r from-purple-600 to-violet-700 rounded-2xl p-8 text-white">
          <h3 className="text-2xl font-bold mb-2">Agende uma demonstração</h3>
          <p className="text-purple-100 mb-4 text-lg">Veja todas as funcionalidades na prática</p>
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