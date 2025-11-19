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
  Clock
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const prioridadeColors = {
  'Urgente': 'bg-red-100 text-red-700 border-red-300',
  'Alta': 'bg-orange-100 text-orange-700 border-orange-300',
  'Média': 'bg-yellow-100 text-yellow-700 border-yellow-300',
  'Baixa': 'bg-blue-100 text-blue-700 border-blue-300',
};

const iconMap = {
  'alerta': AlertTriangle,
  'oportunidade': TrendingUp,
  'cliente': Users,
  'contato': Phone,
  'documento': FileText,
  'pendencia': Clock,
};

export default function AcoesRecomendadas({ acoes, titulo = "O que importa agora" }) {
  if (!acoes || acoes.length === 0) {
    return (
      <Card className="border-0 shadow-lg bg-gradient-to-br from-cyan-50 to-blue-50">
        <CardContent className="p-6 text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <p className="text-slate-700 font-medium">Tudo sob controle!</p>
          <p className="text-sm text-slate-600 mt-1">Nenhuma ação urgente no momento.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-sm">
      <CardHeader className="border-b border-slate-100 pb-4">
        <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-orange-500" />
          {titulo}
        </CardTitle>
        <p className="text-sm text-slate-600 mt-1">
          Ações priorizadas com base na situação atual da carteira
        </p>
      </CardHeader>
      <CardContent className="pt-5">
        <div className="space-y-3">
          {acoes.map((acao, idx) => {
            const IconComponent = iconMap[acao.icone] || AlertTriangle;
            
            return (
              <div
                key={idx}
                className="p-4 bg-gradient-to-r from-slate-50 to-slate-50/50 rounded-xl border border-slate-200 hover:border-slate-300 transition-all group"
              >
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    acao.prioridade === 'Urgente' ? 'bg-red-100' :
                    acao.prioridade === 'Alta' ? 'bg-orange-100' :
                    acao.prioridade === 'Média' ? 'bg-yellow-100' :
                    'bg-blue-100'
                  }`}>
                    <IconComponent className={`w-5 h-5 ${
                      acao.prioridade === 'Urgente' ? 'text-red-600' :
                      acao.prioridade === 'Alta' ? 'text-orange-600' :
                      acao.prioridade === 'Média' ? 'text-yellow-600' :
                      'text-blue-600'
                    }`} />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Badge className={`${prioridadeColors[acao.prioridade]} text-xs px-2 py-0.5`}>
                        {acao.prioridade}
                      </Badge>
                      {acao.categoria && (
                        <span className="text-xs text-slate-500 font-medium">
                          {acao.categoria}
                        </span>
                      )}
                    </div>
                    
                    <p className="font-semibold text-slate-900 mb-1">
                      {acao.titulo}
                    </p>
                    
                    <p className="text-sm text-slate-600 mb-3">
                      {acao.descricao}
                    </p>
                    
                    {acao.detalhes && (
                      <div className="flex flex-wrap gap-2 mb-3 text-xs">
                        {acao.detalhes.map((detalhe, i) => (
                          <span key={i} className="px-2 py-1 bg-white rounded border border-slate-200 text-slate-700">
                            {detalhe}
                          </span>
                        ))}
                      </div>
                    )}
                    
                    {acao.acoes && acao.acoes.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {acao.acoes.map((botao, i) => (
                          botao.url ? (
                            <Link key={i} to={botao.url}>
                              <Button
                                size="sm"
                                variant={i === 0 ? 'default' : 'outline'}
                                className={i === 0 ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700' : ''}
                              >
                                {botao.label}
                                <ArrowRight className="w-3 h-3 ml-1" />
                              </Button>
                            </Link>
                          ) : (
                            <Button
                              key={i}
                              size="sm"
                              variant={i === 0 ? 'default' : 'outline'}
                              onClick={botao.onClick}
                              className={i === 0 ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700' : ''}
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
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}