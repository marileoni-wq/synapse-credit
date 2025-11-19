import React, { useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Award, AlertCircle } from "lucide-react";
import { formatarValor } from "@/components/utils/formatters";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { calcularScorePerformance } from "@/components/utils/metricasUnificadas";
import AcoesRecomendadas from "@/components/dashboard/AcoesRecomendadas";
import InsightsPreditivosIA from "@/components/ia/InsightsPreditivosIA";
import { createPageUrl } from "@/utils";
import { formatarValor } from "@/components/utils/formatters";

export default function RelatorioPerformance({ cedentes, sacados, titulos, interacoes, filtros }) {
  const cedentesFiltrados = useMemo(() => {
    if (filtros.cedenteFilter === 'todos') return cedentes;
    return cedentes.filter(c => c.id === filtros.cedenteFilter);
  }, [cedentes, filtros]);

  const rankingCedentes = useMemo(() => {
    return cedentesFiltrados
      .map(c => {
        const sacadosCedente = sacados.filter(s => s.cedente_id === c.id);
        const titulosCedente = titulos.filter(t => t.cedente_id === c.id);
        const interacoesCedente = interacoes.filter(i => i.cedente_id === c.id);

        const valorTotal = titulosCedente.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
        const valorAberto = titulosCedente
          .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
          .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
        
        const titulosAtrasados = titulosCedente.filter(t => t.status === 'Em Atraso').length;
        const taxaInadimplencia = titulosCedente.length > 0 ? (titulosAtrasados / titulosCedente.length) * 100 : 0;

        const interacoesCriticas = interacoesCedente.filter(i => i.e_critica).length;
        const interacoesPositivas = interacoesCedente.filter(i => i.e_positiva).length;

        // Score unificado
        const scorePerformance = calcularScorePerformance(c, sacadosCedente, titulosCedente, interacoesCedente);

        return {
          id: c.id,
          nome: c.nome,
          valorTotal,
          valorAberto,
          taxaInadimplencia,
          atrito: c.media_indice_atrito || 0,
          sacadosCriticos: (c.percentual_sacados_criticos || 0),
          interacoesCriticas,
          interacoesPositivas,
          scorePerformance,
          health: c.health_cedente,
          limiteBloqueado: c.limite_bloqueado,
        };
      })
      .sort((a, b) => b.scorePerformance - a.scorePerformance);
  }, [cedentesFiltrados, sacados, titulos, interacoes]);

  const topPerformers = rankingCedentes.slice(0, 5);
  const bottomPerformers = rankingCedentes.slice(-5).reverse();

  const scoreTotal = rankingCedentes.reduce((sum, c) => sum + c.scorePerformance, 0);
  const mediaScore = rankingCedentes.length > 0
    ? scoreTotal / rankingCedentes.length
    : 0;

  const dadosParaIA = useMemo(() => ({
    score_medio: mediaScore,
    alto_desempenho: rankingCedentes.filter(c => c.scorePerformance >= 70).length,
    baixo_desempenho: rankingCedentes.filter(c => c.scorePerformance < 50).length,
    top_5: topPerformers.map(c => ({
      nome: c.nome,
      score: c.scorePerformance.toFixed(0),
      valor_aberto: c.valorAberto
    })),
    bottom_5: bottomPerformers.map(c => ({
      nome: c.nome,
      score: c.scorePerformance.toFixed(0),
      problemas: [
        c.limiteBloqueado && "Limite bloqueado",
        c.health === "Crítico" && "Health crítico",
        (c.sacadosCriticos || 0) > 30 && "Muitos sacados críticos"
      ].filter(Boolean)
    }))
  }), [mediaScore, rankingCedentes, topPerformers, bottomPerformers]);

  const acoesPerformance = useMemo(() => {
    const acoes = [];

    // Cedentes com baixa performance
    const cedentesAbaixo50 = rankingCedentes.filter(c => c.scorePerformance < 50);
    if (cedentesAbaixo50.length > 0) {
      acoes.push({
        prioridade: 'Alta',
        categoria: 'Performance',
        icone: 'alerta',
        titulo: `${cedentesAbaixo50.length} cedente(s) com score abaixo de 50`,
        descricao: 'Performance crítica. Estes cedentes precisam de intervenção urgente para evitar deterioração do relacionamento.',
        detalhes: cedentesAbaixo50.slice(0, 3).map(c => c.nome),
        acoes: [
          { label: 'Ver Detalhes', url: createPageUrl('Cedentes') },
          { label: 'Agendar Reunião', url: createPageUrl('NovaInteracao') }
        ]
      });
    }

    // Cedentes com limites bloqueados
    const cedentesBloqueados = rankingCedentes.filter(c => c.limiteBloqueado);
    if (cedentesBloqueados.length > 0) {
      acoes.push({
        prioridade: 'Urgente',
        categoria: 'Crédito',
        icone: 'alerta',
        titulo: `${cedentesBloqueados.length} cedente(s) bloqueado(s)`,
        descricao: 'Limites bloqueados impedem novas operações. Revisar situação e desbloquear se possível.',
        acoes: [
          { label: 'Revisar Limites', url: createPageUrl('Cedentes') }
        ]
      });
    }

    // Top performers - oportunidade de expansão
    const topPerformers = rankingCedentes.filter(c => c.scorePerformance >= 80 && c.health === 'Saudável');
    if (topPerformers.length > 0) {
      acoes.push({
        prioridade: 'Baixa',
        categoria: 'Oportunidade',
        icone: 'oportunidade',
        titulo: `${topPerformers.length} cedente(s) com excelente performance`,
        descricao: 'Cedentes saudáveis e com ótimo score. Considerar aumento de limite ou oferta de condições diferenciadas.',
        detalhes: topPerformers.slice(0, 3).map(c => `${c.nome}: ${c.scorePerformance.toFixed(0)}`),
        acoes: [
          { label: 'Ver Top Performers', url: createPageUrl('Cedentes') }
        ]
      });
    }

    // Interações críticas
    const cedentesComInteracoesCriticas = rankingCedentes.filter(c => c.interacoesCriticas > 3);
    if (cedentesComInteracoesCriticas.length > 0) {
      acoes.push({
        prioridade: 'Alta',
        categoria: 'Relacionamento',
        icone: 'contato',
        titulo: `${cedentesComInteracoesCriticas.length} cedente(s) com interações críticas`,
        descricao: 'Alto volume de interações críticas indica problemas no relacionamento.',
        acoes: [
          { label: 'Ver Interações', url: createPageUrl('ListaInteracoes') }
        ]
      });
    }

    return acoes.sort((a, b) => {
      const ordem = { 'Urgente': 0, 'Alta': 1, 'Média': 2, 'Baixa': 3 };
      return ordem[a.prioridade] - ordem[b.prioridade];
    });
  }, [rankingCedentes]);

  return (
    <div className="space-y-6">
      <InsightsPreditivosIA
        contexto="Relatório de Performance - Análise de desempenho individual dos cedentes"
        tipoAnalise="Performance de Cedentes"
        dados={dadosParaIA}
      />

      <AcoesRecomendadas acoes={acoesPerformance} titulo="Ações de Performance" />
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-600 to-green-700 text-white">
          <CardContent className="p-6">
            <Award className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-emerald-100 text-sm font-medium mb-1">Score Médio</p>
            <p className="text-4xl font-bold">{mediaScore.toFixed(0)}</p>
            <p className="text-emerald-100 text-xs mt-2">{rankingCedentes.length} cedentes analisados</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <CardContent className="p-6">
            <TrendingUp className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-blue-100 text-sm font-medium mb-1">Alta Performance</p>
            <p className="text-4xl font-bold">{rankingCedentes.filter(c => c.scorePerformance >= 70).length}</p>
            <p className="text-blue-100 text-xs mt-2">Score &gt; 70</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-600 to-red-700 text-white">
          <CardContent className="p-6">
            <TrendingDown className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-red-100 text-sm font-medium mb-1">Atenção Requerida</p>
            <p className="text-4xl font-bold">
              {rankingCedentes.filter(c => c.scorePerformance < 50).length}
            </p>
            <p className="text-red-100 text-xs mt-2">Score &lt; 50</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600" />
            Top 5 Cedentes - Melhor Performance
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topPerformers}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="nome" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Legend />
              <Bar dataKey="scorePerformance" fill="#10b981" name="Score Performance" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            Cedentes Requerendo Atenção
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={bottomPerformers}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="nome" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Legend />
              <Bar dataKey="scorePerformance" fill="#ef4444" name="Score Performance" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg">Detalhamento Completo</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-100/80">
                <tr>
                  <th className="text-left p-4 font-semibold text-slate-700">Cedente</th>
                  <th className="text-center p-4 font-semibold text-slate-700">Score</th>
                  <th className="text-center p-4 font-semibold text-slate-700">Health</th>
                  <th className="text-right p-4 font-semibold text-slate-700">Valor Aberto</th>
                  <th className="text-center p-4 font-semibold text-slate-700">Inadimpl.</th>
                  <th className="text-center p-4 font-semibold text-slate-700">Atrito</th>
                  <th className="text-center p-4 font-semibold text-slate-700">% Críticos</th>
                </tr>
              </thead>
              <tbody>
                {rankingCedentes.map((c, idx) => (
                  <tr key={c.id} className={`border-b border-slate-100 hover:bg-slate-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}`}>
                    <td className="p-4 font-semibold text-slate-900">
                      {c.nome}
                      {c.limiteBloqueado && <span className="ml-2 text-rose-600 text-xs">🔒</span>}
                    </td>
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                        c.scorePerformance >= 70 ? 'bg-emerald-100 text-emerald-700' :
                        c.scorePerformance >= 50 ? 'bg-amber-100 text-amber-700' :
                        'bg-rose-100 text-rose-700'
                      }`}>
                        {c.scorePerformance.toFixed(0)}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                        c.health === 'Saudável' ? 'bg-emerald-100 text-emerald-700' :
                        c.health === 'Atenção' ? 'bg-amber-100 text-amber-700' :
                        'bg-rose-100 text-rose-700'
                      }`}>
                        {c.health}
                      </span>
                    </td>
                    <td className="p-4 text-right font-bold text-slate-900">
                      {formatarValor(c.valorAberto)}
                    </td>
                    <td className="p-4 text-center text-slate-700">{c.taxaInadimplencia.toFixed(1)}%</td>
                    <td className="p-4 text-center text-slate-700">{c.atrito.toFixed(0)}</td>
                    <td className="p-4 text-center text-slate-700">{c.sacadosCriticos.toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}