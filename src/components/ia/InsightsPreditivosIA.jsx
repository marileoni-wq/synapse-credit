import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, TrendingUp, AlertTriangle, Target, Loader2, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

export default function InsightsPreditivosIA({ contexto, tipoAnalise, dados }) {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);

  const gerarInsights = async () => {
    setLoading(true);
    try {
      const prompt = construirPrompt(tipoAnalise, dados, contexto);
      
      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            tendencias: {
              type: "array",
              items: { type: "string" },
              description: "Principais tendências identificadas (máx 3)"
            },
            riscos_futuros: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  descricao: { type: "string" },
                  probabilidade: { type: "string", enum: ["Alta", "Média", "Baixa"] },
                  impacto: { type: "string" }
                }
              },
              description: "Riscos previstos (máx 3)"
            },
            oportunidades: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  descricao: { type: "string" },
                  potencial: { type: "string" },
                  acao_sugerida: { type: "string" }
                }
              },
              description: "Oportunidades de otimização (máx 3)"
            },
            recomendacao_principal: {
              type: "string",
              description: "A recomendação mais importante e acionável agora"
            },
            score_saude_geral: {
              type: "number",
              description: "Score de saúde geral de 0-100"
            }
          }
        }
      });

      setInsights(response);
      toast.success("Insights IA gerados com sucesso!");
    } catch (error) {
      toast.error("Erro ao gerar insights: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dados && Object.keys(dados).length > 0) {
      gerarInsights();
    }
  }, []);

  const construirPrompt = (tipo, dados, ctx) => {
    const baseContext = `
Você é um consultor sênior de crédito e relacionamento B2B especializado em análise preditiva.
Analise os seguintes dados de ${tipo} e forneça insights estratégicos:

**Contexto:**
${ctx || 'Análise geral da carteira de crédito'}

**Dados atuais:**
${JSON.stringify(dados, null, 2)}

**Instruções:**
1. Identifique até 3 tendências-chave (padrões emergentes, mudanças comportamentais)
2. Preveja até 3 riscos futuros com probabilidade e impacto
3. Sugira até 3 oportunidades de otimização com ações práticas
4. Forneça UMA recomendação principal ultra-acionável para hoje
5. Calcule um score de saúde geral (0-100)

Seja direto, específico e focado em ações concretas. Evite generalidades.
`;

    return baseContext;
  };

  if (loading && !insights) {
    return (
      <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-indigo-50">
        <CardContent className="p-6 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600 mx-auto mb-3" />
          <p className="text-sm text-purple-700 font-medium">IA analisando dados e gerando insights...</p>
        </CardContent>
      </Card>
    );
  }

  if (!insights) return null;

  const scoreColor = 
    insights.score_saude_geral >= 75 ? 'text-green-600' :
    insights.score_saude_geral >= 50 ? 'text-orange-600' : 'text-red-600';

  const probabilidadeColors = {
    'Alta': 'bg-red-100 text-red-700 border-red-300',
    'Média': 'bg-orange-100 text-orange-700 border-orange-300',
    'Baixa': 'bg-blue-100 text-blue-700 border-blue-300'
  };

  return (
    <div className="space-y-4">
      {/* Header com score */}
      <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
        <CardContent className="p-6 relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Insights Preditivos IA</h3>
                <p className="text-purple-100 text-sm">Análise avançada com padrões ocultos</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-purple-100 mb-1">Score de Saúde</p>
              <p className="text-4xl font-bold">{insights.score_saude_geral}</p>
              <Button
                onClick={gerarInsights}
                disabled={loading}
                size="sm"
                variant="ghost"
                className="text-white hover:bg-white/20 mt-2"
              >
                <RefreshCw className={`w-3 h-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recomendação Principal */}
      <Card className="border-2 border-indigo-200 shadow-lg bg-gradient-to-br from-indigo-50 to-purple-50">
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <Target className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Badge className="bg-indigo-600 text-white">Prioridade Máxima</Badge>
                <Badge variant="outline" className="border-purple-300 text-purple-700">
                  <Sparkles className="w-3 h-3 mr-1" />
                  IA
                </Badge>
              </div>
              <p className="text-slate-900 font-semibold text-base leading-relaxed">
                {insights.recomendacao_principal}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tendências */}
        <Card className="border-0 shadow-lg bg-white">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <h4 className="font-semibold text-slate-900">Tendências Identificadas</h4>
            </div>
            <div className="space-y-3">
              {insights.tendencias.map((t, idx) => (
                <div key={idx} className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg border border-blue-100">
                  <span className="text-blue-600 font-bold text-sm mt-0.5">{idx + 1}.</span>
                  <p className="text-sm text-slate-700 leading-relaxed">{t}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Riscos Futuros */}
        <Card className="border-0 shadow-lg bg-white">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <h4 className="font-semibold text-slate-900">Riscos Previstos</h4>
            </div>
            <div className="space-y-3">
              {insights.riscos_futuros.map((r, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <Badge className={probabilidadeColors[r.probabilidade]}>
                      {r.probabilidade} probabilidade
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-900 font-medium mb-1">{r.descricao}</p>
                  <p className="text-xs text-slate-600">Impacto: {r.impacto}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Oportunidades */}
      <Card className="border-0 shadow-lg bg-white">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Target className="w-5 h-5 text-green-600" />
            <h4 className="font-semibold text-slate-900">Oportunidades de Otimização</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {insights.oportunidades.map((o, idx) => (
              <div key={idx} className="p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="text-sm font-semibold text-slate-900 mb-2">{o.descricao}</p>
                <p className="text-xs text-green-700 mb-2">Potencial: {o.potencial}</p>
                <div className="pt-2 border-t border-green-200">
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold">Ação:</span> {o.acao_sugerida}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}