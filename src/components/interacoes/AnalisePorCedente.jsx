import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { TrendingUp, TrendingDown, AlertTriangle, Smile, Building2 } from 'lucide-react';

export default function AnalisePorCedente({ interacoes }) {
  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  // Agrupar interações por cedente
  const analises = cedentes.map(cedente => {
    const interacoesCedente = interacoes.filter(i => i.cedente_id === cedente.id);
    
    const total = interacoesCedente.length;
    const criticas = interacoesCedente.filter(i => i.e_critica).length;
    const positivas = interacoesCedente.filter(i => i.e_positiva).length;
    const tensas = interacoesCedente.filter(i => i.clima === 'Tenso' || i.clima === 'Crítico').length;
    const pesoAtritorioTotal = interacoesCedente.reduce((sum, i) => sum + (i.peso_atrito || 0), 0);
    const pesoAtritorioMedio = total > 0 ? pesoAtritorioTotal / total : 0;

    // Últimos 30 dias
    const hoje = new Date();
    const treintaDiasAtras = new Date(hoje.getTime() - 30 * 24 * 60 * 60 * 1000);
    const recentesCount = interacoesCedente.filter(i => 
      new Date(i.created_date) >= treintaDiasAtras
    ).length;

    return {
      cedente,
      total,
      criticas,
      positivas,
      tensas,
      pesoAtritorioMedio,
      recentes: recentesCount,
      score: calcularScore(criticas, positivas, tensas, total, pesoAtritorioMedio),
    };
  }).filter(a => a.total > 0) // Apenas cedentes com interações
    .sort((a, b) => b.score - a.score); // Ordenar por criticidade (score negativo = pior)

  const calcularScore = (criticas, positivas, tensas, total, pesoMedio) => {
    // Score negativo = problemático, positivo = bom
    let score = 0;
    score -= criticas * 5;
    score -= tensas * 2;
    score += positivas * 3;
    score -= pesoMedio * 2;
    return score;
  };

  const top5Criticos = analises.slice(0, 5);
  const top5Positivos = [...analises].reverse().slice(0, 5);

  return (
    <div className="grid md:grid-cols-2 gap-6">
      {/* Cedentes mais críticos */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <CardTitle className="text-lg font-bold text-slate-900">
              Cedentes com Relacionamento Mais Crítico
            </CardTitle>
          </div>
          <p className="text-sm text-slate-600 mt-1">Baseado em interações registradas</p>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="space-y-3">
            {top5Criticos.map((analise) => (
              <Link
                key={analise.cedente.id}
                to={`${createPageUrl('DetalhesCedente')}?id=${analise.cedente.id}`}
                className="block p-3 border border-slate-200 rounded-lg hover:shadow-md hover:border-slate-300 transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    <Building2 className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{analise.cedente.nome}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge className="bg-red-100 text-red-800 text-xs">
                          {analise.criticas} críticas
                        </Badge>
                        <Badge className="bg-amber-100 text-amber-800 text-xs">
                          {analise.tensas} tensas
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {analise.total} total | {analise.recentes} últimos 30d
                        </span>
                      </div>
                    </div>
                  </div>
                  <TrendingDown className="w-5 h-5 text-red-500 flex-shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Cedentes mais positivos */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Smile className="w-5 h-5 text-green-500" />
            <CardTitle className="text-lg font-bold text-slate-900">
              Cedentes com Relacionamento Mais Positivo
            </CardTitle>
          </div>
          <p className="text-sm text-slate-600 mt-1">Baseado em interações registradas</p>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="space-y-3">
            {top5Positivos.map((analise) => (
              <Link
                key={analise.cedente.id}
                to={`${createPageUrl('DetalhesCedente')}?id=${analise.cedente.id}`}
                className="block p-3 border border-slate-200 rounded-lg hover:shadow-md hover:border-slate-300 transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    <Building2 className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{analise.cedente.nome}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge className="bg-green-100 text-green-800 text-xs">
                          {analise.positivas} positivas
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {analise.total} total | {analise.recentes} últimos 30d
                        </span>
                      </div>
                    </div>
                  </div>
                  <TrendingUp className="w-5 h-5 text-green-500 flex-shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}