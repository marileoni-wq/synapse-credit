import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * METRICS ENGINE - Recálculo centralizado de métricas
 * Sistema event-driven para manter métricas sincronizadas
 * 
 * Eventos suportados:
 * - titulo_criado / titulo_atualizado / titulo_deletado
 * - status_titulo_alterado
 * - pagamento_realizado
 * - interacao_criada
 * - limite_alterado
 */

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        
        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { evento, entidade_id, data } = await req.json();

        let resultado;

        switch(evento) {
            case 'titulo_alterado':
                resultado = await onTituloAlterado(base44, entidade_id, data);
                break;
            case 'status_titulo_alterado':
                resultado = await onStatusTituloAlterado(base44, entidade_id);
                break;
            case 'interacao_criada':
                resultado = await onInteracaoCriada(base44, entidade_id);
                break;
            case 'recalcular_tudo':
                resultado = await recalcularTodasMetricas(base44, data);
                break;
            default:
                return Response.json({ error: 'Evento inválido' }, { status: 400 });
        }

        return Response.json(resultado);
    } catch (error) {
        console.error('Erro no Metrics Engine:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});

/**
 * EVENTO: Título foi criado ou atualizado
 */
async function onTituloAlterado(base44, titulo_id, tituloData) {
    const titulos = await base44.asServiceRole.entities.Titulo.filter({ id: titulo_id });
    const titulo = titulos[0];
    if (!titulo) throw new Error('Título não encontrado');

    // 1. Recalcular status do título
    await recalcularStatusTitulo(base44, titulo);

    // 2. Recalcular valor em aberto do título
    await recalcularValorAbertoTitulo(base44, titulo);

    // 3. Recalcular métricas do sacado
    if (titulo.sacado_id) {
        await recalcularMetricasSacado(base44, titulo.sacado_id);
    }

    // 4. Recalcular métricas do cedente
    if (titulo.cedente_id) {
        await recalcularMetricasCedente(base44, titulo.cedente_id);
    }

    // 5. Avaliar bloqueios
    if (titulo.sacado_id) {
        await base44.asServiceRole.functions.invoke('creditRules', {
            action: 'enforce_blocks',
            data: { tipo: 'sacado', entidade_id: titulo.sacado_id }
        });
    }

    // NOTA: Health score é calculado apenas via dailyJobs ou chamada explícita
    // Não calculamos aqui para evitar loops e processamento desnecessário

    return { success: true, titulo_id, atualizacoes_cascata: ['status', 'valor_aberto', 'sacado', 'cedente', 'bloqueios'] };
}

/**
 * RECALCULAR STATUS DO TÍTULO
 */
async function recalcularStatusTitulo(base44, titulo) {
    let novoStatus = titulo.status;
    const hoje = new Date();
    const vencimento = new Date(titulo.data_vencimento);
    const diasAtraso = Math.floor((hoje - vencimento) / (1000 * 60 * 60 * 24));

    if (titulo.status === 'Pago' || titulo.status === 'Cancelado') {
        // Não alterar status final
        return;
    }

    if (diasAtraso > 0) {
        novoStatus = 'Em Atraso';
    } else {
        novoStatus = 'Aberto';
    }

    await base44.asServiceRole.entities.Titulo.update(titulo.id, {
        status: novoStatus,
        atraso_dias: Math.max(0, diasAtraso),
        flag_aberto_atrasado: novoStatus === 'Em Atraso'
    });
}

/**
 * RECALCULAR VALOR EM ABERTO DO TÍTULO
 */
async function recalcularValorAbertoTitulo(base44, titulo) {
    let valorAberto = 0;

    if (titulo.status === 'Pago' || titulo.status === 'Cancelado') {
        valorAberto = 0;
    } else {
        // Buscar parcelas se existirem
        const parcelas = await base44.asServiceRole.entities.Parcela.filter({ titulo_id: titulo.id });
        
        if (parcelas.length > 0) {
            // Título com parcelas
            const parcelasAbertas = parcelas.filter(p => p.status === 'Aberta' || p.status === 'Em Atraso');
            valorAberto = parcelasAbertas.reduce((sum, p) => sum + (p.valor || 0), 0);
        } else {
            // Título sem parcelas
            valorAberto = titulo.valor_nominal || 0;
        }
    }

    await base44.asServiceRole.entities.Titulo.update(titulo.id, {
        valor_em_aberto: valorAberto
    });
}

/**
 * RECALCULAR MÉTRICAS DO SACADO
 */
async function recalcularMetricasSacado(base44, sacado_id, empresa_id) {
    // VALIDAÇÃO DE EMPRESA_ID
    const sacados = await base44.asServiceRole.entities.Sacado.filter({ id: sacado_id });
    const sacado = sacados[0];
    if (sacado && empresa_id && sacado.created_by_empresa_id && sacado.created_by_empresa_id !== empresa_id) {
        throw new Error('Acesso negado: sacado de outra empresa');
    }

    const titulos = await base44.asServiceRole.entities.Titulo.filter({ sacado_id });
    const interacoes = await base44.asServiceRole.entities.Interacao.filter({ sacado_id });

    // Contadores de títulos
    const quantidade_titulos_total = titulos.length;
    const titulos_aberto_atrasados = titulos.filter(t => t.status === 'Em Atraso' || t.flag_aberto_atrasado).length;
    const titulos_pagos_com_atraso = titulos.filter(t => t.flag_pago_com_atraso).length;

    // Valores
    const valor_em_aberto = titulos
        .filter(t => t.status === 'Aberto' || t.status === 'Em Atraso')
        .reduce((sum, t) => sum + (t.valor_em_aberto || t.valor_nominal || 0), 0);

    // Interações
    const soma_conflitos = titulos.filter(t => t.flag_conflito).length;
    const soma_duvidas = titulos.filter(t => t.flag_duvida_cobranca).length;
    const soma_interacoes = interacoes.length;

    // Percentuais
    const percentual_titulos_duvida = quantidade_titulos_total > 0 
        ? (soma_duvidas / quantidade_titulos_total) * 100 
        : 0;
    const percentual_conflituosos = quantidade_titulos_total > 0 
        ? (soma_conflitos / quantidade_titulos_total) * 100 
        : 0;
    const percentual_problematicos = quantidade_titulos_total > 0
        ? ((soma_conflitos + soma_duvidas) / quantidade_titulos_total) * 100
        : 0;

    // Atualizar sacado
    await base44.asServiceRole.entities.Sacado.update(sacado_id, {
        quantidade_titulos_total,
        titulos_aberto_atrasados,
        titulos_pagos_com_atraso,
        soma_duvidas,
        soma_conflitos,
        soma_interacoes,
        percentual_titulos_duvida,
        percentual_conflituosos,
        percentual_problematicos,
        valor_em_aberto,
        interacoes_por_titulo: quantidade_titulos_total > 0 ? soma_interacoes / quantidade_titulos_total : 0
    });

    return { sacado_id, metricas_atualizadas: true };
}

/**
 * RECALCULAR MÉTRICAS DO CEDENTE
 */
async function recalcularMetricasCedente(base44, cedente_id, empresa_id) {
    // VALIDAÇÃO DE EMPRESA_ID
    const cedentes = await base44.asServiceRole.entities.Cedente.filter({ id: cedente_id });
    const cedente = cedentes[0];
    if (cedente && empresa_id && cedente.created_by_empresa_id && cedente.created_by_empresa_id !== empresa_id) {
        throw new Error('Acesso negado: cedente de outra empresa');
    }

    const titulos = await base44.asServiceRole.entities.Titulo.filter({ cedente_id });
    const sacados = await base44.asServiceRole.entities.Sacado.filter({ cedente_id });
    const interacoes = await base44.asServiceRole.entities.Interacao.filter({ cedente_id });

    // Valores
    const valor_em_aberto = titulos
        .filter(t => t.status === 'Aberto' || t.status === 'Em Atraso')
        .reduce((sum, t) => sum + (t.valor_em_aberto || t.valor_nominal || 0), 0);

    // Percentual de limite utilizado
    const cedentes = await base44.asServiceRole.entities.Cedente.filter({ id: cedente_id });
    const cedente = cedentes[0];
    const limite = cedente.limite_credito || 0;
    const percentual_limite_utilizado = limite > 0 ? (valor_em_aberto / limite) * 100 : 0;

    // Conflitos e interações
    const conflitos_totais = interacoes.filter(i => i.e_critica).length;
    const interacoes_totais = interacoes.length;

    // Atualizar cedente
    await base44.asServiceRole.entities.Cedente.update(cedente_id, {
        valor_em_aberto,
        percentual_limite_utilizado,
        conflitos_totais,
        interacoes_totais,
        quantidade_sacados: sacados.length
    });

    return { cedente_id, metricas_atualizadas: true };
}

/**
 * EVENTO: Status do título mudou
 */
async function onStatusTituloAlterado(base44, titulo_id) {
    return await onTituloAlterado(base44, titulo_id, {});
}

/**
 * EVENTO: Interação criada
 */
async function onInteracaoCriada(base44, interacao_id) {
    const interacoes = await base44.asServiceRole.entities.Interacao.filter({ id: interacao_id });
    const interacao = interacoes[0];
    if (!interacao) throw new Error('Interação não encontrada');

    // Recalcular métricas do sacado (se tiver)
    if (interacao.sacado_id) {
        await recalcularMetricasSacado(base44, interacao.sacado_id);
    }

    // Recalcular métricas do cedente
    if (interacao.cedente_id) {
        await recalcularMetricasCedente(base44, interacao.cedente_id);
    }

    return { success: true, interacao_id };
}

/**
 * RECALCULAR TODAS AS MÉTRICAS (Job diário)
 */
async function recalcularTodasMetricas(base44, data) {
    const resultados = {
        titulos_atualizados: 0,
        sacados_atualizados: 0,
        cedentes_atualizados: 0,
        erros: []
    };

    try {
        // 1. Recalcular status de todos os títulos
        const titulos = await base44.asServiceRole.entities.Titulo.list();
        for (const titulo of titulos) {
            try {
                await recalcularStatusTitulo(base44, titulo);
                await recalcularValorAbertoTitulo(base44, titulo);
                resultados.titulos_atualizados++;
            } catch (error) {
                resultados.erros.push(`Título ${titulo.id}: ${error.message}`);
            }
        }

        // 2. Recalcular métricas de todos os sacados
        const sacados = await base44.asServiceRole.entities.Sacado.list();
        for (const sacado of sacados) {
            try {
                await recalcularMetricasSacado(base44, sacado.id);
                resultados.sacados_atualizados++;
            } catch (error) {
                resultados.erros.push(`Sacado ${sacado.id}: ${error.message}`);
            }
        }

        // 3. Recalcular métricas de todos os cedentes
        const cedentes = await base44.asServiceRole.entities.Cedente.list();
        for (const cedente of cedentes) {
            try {
                await recalcularMetricasCedente(base44, cedente.id);
                resultados.cedentes_atualizados++;
            } catch (error) {
                resultados.erros.push(`Cedente ${cedente.id}: ${error.message}`);
            }
        }

        // 4. Recalcular health de todos
        for (const cedente of cedentes) {
            try {
                await base44.functions.invoke('healthEngine', {
                    tipo: 'cedente',
                    entidade_id: cedente.id
                });
            } catch (error) {
                resultados.erros.push(`Health cedente ${cedente.id}: ${error.message}`);
            }
        }

    } catch (error) {
        resultados.erros.push(`Erro geral: ${error.message}`);
    }

    return resultados;
}