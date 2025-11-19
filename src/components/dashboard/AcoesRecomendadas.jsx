import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  AlertTriangle, 
  TrendingUp, 
  Users, 
  Phone, 
  FileText,
  ArrowRight,
  CheckCircle2,
  Clock,
  Zap,
  Target,
  Shield,
  Calendar,
  Sparkles
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const prioridadeStyles = {
  'Urgente': {
    badge: 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-500/30',
    card: 'border-l-4 border-red-500 bg-gradient-to-br from-red-50 to-rose-50',
    icon: 'bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-lg shadow-red-500/40',
    pulse: 'animate-pulse'
  },
  'Alta': {
    badge: 'bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-lg shadow-orange-500/30',
    card: 'border-l-4 border-orange-500 bg-gradient-to-br from-orange-50 to-amber-50',
    icon: 'bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/40',
    pulse: ''
  },
  'Média': {
    badge: 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-500/30',
    card: 'border-l-4 border-blue-500 bg-gradient-to-br from-blue-50 to-cyan-50',
    icon: 'bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-lg shadow-blue-500/40',
    pulse: ''
  },
  'Baixa': {
    badge: 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-lg shadow-emerald-500/30',
    card: 'border-l-4 border-emerald-500 bg-gradient-to-br from-emerald-50 to-green-50',
    icon: 'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/40',
    pulse: ''
  },
};

const iconMap = {
  'alerta': AlertTriangle,
  'oportunidade': Sparkles,
  'cliente': Users,
  'contato': Phone,
  'documento': FileText,
  'pendencia': Clock,
};

export default function AcoesRecomendadas({ acoes, titulo = "O que importa agora" }) {
  if (!acoes || acoes.length === 0) {
    return (
      <Card className="border-0 shadow-2xl bg-gradient-to-br from-emerald-500 via-green-500 to-teal-600 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
        <CardContent className="p-8 text-center relative z-10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl mb-4">
            <CheckCircle2 className="w-12 h-12 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">Tudo sob controle!</h3>
          <p className="text-emerald-50">Nenhuma ação urgente no momento. Continue monitorando.</p>
        </CardContent>
      </Card>
    );
  }

  // Separar ações por prioridade
  const acoesUrgentes = acoes.filter(a => a.prioridade === 'Urgente');
  const acoesAlta = acoes.filter(a => a.prioridade === 'Alta');
  const acoesMedia = acoes.filter(a => a.prioridade === 'Média');
  const acoesBaixa = acoes.filter(a => a.prioridade === 'Baixa');

  return (
    <div className="space-y-6">
      {/* Header com contexto */}
      <Card className="border-0 shadow-2xl bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 overflow-hidden relative">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA1IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40"></div>
        <CardContent className="p-8 relative z-10">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-cyan-500/50">
                <Zap className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-1">{titulo}</h2>
                <p className="text-cyan-100">
                  {acoes.length} {acoes.length === 1 ? 'ação identificada' : 'ações identificadas'} • Priorizadas por IA
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              {acoesUrgentes.length > 0 && (
                <div className="bg-red-500/20 backdrop-blur-sm border border-red-400/30 rounded-xl px-4 py-2">
                  <p className="text-red-200 text-xs font-medium mb-0.5">Urgente</p>
                  <p className="text-2xl font-bold text-white">{acoesUrgentes.length}</p>
                </div>
              )}
              {acoesAlta.length > 0 && (
                <div className="bg-orange-500/20 backdrop-blur-sm border border-orange-400/30 rounded-xl px-4 py-2">
                  <p className="text-orange-200 text-xs font-medium mb-0.5">Alta</p>
                  <p className="text-2xl font-bold text-white">{acoesAlta.length}</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ações Urgentes */}
      {acoesUrgentes.length > 0 && (
        <div className="space-y-3">
          {acoesUrgentes.map((acao, idx) => (
            <AcaoCard key={`urgente-${idx}`} acao={acao} />
          ))}
        </div>
      )}

      {/* Ações Alta */}
      {acoesAlta.length > 0 && (
        <div className="space-y-3">
          {acoesAlta.map((acao, idx) => (
            <AcaoCard key={`alta-${idx}`} acao={acao} />
          ))}
        </div>
      )}

      {/* Ações Média e Baixa em grid */}
      {(acoesMedia.length > 0 || acoesBaixa.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...acoesMedia, ...acoesBaixa].map((acao, idx) => (
            <AcaoCard key={`outras-${idx}`} acao={acao} compact />
          ))}
        </div>
      )}
    </div>
  );
}

