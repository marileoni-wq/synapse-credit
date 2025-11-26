import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, Shield } from 'lucide-react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import DetalhesAnaliseRisco from "./DetalhesAnaliseRisco";

export default function AnalisePreditiva({ cedentes, sacados, interacoes, titulos }) {
  const [cedenteDetalhes, setCedenteDetalhes] = React.useState(null);
  const [modalAberto, setModalAberto] = React.useState(false);

  // Calcular score de risco por cedente - filtrar cedentes válidos
  const cedentesComRisco = React.useMemo(() => cedentes.filter(c => c && c.id && c.nome).map(cedente => {
    const sacadosCedente = sacados.filter(s => s.cedente_id === cedente.id);
    const titulosCedente = titulos.filter(t => t.cedente_id === cedente.id);
    const interacoesCedente = interacoes.filter(i => i.cedente_id === cedente.id);
    
    // Últimos 30 dias
    const diasAtras = 30;
    const dataLimite = new Date(Date.now() - diasAtras * 24 * 60 * 60 * 1000);
    const interacoesRecentes = interacoesCedente.filter(i => new Date(i.created_date) >= dataLimite);
    
    // Fatores de risco REFINADOS
    let scoreRisco = 0;
    
    // 1. Limite Bloqueado ou Esgotado (0-30 pontos) - PRIORIDADE MÁXIMA
    const percLimite = cedente.percentual_limite_utilizado || 0;
    if (cedente.limite_bloqueado || percLimite >= 100) {
      scoreRisco += 30;
    } else if (percLimite >= 95) {
      scoreRisco += 25;
    } else if (percLimite >= 85) {
      scoreRisco += 15;
    }
    
    // 2. Health Score (0-25 pontos)
    if (cedente.health_cedente === 'Crítico') scoreRisco += 25;
    else if (cedente.health_cedente === 'Atenção') scoreRisco += 12;
    
    // 3. Sacados Críticos com regra correta (0-25 pontos)
    const sacadosCriticos = sacadosCedente.filter(sacado => {
      const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
      const interacoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
      return interacoesCriticas > 2 || sacado.flag_sacado_critico || sacado.health_sacado === 'Crítico';
    }).length;
    
    const percSacadosCriticos = sacadosCedente.length > 0 
      ? (sacadosCriticos / sacadosCedente.length) * 100 
      : 0;
    
    if (percSacadosCriticos >= 40) scoreRisco += 25;
    else if (percSacadosCriticos >= 25) scoreRisco += 20;
    else if (percSacadosCriticos >= 15) scoreRisco += 10;
    
    // 4. Índice de Atrito (0-15 pontos)
    const atrito = cedente.media_indice_atrito || 0;
    if (atrito >= 70) scoreRisco += 15;
    else if (atrito >= 50) scoreRisco += 10;
    else if (atrito >= 30) scoreRisco += 5;
    
    // 5. Interações Críticas Recentes (0-10 pontos)
    const interacoesCriticas = interacoesRecentes.filter(i => i.e_critica).length;
    if (interacoesCriticas >= 5) scoreRisco += 10;
    else if (interacoesCriticas >= 3) scoreRisco += 7;
    else if (interacoesCriticas >= 1) scoreRisco += 3;
    
    // 6. Títulos em Atraso (0-10 pontos)
    const titulosAtrasados = titulosCedente.filter(t => t.status === 'Em Atraso').length;
    const titulosTotal = titulosCedente.length || 1;
    const taxaAtraso = (titulosAtrasados / titulosTotal) * 100;
    if (taxaAtraso >= 30) scoreRisco += 10;
    else if (taxaAtraso >= 15) scoreRisco += 7;
    else if (taxaAtraso >= 5) scoreRisco += 3;
    
    // 7. Conflitos recorrentes (0-5 pontos)
    const conflitos = cedente.conflitos_totais || 0;
    const ratioConflito = cedente.interacoes_totais > 0 
      ? conflitos / cedente.interacoes_totais 
      : 0;
    if (ratioConflito >= 0.3) scoreRisco += 5;
    else if (ratioConflito >= 0.15) scoreRisco += 3;
    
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
      percSacadosCriticos: percSacadosCriticos.toFixed(0),
    };
  }), [cedentes, sacados, interacoes, titulos]);

  // Top 5 em risco - só mostra cedentes com score de risco > 0 e que existem
  const top5Risco = React.useMemo(() => cedentesComRisco
    .filter(c => c.id && c.nome && parseInt(c.scoreRisco) > 0)
    .sort((a, b) => b.scoreRisco - a.scoreRisco)
    .slice(0, 5), [cedentesComRisco]);

  // Cedentes melhorando - só mostra cedentes que existem
  const melhorando = React.useMemo(() => cedentesComRisco
    .filter(c => c.id && c.nome && c.tendencia === 'descendo' && parseInt(c.scoreRisco) < 50 && parseInt(c.scoreRisco) > 0)
    .slice(0, 3), [cedentesComRisco]);

  const handleCardClick = (e, cedente) => {
    e.preventDefault();
    e.stopPropagation();
    setCedenteDetalhes(cedente);
    setModalAberto(true);
  };

  return (
    <>
      <Card className="border border-slate-200 shadow-sm bg-white">
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-base">Análise Preditiva</h3>
              <p className="text-xs text-slate-500">Cedentes com maior probabilidade de problemas</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            {/* Alto Risco */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                <h4 className="text-sm font-medium text-slate-700">Alto Risco</h4>
              </div>
              <div className="space-y-2">
                {top5Risco.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-xs text-slate-400">Nenhum cedente em risco identificado</p>
                  </div>
                ) : top5Risco.slice(0, 3).map((cedente) => (
                  <div
                    key={cedente.id}
                    onClick={(e) => handleCardClick(e, cedente)}
                    className="p-3 border border-slate-200 rounded-lg hover:border-red-300 hover:bg-red-50/30 transition-all cursor-pointer group"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="font-medium text-slate-900 text-sm truncate flex-1 group-hover:text-red-700">
                        {cedente.nome}
                      </p>
                      <Badge variant="outline" className={
                        cedente.scoreRisco >= 70 ? 'border-red-300 text-red-700 text-xs' :
                        'border-amber-300 text-amber-700 text-xs'
                      }>
                        {cedente.scoreRisco}/100
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {cedente.tendencia === 'subindo' && (
                        <Badge className="bg-red-100 text-red-700 text-xs px-2 py-0">↑ Agravando</Badge>
                      )}
                      {(cedente.limite_bloqueado || (cedente.percentual_limite_utilizado || 0) >= 100) && (
                        <Badge className="bg-purple-100 text-purple-700 text-xs px-2 py-0">🔒 Bloqueado</Badge>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs mt-2 pt-2 border-t border-slate-100">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Int. críticas (30d):</span>
                        <span className="font-medium text-slate-900">{cedente.interacoesCriticas}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Títulos atrasados:</span>
                        <span className="font-medium text-slate-900">{cedente.titulosAtrasados}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Atrito:</span>
                        <span className="font-medium text-slate-900">{(cedente.media_indice_atrito || 0).toFixed(0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Sacados críticos:</span>
                        <span className="font-medium text-slate-900">{cedente.percSacadosCriticos}%</span>
                      </div>
                    </div>
                    <p className="text-xs text-red-600 mt-2 group-hover:underline">
                      Clique para análise detalhada →
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Melhorando */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                <h4 className="text-sm font-medium text-slate-700">Em Melhoria</h4>
              </div>
              {melhorando.length > 0 ? (
                <div className="space-y-2">
                  {melhorando.map((cedente) => (
                    <Link
                      key={cedente.id}
                      to={`${createPageUrl('DetalhesCedente')}?id=${cedente.id}`}
                      className="block p-3 border border-green-200 bg-green-50/50 rounded-lg hover:bg-green-50 hover:border-green-300 transition-all"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 text-sm truncate">{cedente.nome}</p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <Badge className="bg-green-100 text-green-700 text-xs px-2 py-0">
                              ↓ Risco diminuindo
                            </Badge>
                            <span className="text-xs text-slate-600">Score: {cedente.scoreRisco}</span>
                          </div>
                        </div>
                        <Shield className="w-4 h-4 text-green-600 flex-shrink-0" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <p className="text-xs text-slate-400">Nenhum em tendência de melhoria</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <DetalhesAnaliseRisco
        cedente={cedenteDetalhes}
        sacados={sacados}
        interacoes={interacoes}
        titulos={titulos}
        open={modalAberto}
        onClose={() => {
          setModalAberto(false);
          setCedenteDetalhes(null);
        }}
      />
    </>
  );
}