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
    badge: 'bg-red-600 text-white',
    card: 'bg-white border border-red-100',
    icon: 'bg-red-100 text-red-600',
    dot: 'bg-red-500'
  },
  'Alta': {
    badge: 'bg-orange-600 text-white',
    card: 'bg-white border border-orange-100',
    icon: 'bg-orange-100 text-orange-600',
    dot: 'bg-orange-500'
  },
  'Média': {
    badge: 'bg-blue-600 text-white',
    card: 'bg-white border border-blue-100',
    icon: 'bg-blue-100 text-blue-600',
    dot: 'bg-blue-500'
  },
  'Baixa': {
    badge: 'bg-emerald-600 text-white',
    card: 'bg-white border border-emerald-100',
    icon: 'bg-emerald-100 text-emerald-600',
    dot: 'bg-emerald-500'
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
    <div className="space-y-4">
      {/* Header refinado */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-slate-700" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{titulo}</h2>
            <p className="text-sm text-slate-600">
              {acoes.length} {acoes.length === 1 ? 'ação' : 'ações'} • IA
            </p>
          </div>
        </div>
        {(acoesUrgentes.length > 0 || acoesAlta.length > 0) && (
          <div className="flex gap-2">
            {acoesUrgentes.length > 0 && (
              <div className="px-3 py-1.5 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-xs font-medium text-red-700">
                  {acoesUrgentes.length} urgente{acoesUrgentes.length > 1 ? 's' : ''}
                </p>
              </div>
            )}
            {acoesAlta.length > 0 && (
              <div className="px-3 py-1.5 bg-orange-50 border border-orange-200 rounded-lg">
                <p className="text-xs font-medium text-orange-700">
                  {acoesAlta.length} alta{acoesAlta.length > 1 ? 's' : ''}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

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
    <Card className={`shadow-sm ${styles.card} hover:shadow-md transition-all duration-200 group`}>
      <CardContent className={compact ? "p-4" : "p-5"}>
        <div className="flex items-start gap-4">
          {/* Ícone sutil */}
          <div className={`${compact ? 'w-11 h-11' : 'w-12 h-12'} rounded-xl flex items-center justify-center flex-shrink-0 ${styles.icon} group-hover:scale-105 transition-transform`}>
            <IconComponent className={compact ? 'w-5 h-5' : 'w-6 h-6'} />
          </div>
          
          <div className="flex-1 min-w-0">
            {/* Header refinado */}
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-1.5 h-1.5 rounded-full ${styles.dot}`}></div>
              <Badge className={`${styles.badge} text-xs px-2 py-0.5 font-medium`}>
                {acao.prioridade}
              </Badge>
              {acao.categoria && (
                <span className="text-xs text-slate-500 font-medium">
                  {acao.categoria}
                </span>
              )}
            </div>
            
            {/* Título limpo */}
            <h3 className={`${compact ? 'text-sm' : 'text-base'} font-semibold text-slate-900 mb-1.5 leading-snug`}>
              {acao.titulo}
            </h3>
            
            {/* Descrição */}
            <p className={`text-sm text-slate-600 mb-3 leading-relaxed`}>
              {acao.descricao}
            </p>
            
            {/* Detalhes refinados */}
            {acao.detalhes && acao.detalhes.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {acao.detalhes.map((detalhe, i) => (
                  <span key={i} className="text-xs px-2 py-1 bg-slate-50 text-slate-700 rounded border border-slate-200">
                    {detalhe}
                  </span>
                ))}
              </div>
            )}
            
            {/* Botões elegantes */}
            {acao.acoes && acao.acoes.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {acao.acoes.map((botao, i) => (
                  botao.url ? (
                    <Link key={i} to={botao.url}>
                      <Button
                        size="sm"
                        variant={i === 0 ? 'default' : 'ghost'}
                        className={i === 0 
                          ? 'bg-slate-900 hover:bg-slate-800 text-white h-8 text-xs' 
                          : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100 h-8 text-xs'
                        }
                      >
                        {botao.label}
                        <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    </Link>
                  ) : (
                    <Button
                      key={i}
                      size="sm"
                      variant={i === 0 ? 'default' : 'ghost'}
                      onClick={botao.onClick}
                      className={i === 0 
                        ? 'bg-slate-900 hover:bg-slate-800 text-white h-8 text-xs' 
                        : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100 h-8 text-xs'
                      }
                    >
                      {botao.label}
                      <ArrowRight className="w-3 h-3 ml-1" />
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