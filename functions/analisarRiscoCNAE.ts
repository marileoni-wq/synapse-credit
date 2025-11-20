import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

const API_KEY = '2b2159f257fba72a51bfb59393f8f26c347931d9557433efe5692e9829d9ba8bcc28b3635e797d66e6d9a61591115844dbccc2722706c9394fcdf7908c95e63b';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { cnpj } = await req.json();

        if (!cnpj) {
            return Response.json({ error: 'CNPJ é obrigatório' }, { status: 400 });
        }

        // Consultar dados do CNPJ via API externa
        const cnpjLimpo = cnpj.replace(/\D/g, '');
        
        let dadosCNPJ = null;
        let cnaeInfo = null;

        try {
            const responseCNPJ = await fetch(`https://publica.cnpj.ws/cnpj/${cnpjLimpo}`, {
                headers: {
                    'Authorization': API_KEY
                }
            });

            if (responseCNPJ.ok) {
                dadosCNPJ = await responseCNPJ.json();
                
                if (dadosCNPJ.estabelecimento?.atividade_principal) {
                    cnaeInfo = {
                        codigo: dadosCNPJ.estabelecimento.atividade_principal.id,
                        descricao: dadosCNPJ.estabelecimento.atividade_principal.descricao
                    };
                }
            }
        } catch (error) {
            console.log('Erro ao buscar CNPJ:', error.message);
        }

        // Se não conseguiu obter o CNAE da API, retornar erro
        if (!cnaeInfo) {
            return Response.json({ 
                error: 'Não foi possível obter o CNAE da empresa. Verifique o CNPJ informado.' 
            }, { status: 404 });
        }

        // Usar IA para analisar riscos do CNAE no contexto atual brasileiro
        const prompt = `
Você é um analista de risco de crédito especializado no mercado brasileiro.

**CNAE:** ${cnaeInfo.codigo} - ${cnaeInfo.descricao}

**Tarefa:**
Analise os riscos deste setor econômico (CNAE) no contexto atual da economia brasileira.

**Forneça:**

1. **Análise de Risco (texto livre, 3-4 parágrafos):**
   - Situação atual do setor no Brasil
   - Principais riscos e vulnerabilidades
   - Tendências e perspectivas para os próximos 6-12 meses
   - Fatores críticos de atenção para concessão de crédito

2. **Score de Risco (0-100):**
   - 0-30: Baixo risco (setores essenciais, alta resiliência)
   - 31-60: Risco moderado (setores estáveis mas com vulnerabilidades)
   - 61-100: Alto risco (setores voláteis, cíclicos ou em crise)

3. **Indicadores Numéricos:**
   - Volatilidade do setor (0-10)
   - Exposição a câmbio (0-10)
   - Sensibilidade a juros (0-10)
   - Impacto regulatório (0-10)

Seja específico, objetivo e baseie-se em dados econômicos recentes do Brasil.
`;

        const analiseIA = await base44.integrations.Core.InvokeLLM({
            prompt,
            add_context_from_internet: true,
            response_json_schema: {
                type: "object",
                properties: {
                    analise_texto: {
                        type: "string",
                        description: "Análise detalhada em texto"
                    },
                    score_risco: {
                        type: "number",
                        description: "Score de risco de 0 a 100"
                    },
                    volatilidade_setor: {
                        type: "number",
                        description: "0-10"
                    },
                    exposicao_cambio: {
                        type: "number",
                        description: "0-10"
                    },
                    sensibilidade_juros: {
                        type: "number",
                        description: "0-10"
                    },
                    impacto_regulatorio: {
                        type: "number",
                        description: "0-10"
                    }
                }
            }
        });

        return Response.json({
            cnae_codigo: cnaeInfo.codigo,
            cnae_descricao: cnaeInfo.descricao,
            analise: analiseIA.analise_texto,
            score_risco: analiseIA.score_risco,
            indicadores: {
                volatilidade_setor: analiseIA.volatilidade_setor,
                exposicao_cambio: analiseIA.exposicao_cambio,
                sensibilidade_juros: analiseIA.sensibilidade_juros,
                impacto_regulatorio: analiseIA.impacto_regulatorio
            },
            data_analise: new Date().toISOString().split('T')[0]
        });

    } catch (error) {
        console.error('Erro na análise de risco:', error);
        return Response.json({ 
            error: 'Erro ao processar análise de risco: ' + error.message 
        }, { status: 500 });
    }
});