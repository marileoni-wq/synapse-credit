import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * CREDIT RULES ENGINE - Regras centralizadas de crédito
 * Baseado em políticas de FIDC e práticas de mercado
 * 
 * Responsabilidades:
 * 1. Bloqueio automático de sacados/cedentes
 * 2. Validação de limites de crédito
 * 3. Regras de elegibilidade
 * 4. Validação de duplicidade de NF-e
 * 5. Validação de datas e documentos
 */

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        
        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { action, data } = await req.json();

        let resultado;

        switch(action) {
            case 'enforce_blocks':
                resultado = await enforceBlockRules(base44, data);
                break;
            case 'validate_limit':
                resultado = await validateCreditLimit(base44, data);
                break;
            case 'validate_nfe':
                resultado = await validateNFeDuplicate(base44, data);
                break;
            case 'validate_dates':
                resultado = await validateDates(data);
                break;
            case 'validate_creation':
                resultado = await validateTituloCreation(base44, data);
                break;
            default:
                return Response.json({ error: 'Action inválida' }, { status: 400 });
        }

        return Response.json(resultado);
    } catch (error) {
        console.error('Erro no Credit Rules Engine:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});

/**
 * BLOQUEIO AUTOMÁTICO
 * Avalia e aplica regras de bloqueio
 */
async function enforceBlockRules(base44, data) {
    const { tipo, entidade_id, empresa_id } = data;

    if (tipo === 'sacado') {
        return await avaliarBloqueioSacado(base44, entidade_id, empresa_id);
    } else if (tipo === 'cedente') {
        return await avaliarBloqueioCedente(base44, entidade_id, empresa_id);
    }

    throw new Error('Tipo inválido');
}

async function avaliarBloqueioSacado(base44, sacado_id, empresa_id) {
    const sacados = await base44.asServiceRole.entities.Sacado.filter({ id: sacado_id });
    const sacado = sacados[0];
    if (!sacado) throw new Error('Sacado não encontrado');

    // VALIDAÇÃO DE EMPRESA_ID (segurança multi-tenant)
    if (empresa_id && sacado.created_by_empresa_id && sacado.created_by_empresa_id !== empresa_id) {
        throw new Error('Acesso negado: sacado de outra empresa');
    }

    // Buscar títulos em atraso
    const titulos = await base44.asServiceRole.entities.Titulo.filter({ sacado_id });
    const titulosAtrasados = titulos.filter(t => 
        t.status === 'Em Atraso' || t.flag_aberto_atrasado
    );

    let deveBloq = false;
    let motivo = null;

    // REGRA 1: Títulos em atraso > 90 dias
    const atrasadosMais90 = titulosAtrasados.filter(t => (t.atraso_dias || 0) > 90);
    if (atrasadosMais90.length > 0) {
        deveBloq = true;
        motivo = `${atrasadosMais90.length} título(s) com atraso superior a 90 dias`;
    }

    // REGRA 2: Health Crítico
    if (sacado.health_sacado === 'Crítico') {
        deveBloq = true;
        motivo = motivo ? `${motivo}; Health Score crítico` : 'Health Score crítico';
    }

    // REGRA 3: Inadimplência > 15% do total
    const valorTotal = titulos.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    const valorAtrasado = titulosAtrasados.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    if (valorTotal > 0 && (valorAtrasado / valorTotal) > 0.15) {
        deveBloq = true;
        motivo = motivo ? `${motivo}; Inadimplência > 15%` : 'Taxa de inadimplência superior a 15%';
    }

    // Aplicar bloqueio
    await base44.asServiceRole.entities.Sacado.update(sacado_id, {
        bloqueado: deveBloq,
        motivo_bloqueio: motivo,
        data_bloqueio: deveBloq ? new Date().toISOString() : null
    });

    return {
        sacado_id,
        bloqueado: deveBloq,
        motivo,
        acoes_requeridas: deveBloq ? [
            'Revisar títulos em atraso',
            'Contatar sacado para regularização',
            'Avaliar garantias e histórico de pagamento',
            'Comitê de crédito para decisão de desbloqueio'
        ] : []
    };
}

async function avaliarBloqueioCedente(base44, cedente_id, empresa_id) {
    const cedentes = await base44.asServiceRole.entities.Cedente.filter({ id: cedente_id });
    const cedente = cedentes[0];
    if (!cedente) throw new Error('Cedente não encontrado');

    // VALIDAÇÃO DE EMPRESA_ID (segurança multi-tenant)
    if (empresa_id && cedente.created_by_empresa_id && cedente.created_by_empresa_id !== empresa_id) {
        throw new Error('Acesso negado: cedente de outra empresa');
    }

    let deveBloq = false;
    let motivo = null;

    // REGRA 1: Mais de 30% dos sacados críticos
    if ((cedente.percentual_sacados_criticos || 0) > 30) {
        deveBloq = true;
        motivo = 'Mais de 30% dos sacados em situação crítica';
    }

    // REGRA 2: Health Crítico + força bloqueio manual
    if (cedente.health_cedente === 'Crítico' && cedente.limite_bloqueado) {
        deveBloq = true;
        motivo = motivo ? `${motivo}; Bloqueio manual ativo` : 'Bloqueio manual ativo por decisão de crédito';
    }

    // Aplicar bloqueio
    await base44.asServiceRole.entities.Cedente.update(cedente_id, {
        limite_bloqueado: deveBloq
    });

    return {
        cedente_id,
        bloqueado: deveBloq,
        motivo,
        acoes_requeridas: deveBloq ? [
            'Revisar carteira de sacados críticos',
            'Análise de risco aprofundada',
            'Reunião com cedente',
            'Reavaliação de limite de crédito'
        ] : []
    };
}

/**
 * VALIDAÇÃO DE LIMITE
 * Verifica se operação ultrapassa limite aprovado
 */
async function validateCreditLimit(base44, data) {
    const { cedente_id, sacado_id, valor_novo_titulo, override } = data;

    // Buscar sacado e seus títulos
    const sacados = await base44.asServiceRole.entities.Sacado.filter({ id: sacado_id });
    const sacado = sacados[0];
    if (!sacado) throw new Error('Sacado não encontrado');

    // Buscar cedente
    const cedentes = await base44.asServiceRole.entities.Cedente.filter({ id: cedente_id });
    const cedente = cedentes[0];
    if (!cedente) throw new Error('Cedente não encontrado');

    // Verificar bloqueios
    if (sacado.bloqueado) {
        return {
            valido: false,
            motivo: `Sacado bloqueado: ${sacado.motivo_bloqueio}`,
            bloqueio: true
        };
    }

    if (cedente.limite_bloqueado) {
        return {
            valido: false,
            motivo: 'Cedente com limite bloqueado',
            bloqueio: true
        };
    }

    // Calcular exposição atual do sacado
    const titulosSacado = await base44.asServiceRole.entities.Titulo.filter({ sacado_id });
    const exposicaoAtual = titulosSacado
        .filter(t => t.status === 'Aberto' || t.status === 'Em Atraso')
        .reduce((sum, t) => sum + (t.valor_em_aberto || t.valor_nominal || 0), 0);

    const novaExposicao = exposicaoAtual + valor_novo_titulo;

    // Verificar limite do sacado (se tiver)
    // Por enquanto, vamos focar no limite do cedente

    // Calcular exposição total do cedente
    const titulosCedente = await base44.asServiceRole.entities.Titulo.filter({ cedente_id });
    const exposicaoCedente = titulosCedente
        .filter(t => t.status === 'Aberto' || t.status === 'Em Atraso')
        .reduce((sum, t) => sum + (t.valor_em_aberto || t.valor_nominal || 0), 0);

    const novaExposicaoCedente = exposicaoCedente + valor_novo_titulo;
    const limiteCedente = cedente.limite_credito || 0;

    // Validar limite
    if (limiteCedente > 0 && novaExposicaoCedente > limiteCedente) {
        if (override && override.aprovado_comite) {
            // Override aprovado - permitir mas logar
            return {
                valido: true,
                warning: `Operação aprovada por override. Limite ultrapassado em R$ ${(novaExposicaoCedente - limiteCedente).toFixed(2)}`,
                override: true,
                motivo_override: override.motivo,
                limite_cedente: limiteCedente,
                nova_exposicao: novaExposicaoCedente
            };
        }

        return {
            valido: false,
            motivo: `Operação ultrapassa limite de crédito do cedente. Limite: R$ ${limiteCedente.toFixed(2)}, Nova exposição: R$ ${novaExposicaoCedente.toFixed(2)}`,
            limite_ultrapassado: true,
            valor_excedente: novaExposicaoCedente - limiteCedente,
            requer_override: true
        };
    }

    return {
        valido: true,
        exposicao_atual: exposicaoCedente,
        nova_exposicao: novaExposicaoCedente,
        limite_disponivel: limiteCedente - novaExposicaoCedente
    };
}

/**
 * VALIDAÇÃO DE NF-e DUPLICADA
 */
async function validateNFeDuplicate(base44, data) {
    const { chave_acesso, empresa_id } = data;

    if (!chave_acesso) {
        return { valido: true };
    }

    // Buscar título com mesma chave de acesso
    const titulos = await base44.asServiceRole.entities.Titulo.filter({
        nfe_chave_acesso: chave_acesso
    });

    if (titulos.length > 0) {
        const tituloExistente = titulos[0];
        return {
            valido: false,
            duplicado: true,
            motivo: `NF-e já cadastrada no título ${tituloExistente.numero_titulo}`,
            titulo_existente: {
                id: tituloExistente.id,
                numero: tituloExistente.numero_titulo,
                sacado: tituloExistente.sacado_nome || 'N/A',
                valor: tituloExistente.valor_nominal
            }
        };
    }

    return { valido: true };
}

/**
 * VALIDAÇÃO DE DATAS
 */
function validateDates(data) {
    const { data_emissao, data_vencimento, data_pagamento } = data;
    const erros = [];

    const emissao = data_emissao ? new Date(data_emissao) : null;
    const vencimento = data_vencimento ? new Date(data_vencimento) : null;
    const pagamento = data_pagamento ? new Date(data_pagamento) : null;

    // Validar emissão <= vencimento
    if (emissao && vencimento && emissao > vencimento) {
        erros.push('Data de emissão não pode ser posterior à data de vencimento');
    }

    // Validar emissão não muito no futuro
    const hoje = new Date();
    if (emissao && emissao > hoje) {
        const diasFuturo = Math.floor((emissao - hoje) / (1000 * 60 * 60 * 24));
        if (diasFuturo > 7) {
            erros.push('Data de emissão está muito no futuro (>7 dias)');
        }
    }

    // Validar pagamento >= emissão
    if (pagamento && emissao && pagamento < emissao) {
        erros.push('Data de pagamento não pode ser anterior à emissão');
    }

    return {
        valido: erros.length === 0,
        erros
    };
}

/**
 * VALIDAÇÃO COMPLETA PARA CRIAÇÃO DE TÍTULO
 * Consolida todas as validações
 */
async function validateTituloCreation(base44, data) {
    const validacoes = {
        limite: null,
        nfe: null,
        datas: null,
        bloqueios: null
    };

    // 1. Validar datas
    validacoes.datas = validateDates(data);
    if (!validacoes.datas.valido) {
        return {
            valido: false,
            tipo_erro: 'datas',
            detalhes: validacoes.datas
        };
    }

    // 2. Validar NF-e duplicada
    if (data.nfe_chave_acesso) {
        validacoes.nfe = await validateNFeDuplicate(base44, {
            chave_acesso: data.nfe_chave_acesso,
            empresa_id: data.empresa_id
        });
        if (!validacoes.nfe.valido) {
            return {
                valido: false,
                tipo_erro: 'nfe_duplicada',
                detalhes: validacoes.nfe
            };
        }
    }

    // 3. Validar limite
    validacoes.limite = await validateCreditLimit(base44, {
        cedente_id: data.cedente_id,
        sacado_id: data.sacado_id,
        valor_novo_titulo: data.valor_nominal,
        override: data.override
    });

    if (!validacoes.limite.valido) {
        return {
            valido: false,
            tipo_erro: validacoes.limite.bloqueio ? 'bloqueio' : 'limite',
            detalhes: validacoes.limite
        };
    }

    return {
        valido: true,
        validacoes,
        warnings: validacoes.limite.override ? [validacoes.limite.warning] : []
    };
}