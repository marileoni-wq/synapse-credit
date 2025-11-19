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
Você é um consultor sênior de crédito e relacionamento B2B especializado em análise preditiva e inteligência de carteira.

**Contexto:** ${ctx || 'Análise geral da carteira de crédito'}
**Dados atuais:**
${JSON.stringify(dados, null, 2)}

**SUA MISSÃO:**
Transforme dados operacionais em insights FÁCEIS DE ENTENDER e AÇÕES PRÁTICAS.

**DIRETRIZES DE COMUNICAÇÃO:**
✅ Use linguagem simples e direta (sem tecnicismos)
✅ Identifique padrões que não são óbvios à primeira vista
✅ Antecipe riscos com base no comportamento da carteira
✅ Explique cada insight com 1-2 frases de justificativa
✅ Sugira ajustes operacionais, financeiros ou de relacionamento
✅ Toda recomendação deve ser ACIONÁVEL AGORA

**O QUE VOCÊ DEVE ENTREGAR:**

1. **TENDÊNCIAS (máx 3):** Identifique mudanças graduais, padrões repetidos ou desvios inesperados.
   Exemplos:
   - "O volume emitido por [cedente X] caiu pela terceira semana seguida — pode indicar retração ou risco operacional."
   - "Sacados que historicamente pagavam em 5 dias estão atrasando entre 8-12 dias. Sinal inicial de mudança."
   - "Aumento de interações críticas nos últimos 15 dias indica que a equipe está lidando com mais situações delicadas."

2. **RISCOS FUTUROS (máx 3):** Gere previsões tipo "se continuar assim, o risco tende a...":
   - Sempre inclua: probabilidade (Alta/Média/Baixa), descrição do risco, e impacto esperado
   - Exemplo: "Se o atraso do cedente [X] continuar, ele pode migrar de 'Atenção' para 'Crítico' nos próximos 10 dias."

3. **OPORTUNIDADES (máx 3):** Sugira ações práticas e específicas:
   - Cada oportunidade deve ter: descrição, potencial de impacto, e ação sugerida
   - Exemplo: "Entrar em contato com sacado [Z] antes do próximo vencimento para garantir pagamento em dia."
   - NADA de frases genéricas. NADA de jargões vazios.

4. **RECOMENDAÇÃO PRINCIPAL (1 única):** A ação mais importante e acionável AGORA.
   - Estrutura: frase curta → explicação → ação clara
   - Exemplo: "Reavaliar limite do cedente [Y] por causa da oscilação no volume emitido nos últimos 30 dias."

5. **SCORE DE SAÚDE GERAL (0-100):** Baseado nos dados atuais, qual o nível de saúde da carteira?

