import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { documento } = await req.json();

        if (!documento) {
            return Response.json({ error: 'Documento é obrigatório' }, { status: 400 });
        }

        // Limpar documento (remover formatação)
        const documentoLimpo = documento.replace(/\D/g, '');

        // Determinar tipo de consulta (CPF ou CNPJ)
        const tipoConta = documentoLimpo.length === 11 ? 'cpf' : 'cnpj';
        const endpoint = `https://analise-credito-api.vercel.app/api/${tipoConta}`;

        // Fazer requisição para a API de análise de crédito
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ [tipoConta]: documentoLimpo })
        });

        if (!response.ok) {
            const errorText = await response.text();
            return Response.json({ 
                error: 'Erro ao consultar análise de crédito',
                details: errorText 
            }, { status: response.status });
        }

        const resultado = await response.json();

        return Response.json({
            success: true,
            tipo: tipoConta.toUpperCase(),
            documento: documentoLimpo,
            resultado
        });

    } catch (error) {
        console.error('Erro na análise de crédito:', error);
        return Response.json({ 
            error: 'Erro ao processar análise de crédito',
            details: error.message 
        }, { status: 500 });
    }
});