import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * HEALTH ENGINE - Único ponto de cálculo de Health Score
 * Baseado em práticas de mercado de FIDCs e Securitizadoras
 * 
 * Fórmula oficial:
 * - 40% Inadimplência (peso forte em atraso > 90 dias)
 * - 25% Concentração (exposição vs carteira)
 * - 15% Uso de limite
 * - 10% Atrito (interações negativas)
 * - 10% Qualidade cadastral
 * 
 * Faixas padronizadas:
 * - 85-100: Saudável (verde)
 * - 70-84: Atenção (amarelo)
 * - 50-69: Risco Elevado (laranja)
 * - 0-49: Crítico (vermelho)
 */

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        
        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { tipo, entidade_id, empresa_id } = await req.json();

        let resultado;
        if (tipo === 'sacado') {
            resultado = await calcularHealthSacado(base44, entidade_id, empresa_id);
        } else if (tipo === 'cedente') {
            resultado = await calcularHealthCedente(base44, entidade_id, empresa_id);
        } else if (tipo === 'carteira') {
            resultado = await calcularHealthCarteira(base44, empresa_id);
        } else {
            return Response.json({ error: 'Tipo inválido' }, { status: 400 });
        }

        return Response.json(resultado);
    } catch (error) {
        console.error('Erro no Health Engine:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});

async function calcularHealthSacado(base44, sacado_id, empresa_id) {
    // Buscar dados do sacado
    const sacados = await base44.asServiceRole.entities.Sacado.filter({ id: sacado_id });
    const sacado = sacados[0];
    if (!sacado) throw new Error('Sacado não encontrado');

    // VALIDAÇÃO DE EMPRESA_ID (segurança multi-tenant)
    if (empresa_id && sacado.created_by_empresa_id && sacado.created_by_empresa_id !== empresa_id) {
        throw new Error('Acesso negado: sacado de outra empresa');
    }

    // Buscar títulos do sacado
    const titulos = await base44.asServiceRole.entities.Titulo.filter({ sacado_id });

    // Buscar interações do sacado
    const interacoes = await base44.asServiceRole.entities.Interacao.filter({ sacado_id });

    // Buscar dados Serasa
    const dadosSerasa = await base44.asServiceRole.entities.DadosSerasa.filter({ 
        entidade_id: sacado_id,
        tipo_entidade: 'Sacado'
    });

    // 1. INADIMPLÊNCIA (40 pontos)
    const scoreInadimplencia = calcularScoreInadimplencia(titulos);

    // 2. CONCENTRAÇÃO (25 pontos) - calculado depois no contexto da carteira
    const scoreConcentracao = 25; // Placeholder - será calculado no contexto do cedente

    // 3. USO DE LIMITE (15 pontos)
    const scoreUsoLimite = calcularScoreUsoLimite(sacado);

    // 4. ATRITO (10 pontos)
    const scoreAtrito = calcularScoreAtrito(interacoes, titulos);

    // 5. QUALIDADE CADASTRAL (10 pontos)
    const scoreQualidade = calcularScoreQualidade(dadosSerasa);

    // Score total (sem concentração por enquanto)
    const scoreTotal = scoreInadimplencia + scoreUsoLimite + scoreAtrito + scoreQualidade;

    // Classificação
    const health = classificarHealth(scoreTotal);

    // Atualizar sacado com novo health
    await base44.asServiceRole.entities.Sacado.update(sacado_id, {
        health_sacado: health,
        flag_sacado_saudavel: health === 'Saudável',
        flag_sacado_atencao: health === 'Atenção',
        flag_sacado_critico: health === 'Crítico' || health === 'Risco Elevado'
    });

    return {
        sacado_id,
        health_score: Math.round(scoreTotal),
        health_status: health,
        detalhamento: {
            inadimplencia: Math.round(scoreInadimplencia),
            concentracao: 0, // Será calculado no contexto
            uso_limite: Math.round(scoreUsoLimite),
            atrito: Math.round(scoreAtrito),
            qualidade: Math.round(scoreQualidade)
        }
    };
}

async function calcularHealthCedente(base44, cedente_id, empresa_id) {
    // Buscar sacados do cedente
    const sacados = await base44.asServiceRole.entities.Sacado.filter({ cedente_id });

    if (sacados.length === 0) {
        return {
            cedente_id,
            health_score: 100,
            health_status: 'Saudável',
            detalhamento: {
                total_sacados: 0,
                sacados_saudaveis: 0,
                sacados_atencao: 0,
                sacados_criticos: 0
            }
        };
    }

    // Calcular health de cada sacado e ponderar pelo valor em aberto
    let somaPonderada = 0;
    let somaValores = 0;
    let contadores = { saudavel: 0, atencao: 0, critico: 0 };

    for (const sacado of sacados) {
        const healthSacado = await calcularHealthSacado(base44, sacado.id, empresa_id);
        const valorAberto = sacado.valor_em_aberto || 0;

        somaPonderada += healthSacado.health_score * valorAberto;
        somaValores += valorAberto;

        // Contar por categoria
        if (healthSacado.health_status === 'Saudável') contadores.saudavel++;
        else if (healthSacado.health_status === 'Atenção') contadores.atencao++;
        else contadores.critico++;

        // Atualizar o sacado com o novo health
        await base44.asServiceRole.entities.Sacado.update(sacado.id, {
            health_sacado: healthSacado.health_status,
            flag_sacado_saudavel: healthSacado.health_status === 'Saudável',
            flag_sacado_atencao: healthSacado.health_status === 'Atenção',
            flag_sacado_critico: healthSacado.health_status === 'Crítico'
        });
    }

    const healthScore = somaValores > 0 ? somaPonderada / somaValores : 100;
    const health = classificarHealth(healthScore);

    // Atualizar cedente
    await base44.asServiceRole.entities.Cedente.update(cedente_id, {
        health_cedente: health,
        quantidade_sacados: sacados.length,
        sacados_criticos: contadores.critico,
        sacados_atencao: contadores.atencao,
        sacados_saudaveis: contadores.saudavel,
        percentual_sacados_criticos: sacados.length > 0 ? (contadores.critico / sacados.length) * 100 : 0,
        percentual_sacados_atencao: sacados.length > 0 ? (contadores.atencao / sacados.length) * 100 : 0,
        percentual_sacados_saudaveis: sacados.length > 0 ? (contadores.saudavel / sacados.length) * 100 : 0
    });

    return {
        cedente_id,
        health_score: Math.round(healthScore),
        health_status: health,
        detalhamento: {
            total_sacados: sacados.length,
            sacados_saudaveis: contadores.saudavel,
            sacados_atencao: contadores.atencao,
            sacados_criticos: contadores.critico
        }
    };
}

async function calcularHealthCarteira(base44, empresa_id) {
    // Buscar todos os cedentes
    const cedentes = await base44.asServiceRole.entities.Cedente.list();

    if (cedentes.length === 0) {
        return {
            health_score: 100,
            health_status: 'Saudável',
            detalhamento: {
                total_cedentes: 0,
                cedentes_saudaveis: 0,
                cedentes_atencao: 0,
                cedentes_criticos: 0
            }
        };
    }

    let somaPonderada = 0;
    let somaValores = 0;
    let contadores = { saudavel: 0, atencao: 0, critico: 0 };

    for (const cedente of cedentes) {
        const healthCedente = await calcularHealthCedente(base44, cedente.id, empresa_id);
        const valorAberto = cedente.valor_em_aberto || 0;

        somaPonderada += healthCedente.health_score * valorAberto;
        somaValores += valorAberto;

        if (healthCedente.health_status === 'Saudável') contadores.saudavel++;
        else if (healthCedente.health_status === 'Atenção') contadores.atencao++;
        else contadores.critico++;
    }

    const healthScore = somaValores > 0 ? somaPonderada / somaValores : 100;

    return {
        health_score: Math.round(healthScore),
        health_status: classificarHealth(healthScore),
        detalhamento: {
            total_cedentes: cedentes.length,
            cedentes_saudaveis: contadores.saudavel,
            cedentes_atencao: contadores.atencao,
            cedentes_criticos: contadores.critico,
            percentual_saudaveis: cedentes.length > 0 ? (contadores.saudavel / cedentes.length) * 100 : 0,
            percentual_atencao: cedentes.length > 0 ? (contadores.atencao / cedentes.length) * 100 : 0,
            percentual_criticos: cedentes.length > 0 ? (contadores.critico / cedentes.length) * 100 : 0
        }
    };
}

// ============ FUNÇÕES DE CÁLCULO DE COMPONENTES ============

function calcularScoreInadimplencia(titulos) {
    if (titulos.length === 0) return 40; // Sem histórico = score máximo

    const hoje = new Date();
    let totalValor = 0;
    let valorAte30 = 0;
    let valor31a60 = 0;
    let valor61a90 = 0;
    let valorMais90 = 0;

    titulos.forEach(t => {
        const valor = t.valor_nominal || 0;
        totalValor += valor;

        if (t.status === 'Em Atraso' || t.flag_aberto_atrasado) {
            const diasAtraso = t.atraso_dias || 0;

            if (diasAtraso <= 30) valorAte30 += valor;
            else if (diasAtraso <= 60) valor31a60 += valor;
            else if (diasAtraso <= 90) valor61a90 += valor;
            else valorMais90 += valor;
        }
    });

    if (totalValor === 0) return 40;

    // Pesos por faixa (atraso > 90 dias é mais grave)
    const percAte30 = valorAte30 / totalValor;
    const perc31a60 = valor31a60 / totalValor;
    const perc61a90 = valor61a90 / totalValor;
    const percMais90 = valorMais90 / totalValor;

    // Penalização progressiva
    const penalizacao = (percAte30 * 0.2) + (perc31a60 * 0.4) + (perc61a90 * 0.7) + (percMais90 * 1.0);

    return Math.max(0, 40 * (1 - penalizacao));
}

function calcularScoreUsoLimite(sacado) {
    const percentualUso = sacado.percentual_limite_utilizado || 0;

    // Zona ótima: 40-80%
    // Subutilizado (<40%) ou saturado (>80%) reduzem score

    if (percentualUso >= 40 && percentualUso <= 80) {
        return 15; // Zona ótima
    } else if (percentualUso < 40) {
        // Subutilizado - redução suave
        return 15 * (0.7 + (percentualUso / 40) * 0.3);
    } else if (percentualUso <= 95) {
        // Saturado mas não crítico
        return 15 * (1 - ((percentualUso - 80) / 20) * 0.5);
    } else {
        // Acima de 95% - crítico
        return 15 * 0.3;
    }
}

function calcularScoreAtrito(interacoes, titulos) {
    if (interacoes.length === 0) return 10;

    const criticas = interacoes.filter(i => i.e_critica).length;
    const total = interacoes.length;

    const percCriticas = criticas / total;

    // Penalizar por percentual de interações críticas
    return Math.max(0, 10 * (1 - percCriticas * 1.5));
}

function calcularScoreQualidade(dadosSerasa) {
    if (dadosSerasa.length === 0) {
        return 5; // Sem dados = score médio
    }

    const serasa = dadosSerasa[0];
    const hoje = new Date();
    const dataConsulta = new Date(serasa.data_consulta);
    const diasDesatualizado = Math.floor((hoje - dataConsulta) / (1000 * 60 * 60 * 24));

    let score = 10;

    // Penalizar por dados desatualizados
    if (diasDesatualizado > 90) score -= 3;
    else if (diasDesatualizado > 60) score -= 1.5;

    // Penalizar por protestos e pendências
    if ((serasa.protestos || 0) > 0) score -= 2;
    if ((serasa.pendencias_financeiras || 0) > 0) score -= 2;
    if ((serasa.acoes_judiciais || 0) > 0) score -= 1.5;

    return Math.max(0, score);
}

function classificarHealth(score) {
    if (score >= 85) return 'Saudável';
    if (score >= 70) return 'Atenção';
    if (score >= 50) return 'Risco Elevado';
    return 'Crítico';
}