**LEMBRE-SE:**
- Sempre específico (cite nomes, números, prazos)
- Sempre com porquê (justifique cada insight)
- Sempre acionável (próximo passo claro)
- Foco no entendimento imediato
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
      {/* Header com score - MAIS DESTAQUE */}
      <Card className="border-0 shadow-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 text-white overflow-hidden relative animate-in fade-in duration-500">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -mr-48 -mt-48 animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full -ml-32 -mb-32"></div>
        <CardContent className="p-8 relative z-10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center animate-bounce">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-2xl md:text-3xl font-bold mb-1 flex items-center gap-2">
                  Análise Inteligente IA
                  <Badge className="bg-white/20 text-white border-white/40 text-xs animate-pulse">
                    Ao Vivo
                  </Badge>
                </h3>
                <p className="text-purple-100">Insights preditivos e padrões ocultos revelados agora</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-center">
                <p className="text-sm text-purple-100 mb-1">Score de Saúde Geral</p>
                <div className={`text-5xl md:text-6xl font-black ${
                  insights.score_saude_geral >= 75 ? 'text-green-300' :
                  insights.score_saude_geral >= 50 ? 'text-yellow-300' : 'text-red-300'
                } drop-shadow-lg`}>
                  {insights.score_saude_geral}
                </div>
                <div className="w-full bg-white/20 rounded-full h-2 mt-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-1000 ${
                      insights.score_saude_geral >= 75 ? 'bg-green-300' :
                      insights.score_saude_geral >= 50 ? 'bg-yellow-300' : 'bg-red-300'
                    }`}
                    style={{ width: `${insights.score_saude_geral}%` }}
                  ></div>
                </div>
              </div>
              <Button
                onClick={gerarInsights}
                disabled={loading}
                size="lg"
                className="bg-white/20 hover:bg-white/30 text-white border-white/40 border backdrop-blur-sm"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Atualizar IA
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recomendação Principal - ULTRA DESTAQUE */}
      <Card className="border-4 border-indigo-400 shadow-2xl bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 relative overflow-hidden animate-in slide-in-from-bottom duration-700">
        <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-indigo-600 to-purple-600"></div>
        <CardContent className="p-6 md:p-8">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg animate-pulse">
              <Target className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <Badge className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm px-4 py-1.5 font-bold shadow-lg">
                  🎯 AÇÃO PRIORITÁRIA
                </Badge>
                <Badge variant="outline" className="border-purple-300 text-purple-700 font-semibold">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Gerado por IA
                </Badge>
              </div>
              <p className="text-slate-900 font-bold text-lg md:text-xl leading-relaxed">
                {insights.recomendacao_principal}
              </p>
              <p className="text-slate-600 text-sm mt-2 italic">
                Esta é a ação mais importante que você pode tomar agora para melhorar sua carteira.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tendências - COM MAIS DESTAQUE */}
        <Card className="border-0 shadow-xl bg-white hover:shadow-2xl transition-all duration-300">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-lg">Tendências Identificadas</h4>
                <p className="text-xs text-slate-600">Padrões e mudanças comportamentais</p>
              </div>
            </div>
            <div className="space-y-3">
              {insights.tendencias.map((t, idx) => (
                <div key={idx} className="flex items-start gap-3 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border-l-4 border-blue-500 hover:shadow-md transition-all">
                  <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-sm">{idx + 1}</span>
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed font-medium">{t}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Riscos Futuros - COM MAIS IMPACTO */}
        <Card className="border-0 shadow-xl bg-white hover:shadow-2xl transition-all duration-300">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-lg">Riscos Previstos</h4>
                <p className="text-xs text-slate-600">Antecipação baseada em dados</p>
              </div>
            </div>
            <div className="space-y-3">
              {insights.riscos_futuros.map((r, idx) => (
                <div key={idx} className="p-4 bg-gradient-to-r from-slate-50 to-red-50 rounded-xl border-l-4 border-red-500 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <Badge className={`${probabilidadeColors[r.probabilidade]} font-bold px-3 py-1 border-2`}>
                      {r.probabilidade} probabilidade
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-900 font-bold mb-2">{r.descricao}</p>
                  <p className="text-xs text-slate-700 bg-white/60 rounded px-2 py-1 inline-block">
                    💥 Impacto: {r.impacto}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Oportunidades - MAIS ATRATIVO */}
      <Card className="border-0 shadow-xl bg-gradient-to-br from-green-50 to-emerald-50 hover:shadow-2xl transition-all duration-300">
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-xl">Oportunidades de Otimização</h4>
              <p className="text-sm text-slate-600">Ações práticas para melhorar resultados</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {insights.oportunidades.map((o, idx) => (
              <div key={idx} className="p-5 bg-white rounded-xl border-2 border-green-200 hover:border-green-400 shadow-md hover:shadow-lg transition-all group">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold">{idx + 1}</span>
                  </div>
                  <Badge className="bg-green-100 text-green-700 font-semibold">
                    Oportunidade
                  </Badge>
                </div>
                <p className="text-sm font-bold text-slate-900 mb-2 leading-snug">{o.descricao}</p>
                <p className="text-xs text-green-700 font-semibold mb-3 bg-green-50 rounded px-2 py-1 inline-block">
                  💰 Potencial: {o.potencial}
                </p>
                <div className="pt-3 border-t-2 border-green-100">
                  <p className="text-xs text-slate-700 leading-relaxed">
                    <span className="font-bold text-green-600">→ Ação:</span> {o.acao_sugerida}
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