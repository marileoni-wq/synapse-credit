import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, Shield, Zap } from 'lucide-react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function AnalisePreditiva({ cedentes, sacados, interacoes, titulos }) {
  // Calcular score de risco por cedente
  const cedentesComRisco = cedentes.map(cedente => {
    const sacadosCedente = sacados.filter(s => s.cedente_id === cedente.id);
    const titulosCedente = titulos.filter(t => t.cedente_id === cedente.id);
    const interacoesCedente = interacoes.filter(i => i.cedente_id === cedente.id);
    
    // Últimos 30 dias
    const diasAtras = 30;
    const dataLimite = new Date(Date.now() - diasAtras * 24 * 60 * 60 * 1000);
    const interacoesRecentes = interacoesCedente.filter(i => new Date(i.created_date) >= dataLimite);
    
    // Fatores de risco
    let scoreRisco = 0;
    
    // 1. Health Score (0-30 pontos)
    if (cedente.health_cedente === 'Crítico') scoreRisco += 30;
    else if (cedente.health_cedente === 'Atenção') scoreRisco += 15;
    
    // 2. Índice de Atrito (0-25 pontos)
    scoreRisco += (cedente.media_indice_atrito || 0) * 0.25;
    
    // 3. Sacados Críticos (0-20 pontos)
    scoreRisco += (cedente.percentual_sacados_criticos || 0) * 0.2;
    
    // 4. Interações Críticas Recentes (0-15 pontos)
    const interacoesCriticas = interacoesRecentes.filter(i => i.e_critica).length;
    scoreRisco += interacoesCriticas * 5;
    
    // 5. Títulos em Atraso (0-10 pontos)
    const titulosAtrasados = titulosCedente.filter(t => t.status === 'Em Atraso').length;
    const titulosTotal = titulosCedente.length || 1;
    scoreRisco += (titulosAtrasados / titulosTotal) * 10;
    
    scoreRisco = Math.min(100, scoreRisco);
    
    // Tendência (comparar últimos 30 vs 30-60 dias)
    const dataLimite60 = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const interacoes30_60 = interacoesCedente.filter(i => {
      const data = new Date(i.created_date);
      return data >= dataLimite60 && data < dataLimite;
    });
    
    const criticas30 = interacoesRecentes.filter(i => i.e_critica).length;
    const criticas30_60 = interacoes30_60.filter(i => i.e_critica).length;
    const tendencia = criticas30 > criticas30_60 ? 'subindo' : criticas30 < criticas30_60 ? 'descendo' : 'estavel';
    
    return {
      ...cedente,
      scoreRisco: scoreRisco.toFixed(0),
      tendencia,
      interacoesCriticas,
      titulosAtrasados,
    };
  });

  // Top 5 em risco
  const top5Risco = cedentesComRisco
    .sort((a, b) => b.scoreRisco - a.scoreRisco)
    .slice(0, 5);

  // Cedentes melhorando
  const melhorando = cedentesComRisco
    .filter(c => c.tendencia === 'descendo' && c.scoreRisco < 50)
    .slice(0, 3);

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Alto Risco */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5" />
            <div>
              <CardTitle className="text-lg font-bold text-slate-900">
                Análise Preditiva: Alto Risco
              </CardTitle>
              <p className="text-sm text-slate-600 mt-1">
                Cedentes com maior probabilidade de problemas
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="space-y-3">
            {top5Risco.map((cedente) => (
              <Link
                key={cedente.id}
                to={`${createPageUrl('DetalhesCedente')}?id=${cedente.id}`}
                className="block p-4 border border-slate-200 rounded-lg hover:shadow-md hover:border-slate-300 transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{cedente.nome}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap text-xs">
                      <Badge className={
                        cedente.scoreRisco >= 70 ? 'bg-red-100 text-red-800' :
                        cedente.scoreRisco >= 40 ? 'bg-amber-100 text-amber-800' :
                        'bg-blue-100 text-blue-800'
                      }>
                        Risco: {cedente.scoreRisco}/100
                      </Badge>
                      {cedente.tendencia === 'subindo' && (
                        <Badge className="bg-red-100 text-red-800">
                          ↑ Agravando
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs mt-2">
                  <div>
                    <span className="text-slate-500">Interações críticas (30d):</span>
                    <span className="ml-1 font-semibold text-red-600">{cedente.interacoesCriticas}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Títulos atrasados:</span>
                    <span className="ml-1 font-semibold text-red-600">{cedente.titulosAtrasados}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Melhorando */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <TrendingUp className="w-5 h-5 text-green-500 mt-0.5" />
            <div>
              <CardTitle className="text-lg font-bold text-slate-900">
                Cedentes em Melhoria
              </CardTitle>
              <p className="text-sm text-slate-600 mt-1">
                Tendência positiva nos últimos 30 dias
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {melhorando.length > 0 ? (
            <div className="space-y-3">
              {melhorando.map((cedente) => (
                <Link
                  key={cedente.id}
                  to={`${createPageUrl('DetalhesCedente')}?id=${cedente.id}`}
                  className="block p-4 border border-green-200 bg-green-50 rounded-lg hover:shadow-md transition-all duration-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{cedente.nome}</p>
                      <Badge className="bg-green-100 text-green-800 mt-2">
                        ↓ Risco diminuindo
                      </Badge>
                    </div>
                    <Shield className="w-5 h-5 text-green-600 flex-shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-slate-400">
              Nenhum cedente em tendência de melhoria identificado
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}