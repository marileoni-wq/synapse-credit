import React from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  TrendingUp, 
  Shield, 
  Zap, 
  BarChart3, 
  Users, 
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Target
} from "lucide-react";

const SynapseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-12 h-12">
    <defs>
      <linearGradient id="synapseGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="6" r="2.5" fill="url(#synapseGradient)" />
    <circle cx="16" cy="10" r="2.5" fill="url(#synapseGradient)" />
    <circle cx="8" cy="18" r="2.5" fill="url(#synapseGradient)" />
    <path d="M10 7 L14 9.5" stroke="url(#synapseGradient)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M14 11.5 L10 16.5" stroke="url(#synapseGradient)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export default function LandingPage() {
  const navigate = useNavigate();

  const features = [
    {
      icon: Shield,
      title: "Monitoramento Inteligente",
      description: "Acompanhamento automático de health score de cedentes e sacados com alertas em tempo real.",
      color: "from-emerald-500 to-emerald-600"
    },
    {
      icon: TrendingUp,
      title: "Análise Preditiva",
      description: "Identificação de riscos e oportunidades comerciais antes que se tornem problemas.",
      color: "from-blue-500 to-blue-600"
    },
    {
      icon: AlertTriangle,
      title: "Bloqueio Automático",
      description: "Sistema de bloqueio inteligente quando títulos ficam em atraso, protegendo sua carteira.",
      color: "from-rose-500 to-rose-600"
    },
    {
      icon: BarChart3,
      title: "Dashboards Executivos",
      description: "Visualização completa da saúde da carteira com métricas consolidadas e insights acionáveis.",
      color: "from-purple-500 to-purple-600"
    },
    {
      icon: Users,
      title: "Gestão de Relacionamento",
      description: "Controle de interações, visitas e comunicação com cedentes e sacados em um só lugar.",
      color: "from-cyan-500 to-cyan-600"
    },
    {
      icon: Target,
      title: "War Room",
      description: "Identificação automática de oportunidades comerciais baseada em padrões históricos.",
      color: "from-orange-500 to-orange-600"
    }
  ];

  const benefits = [
    "Redução de inadimplência com detecção precoce",
    "Aumento de eficiência operacional em até 70%",
    "Visibilidade completa da carteira em tempo real",
    "Tomada de decisão baseada em dados e IA",
    "Automatização de processos manuais repetitivos",
    "Integração com Serasa e análise de risco"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:60px_60px]" />
        <div className="relative max-w-7xl mx-auto px-6 py-20 md:py-32">
          <div className="text-center space-y-8">
            <div className="flex justify-center mb-8">
              <div className="w-24 h-24 bg-gradient-to-br from-cyan-500 to-blue-700 rounded-3xl flex items-center justify-center shadow-2xl shadow-cyan-500/30">
                <SynapseIcon />
              </div>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold text-white tracking-tight">
              Synapse <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Credit</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-slate-300 max-w-3xl mx-auto leading-relaxed">
              Plataforma inteligente para gestão e monitoramento de carteiras de crédito
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
              <Button
                onClick={() => navigate(createPageUrl('Cadastro'))}
                className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white px-8 py-6 text-lg font-semibold shadow-xl shadow-cyan-500/20 group"
              >
                Começar Agora
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>

            <p className="text-sm text-slate-400 pt-4">
              Sistema completo de análise de crédito, health score e oportunidades comerciais
            </p>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Tudo que você precisa em uma plataforma
          </h2>
          <p className="text-slate-400 text-lg">
            Ferramentas poderosas para gestão completa da sua carteira de crédito
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card 
              key={index}
              className="bg-slate-800/50 backdrop-blur-sm border-slate-700 hover:border-cyan-500/50 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/10 group"
            >
              <CardContent className="p-6">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-slate-400 leading-relaxed">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Benefits Section */}
      <div className="bg-gradient-to-br from-cyan-900/20 to-blue-900/20 border-y border-cyan-500/20">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
                Por que escolher o Synapse Credit?
              </h2>
              <p className="text-slate-300 text-lg leading-relaxed mb-8">
                Uma plataforma completa que transforma a maneira como você gerencia crédito, 
                com inteligência artificial e automação para maximizar seus resultados.
              </p>
              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-300">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-3xl blur-3xl opacity-20" />
              <Card className="relative bg-slate-800/80 backdrop-blur-sm border-slate-700">
                <CardContent className="p-8">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Health Score Médio</span>
                      <span className="text-2xl font-bold text-emerald-400">87%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Redução de Atraso</span>
                      <span className="text-2xl font-bold text-cyan-400">-65%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Oportunidades/Mês</span>
                      <span className="text-2xl font-bold text-purple-400">120+</span>
                    </div>
                    <div className="pt-4 border-t border-slate-700">
                      <p className="text-sm text-slate-400 text-center">
                        Métricas médias de clientes Synapse Credit
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        <Card className="bg-gradient-to-br from-cyan-600 to-blue-700 border-0 shadow-2xl shadow-cyan-500/20">
          <CardContent className="p-12 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Pronto para transformar sua gestão de crédito?
            </h2>
            <p className="text-cyan-100 text-lg mb-8 max-w-2xl mx-auto">
              Comece agora e tenha acesso imediato a todas as ferramentas de análise, 
              monitoramento e identificação de oportunidades.
            </p>
            <Button
              onClick={() => navigate(createPageUrl('Cadastro'))}
              className="bg-white text-blue-600 hover:bg-slate-100 px-8 py-6 text-lg font-semibold shadow-xl group"
            >
              Criar Conta Gratuita
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <div className="border-t border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-center text-slate-500">
            © 2025 Synapse Credit. Gestão inteligente de carteiras de crédito.
          </p>
        </div>
      </div>
    </div>
  );
}