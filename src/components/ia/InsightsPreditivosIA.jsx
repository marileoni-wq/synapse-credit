import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, TrendingUp, AlertTriangle, Target, Loader2, RefreshCw, Clock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

export default function InsightsPreditivosIA({ contexto, tipoAnalise, dados, filtros = {} }) {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dataAtualizacao, setDataAtualizacao] = useState(null);
  const [podeAtualizar, setPodeAtualizar] = useState(true);

  const gerarHashFiltros = (filtros) => {
    const str = JSON.stringify(filtros);
    return btoa(str).substring(0, 32);
  };

  const verificarInsightExistente = async () => {
    const hoje = new Date().toISOString().split('T')[0];
    const hashFiltros = gerarHashFiltros(filtros);

    const insightsExistentes = await base44.entities.InsightIA.filter({
      data_insight: hoje,
      tipo_analise: tipoAnalise,
      hash_filtros: hashFiltros
    });

    if (insightsExistentes.length > 0) {
      const ultimo = insightsExistentes[0];
      setInsights(ultimo.insights_json);
      setDataAtualizacao(ultimo.created_date);
      setPodeAtualizar(false);
      return true;
    }
    return false;
  };

  const gerarInsights = async () => {
    if (!podeAtualizar) {
      toast.info("Os insights já foram gerados hoje para estes filtros. Volte amanhã.");
      return;
    }

    setLoading(true);
    try {
      const prompt = construirPrompt(tipoAnalise, dados, contexto);

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            acao_prioritaria: {
              type: "object",
              properties: {
                titulo: { type: "string" },
                motivo: { type: "string" }
              }
            },
            tendencias: {
              type: "array",
              items: { type: "string" },
              description: "2-3 tendências curtas e diretas - SEMPRE incluir análise de comportamento operacional (indicador futuro) mesmo se inadimplência estiver baixa"
            },
            riscos: {
              type: "array",
              items: { type: "string" },
              description: "2-3 riscos previstos - focar em early warnings, não apenas inadimplência"
            }
          }
        }
      });

      const hoje = new Date().toISOString().split('T')[0];
      const hashFiltros = gerarHashFiltros(filtros);

      await base44.entities.InsightIA.create({
        data_insight: hoje,
        tipo_analise: tipoAnalise,
        filtros_aplicados: filtros,
        insights_json: response,
        hash_filtros: hashFiltros
      });

      setInsights(response);
      setDataAtualizacao(new Date().toISOString());
      setPodeAtualizar(false);
      toast.success("Insights gerados com sucesso!");
    } catch (error) {
      toast.error("Erro ao gerar insights: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dados && Object.keys(dados).length > 0) {
      // Verificar se tem dados suficientes para análise
      const temDadosSuficientes = 
        (dados.resumo?.cedentes_total > 0) ||
        (dados.cedentes_risco?.length > 0) ||
        (dados.cedentes_expansao?.length > 0);
      
      if (temDadosSuficientes) {
        verificarInsightExistente().then(existe => {
          if (!existe) {
            gerarInsights();
          }
        });
      }
    }
  }, [JSON.stringify(filtros)]);

  const construirPrompt = (tipo, dados, ctx) => {
    return `
  Você é um consultor B2B especializado em crédito e relacionamento.

  **Contexto:** ${ctx}
  **Dados:**
  ${JSON.stringify(dados, null, 2)}

  **CRITICAL: Filosofia de Análise**
  - Inadimplência 0% NÃO elimina risco. É indicador ATRASADO (já aconteceu).
  - Foque em EARLY WARNINGS: comportamento operacional, interações críticas, concentração.
  - Esses são indicadores FUTUROS que preveem problemas antes da inadimplência aparecer.

  **Sistema de Score para Interações Críticas:**
  - 0-1 interação crítica = Baixo Risco (mencione isso positivamente)
  - 2-3 interações críticas = Médio Risco (atenção necessária)
  - 4+ interações críticas = Alto Risco (ação urgente)

  **Sistema de Concentração de Risco:**
  - Cedente com ≥20% da carteira = CRÍTICO (vermelho) - vulnerabilidade extrema
  - Cedente com 10-20% da carteira = ATENÇÃO (amarelo) - concentração elevada
  - Cedente com <10% da carteira = SAUDÁVEL (verde) - carteira diversificada

  **Análise por Segmento Econômico:**
  - FABRICANTE: maior previsibilidade, mas vulnerável a problemas de produção/estoque
  - DISTRIBUIDOR: risco intermediário, atenção ao giro de estoque e repasse
  - SERVIÇO: maior sensibilidade a cancelamentos de notas e qualidade percebida
  - Sempre considere o segmento ao avaliar riscos e oportunidades

  **Forneça insights curtos e práticos:**

  1. **AÇÃO PRIORITÁRIA:** 
   - Título: 1 frase sobre o que fazer agora
   - Motivo: 1 frase explicando por quê
   Exemplo: "Revisar comportamento operacional do cedente X mesmo com inadimplência zero. Motivo: 5 interações críticas em 30 dias indicam degradação futura."

  2. **TENDÊNCIAS (2-3 bullets):** Padrões ou mudanças relevantes
   - Máximo 15 palavras por bullet
   - Linguagem simples e direta
   - SEMPRE analisar comportamento operacional, não só inadimplência

  3. **RISCOS (2-3 bullets):** O que pode acontecer se continuar assim
   - Máximo 15 palavras por bullet
   - Sempre com justificativa breve
   - Priorize early warnings (interações, concentração, atrito)

  **Regras:**
  - Sem jargões técnicos
  - Sempre específico (cite nomes, números, scores)
  - Foco em ação imediata e prevenção
  - Use os scores de interações críticas e concentração
  `;
  };

  if (loading && !insights) {
    return (
      <Card className="border border-slate-200 shadow-sm bg-white">
        <CardContent className="p-5 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-slate-600 mx-auto mb-2" />
          <p className="text-sm text-slate-600">Gerando insights...</p>
        </CardContent>
      </Card>
    );
  }

  if (!insights) return null;

  const formatarData = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Card className="border border-slate-200 shadow-sm bg-white">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-slate-700" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-base">Insights da IA</h3>
              <p className="text-xs text-slate-500">Análises preditivas geradas a partir dos dados mais recentes da carteira</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            {dataAtualizacao && (
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <Clock className="w-3 h-3" />
                <span>Atualizado em: {formatarData(dataAtualizacao)}</span>
              </div>
            )}
            <Button
              onClick={gerarInsights}
              disabled={loading || !podeAtualizar}
              size="sm"
              variant="outline"
              className="text-xs"
            >
              <RefreshCw className={`w-3 h-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
              {podeAtualizar ? 'Atualizar' : 'Atualizado hoje'}
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          {insights.acao_prioritaria && (
            <div className="p-4 bg-indigo-50 border-l-4 border-indigo-500 rounded">
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold text-sm text-indigo-900">Ação Prioritária</span>
              </div>
              <p className="text-sm text-slate-900 font-medium mb-1">{insights.acao_prioritaria.titulo}</p>
              <p className="text-xs text-slate-600"><strong>Motivo:</strong> {insights.acao_prioritaria.motivo}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {insights.tendencias && insights.tendencias.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  <h4 className="font-semibold text-sm text-slate-900">Tendências Identificadas</h4>
                </div>
                <ul className="space-y-2">
                  {insights.tendencias.map((t, idx) => (
                    <li key={idx} className="text-sm text-slate-700 flex items-start gap-2">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {insights.riscos && insights.riscos.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                  <h4 className="font-semibold text-sm text-slate-900">Riscos Previstos</h4>
                </div>
                <ul className="space-y-2">
                  {insights.riscos.map((r, idx) => (
                    <li key={idx} className="text-sm text-slate-700 flex items-start gap-2">
                      <span className="text-red-600 font-bold mt-0.5">•</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}