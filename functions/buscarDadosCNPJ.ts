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

        const cnpjLimpo = cnpj.replace(/\D/g, '');
        
        const responseCNPJ = await fetch(`https://publica.cnpj.ws/cnpj/${cnpjLimpo}`, {
            headers: {
                'Authorization': API_KEY
            }
        });

        if (!responseCNPJ.ok) {
            return Response.json({ 
                error: 'CNPJ não encontrado ou inválido' 
            }, { status: 404 });
        }

        const dados = await responseCNPJ.json();
        
        const enderecoCompleto = [
            dados.estabelecimento?.logradouro,
            dados.estabelecimento?.numero,
            dados.estabelecimento?.complemento,
            dados.estabelecimento?.bairro,
            dados.estabelecimento?.cidade?.nome,
            dados.estabelecimento?.estado?.sigla,
            dados.estabelecimento?.cep
        ].filter(Boolean).join(', ');

        const resultado = {
            nome: dados.razao_social || dados.estabelecimento?.nome_fantasia || '',
            razao_social: dados.razao_social || '',
            cnae_principal: dados.estabelecimento?.atividade_principal?.id || '',
            cnae_descricao: dados.estabelecimento?.atividade_principal?.descricao || '',
            atividade_principal: dados.estabelecimento?.atividade_principal?.descricao || '',
            endereco_completo: enderecoCompleto,
            endereco: {
                logradouro: dados.estabelecimento?.logradouro || '',
                numero: dados.estabelecimento?.numero || '',
                complemento: dados.estabelecimento?.complemento || '',
                bairro: dados.estabelecimento?.bairro || '',
                cidade: dados.estabelecimento?.cidade?.nome || '',
                uf: dados.estabelecimento?.estado?.sigla || '',
                cep: dados.estabelecimento?.cep || ''
            },
            email: dados.estabelecimento?.email || '',
            telefone1: dados.estabelecimento?.ddd1 && dados.estabelecimento?.telefone1 
                ? `(${dados.estabelecimento.ddd1}) ${dados.estabelecimento.telefone1}` 
                : '',
            telefone2: dados.estabelecimento?.ddd2 && dados.estabelecimento?.telefone2 
                ? `(${dados.estabelecimento.ddd2}) ${dados.estabelecimento.telefone2}` 
                : ''
        };

        return Response.json(resultado);

    } catch (error) {
        console.error('Erro ao buscar CNPJ:', error);
        return Response.json({ 
            error: 'Erro ao buscar dados do CNPJ: ' + error.message 
        }, { status: 500 });
    }
});