function AcaoCard({ acao, compact = false }) {
  const IconComponent = iconMap[acao.icone] || AlertTriangle;
  const styles = prioridadeStyles[acao.prioridade];

  return (
    <Card className={`border-0 shadow-xl ${styles.card} hover:shadow-2xl transition-all duration-300 overflow-hidden group`}>
      <CardContent className={compact ? "p-5" : "p-6"}>
        <div className="flex items-start gap-4">
          {/* Ícone com animação */}
          <div className={`${compact ? 'w-14 h-14' : 'w-16 h-16'} rounded-2xl flex items-center justify-center flex-shrink-0 ${styles.icon} ${styles.pulse} group-hover:scale-110 transition-transform`}>
            <IconComponent className={compact ? 'w-7 h-7' : 'w-8 h-8'} />
          </div>
          
          <div className="flex-1 min-w-0">
            {/* Header */}
            <div className="flex items-center gap-3 mb-2">
              <Badge className={`${styles.badge} text-xs px-3 py-1 font-bold tracking-wide`}>
                {acao.prioridade.toUpperCase()}
              </Badge>
              {acao.categoria && (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-white/60 backdrop-blur-sm rounded-lg border border-slate-200">
                  <Target className="w-3.5 h-3.5 text-slate-600" />
                  <span className="text-xs text-slate-700 font-semibold">
                    {acao.categoria}
                  </span>
                </div>
              )}
            </div>
            
            {/* Título */}
            <h3 className={`${compact ? 'text-base' : 'text-lg'} font-bold text-slate-900 mb-2 leading-tight`}>
              {acao.titulo}
            </h3>
            
            {/* Descrição */}
            <p className={`${compact ? 'text-sm' : 'text-base'} text-slate-700 mb-4 leading-relaxed`}>
              {acao.descricao}
            </p>
            
            {/* Detalhes em cards */}
            {acao.detalhes && acao.detalhes.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {acao.detalhes.map((detalhe, i) => (
                  <div key={i} className="px-3 py-2 bg-white/80 backdrop-blur-sm rounded-lg border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-800 font-medium">{detalhe}</p>
                  </div>
                ))}
              </div>
            )}
            
            {/* Botões de ação */}
            {acao.acoes && acao.acoes.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {acao.acoes.map((botao, i) => (
                  botao.url ? (
                    <Link key={i} to={botao.url}>
                      <Button
                        size={compact ? "sm" : "default"}
                        variant={i === 0 ? 'default' : 'outline'}
                        className={i === 0 
                          ? 'bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-900 hover:to-black text-white shadow-lg hover:shadow-xl transition-all' 
                          : 'bg-white/80 backdrop-blur-sm hover:bg-white border-2 border-slate-200 hover:border-slate-300'
                        }
                      >
                        {botao.label}
                        <ArrowRight className={`${compact ? 'w-3 h-3' : 'w-4 h-4'} ml-2`} />
                      </Button>
                    </Link>
                  ) : (
                    <Button
                      key={i}
                      size={compact ? "sm" : "default"}
                      variant={i === 0 ? 'default' : 'outline'}
                      onClick={botao.onClick}
                      className={i === 0 
                        ? 'bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-900 hover:to-black text-white shadow-lg hover:shadow-xl transition-all' 
                        : 'bg-white/80 backdrop-blur-sm hover:bg-white border-2 border-slate-200 hover:border-slate-300'
                      }
                    >
                      {botao.label}
                      <ArrowRight className={`${compact ? 'w-3 h-3' : 'w-4 h-4'} ml-2`} />
                    </Button>
                  )
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}