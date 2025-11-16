
import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, Shield } from 'lucide-react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import DetalhesAnaliseRisco from "./DetalhesAnaliseRisco";

export default function AnalisePreditiva({ cedentes, sacados, interacoes, titulos }) {
  const [cedenteDetalhes, setCedenteDetalhes] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);

  // Calcular score de risco por cedente
  const cedentesComRisco = cedentes.map(cedente => {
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
  });

  // Top 5 em risco
  const top5Risco = cedentesComRisco
    .sort((a, b) => b.scoreRisco - a.scoreRisco)
    .slice(0, 5);

  // Cedentes melhorando
  const melhorando = cedentesComRisco
    .filter(c => c.tendencia === 'descendo' && c.scoreRisco < 50)
    .slice(0, 3);

  const handleCardClick = (e, cedente) => {
    e.preventDefault();
    e.stopPropagation();
    setCedenteDetalhes(cedente);
    setModalAberto(true);
  };

  return (
    <>
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Alto Risco */}
        <Card className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
          <CardHeader className="border-b border-slate-800 pb-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5" />
              <div>
                <CardTitle className="text-lg font-bold text-slate-50">
                  Análise Preditiva: Alto Risco
                </CardTitle>
                <p className="text-sm text-slate-400 mt-1">
                  Cedentes com maior probabilidade de problemas
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-3">
              {top5Risco.map((cedente) => (
                <div
                  key={cedente.id}
                  onClick={(e) => handleCardClick(e, cedente)}
                  className="block p-4 border border-slate-800 rounded-lg hover:bg-slate-800/50 hover:border-blue-600 transition-all duration-200 cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-100 truncate group-hover:text-blue-400 transition-colors">
                        {cedente.nome}
                      </p>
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
                        {(cedente.limite_bloqueado || (cedente.percentual_limite_utilizado || 0) >= 100) && (
                          <Badge className="bg-purple-100 text-purple-800 border-purple-300">
                            🔒 Bloqueado
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs mt-2">
                    <div>
                      <span className="text-slate-500">Interações críticas (30d):</span>
                      <span className="ml-1 font-semibold text-red-400">{cedente.interacoesCriticas}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Títulos atrasados:</span>
                      <span className="ml-1 font-semibold text-red-400">{cedente.titulosAtrasados}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Atrito:</span>
                      <span className="ml-1 font-semibold text-amber-400">{(cedente.media_indice_atrito || 0).toFixed(0)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Sacados críticos:</span>
                      <span className="ml-1 font-semibold text-red-400">{cedente.percSacadosCriticos}%</span>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-800">
                    <p className="text-xs text-blue-400 font-medium group-hover:underline">
                      Clique para ver análise detalhada e ações recomendadas →
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Melhorando */}
        <Card className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
          <CardHeader className="border-b border-slate-800 pb-4">
            <div className="flex items-start gap-3">
              <TrendingUp className="w-5 h-5 text-green-400 mt-0.5" />
              <div>
                <CardTitle className="text-lg font-bold text-slate-50">
                  Cedentes em Melhoria
                </CardTitle>
                <p className="text-sm text-slate-400 mt-1">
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
                    className="block p-4 border border-green-900/50 bg-green-950/30 rounded-lg hover:bg-green-950/50 hover:border-green-800 transition-all duration-200"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-100 truncate">{cedente.nome}</p>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <Badge className="bg-green-100 text-green-800">
                            ↓ Risco diminuindo
                          </Badge>
                          <Badge variant="outline" className="text-xs border-slate-700 text-slate-400">
                            Score: {cedente.scoreRisco}
                          </Badge>
                        </div>
                      </div>
                      <Shield className="w-5 h-5 text-green-400 flex-shrink-0" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-slate-500">
                Nenhum cedente em tendência de melhoria identificado
              </div>
            )}
          </CardContent>
        </Card>
      </div>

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
