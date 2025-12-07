import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * DAILY JOBS - Rotinas automáticas diárias
 * Execução recomendada: 02:00 AM todos os dias
 * 
 * Responsabilidades:
 * 1. Recalcular todas as métricas (status, valores, health)
 * 2. Aplicar regras de bloqueio
 * 3. Verificar Serasa desatualizado (>90 dias)
 * 4. Verificar oportunidades não abordadas
 * 5. Gerar alertas automáticos
 */

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Validar que é chamada de sistema (sem user, apenas service role)
        // Ou validar token específico para jobs
        const { token } = await req.json();
        const expectedToken = Deno.env.get("DAILY_JOB_TOKEN");
        
        if (token !== expectedToken) {
            return Response.json({ error: 'Unauthorized - invalid job token' }, { status: 401 });
        }

        console.log('[DAILY JOB] Iniciando job diário...', new Date().toISOString());

        const resultados = {
            inicio: new Date().toISOString(),
            metricas: null,
            bloqueios: null,
            serasa: null,
            oportunidades: null,
            fim: null,
            duracao_segundos: 0,
            erros: []
        };

        try {
            // 1. RECALCULAR TODAS AS MÉTRICAS
            console.log('[DAILY JOB] Etapa 1: Recalculando métricas...');
            const metricsResult = await base44.asServiceRole.functions.invoke('metricsEngine', {
                evento: 'recalcular_tudo',
                data: {}
            });
            resultados.metricas = metricsResult.data;

            // 2. APLICAR REGRAS DE BLOQUEIO
            console.log('[DAILY JOB] Etapa 2: Aplicando regras de bloqueio...');
            const sacados = await base44.asServiceRole.entities.Sacado.list();
            const cedentes = await base44.asServiceRole.entities.Cedente.list();
            
            let bloqueiosAplicados = 0;
            for (const sacado of sacados) {
                try {
                    await base44.asServiceRole.functions.invoke('creditRules', {
                        action: 'enforce_blocks',
                        data: { tipo: 'sacado', entidade_id: sacado.id }
                    });
                    bloqueiosAplicados++;
                } catch (error) {
                    resultados.erros.push(`Bloqueio sacado ${sacado.id}: ${error.message}`);
                }
            }

            for (const cedente of cedentes) {
                try {
                    await base44.asServiceRole.functions.invoke('creditRules', {
                        action: 'enforce_blocks',
                        data: { tipo: 'cedente', entidade_id: cedente.id }
                    });
                    bloqueiosAplicados++;
                } catch (error) {
                    resultados.erros.push(`Bloqueio cedente ${cedente.id}: ${error.message}`);
                }
            }

            resultados.bloqueios = { avaliados: sacados.length + cedentes.length, aplicados: bloqueiosAplicados };

            // 3. VERIFICAR SERASA DESATUALIZADO
            console.log('[DAILY JOB] Etapa 3: Verificando Serasa desatualizado...');
            const dadosSerasa = await base44.asServiceRole.entities.DadosSerasa.list();
            const hoje = new Date();
            let alertasSerasaGerados = 0;

            for (const serasa of dadosSerasa) {
                const dataConsulta = new Date(serasa.data_consulta);
                const diasDesatualizado = Math.floor((hoje - dataConsulta) / (1000 * 60 * 60 * 24));

                if (diasDesatualizado > 90) {
                    // Verificar se já não existe alerta
                    const alertasExistentes = await base44.asServiceRole.entities.Alerta.filter({
                        tipo: 'Atenção Operacional',
                        cedente_id: serasa.entidade_id,
                        status: 'Novo'
                    });

                    const jaTemAlerta = alertasExistentes.some(a => 
                        a.descricao.includes('Serasa desatualizado')
                    );

                    if (!jaTemAlerta) {
                        await base44.asServiceRole.entities.Alerta.create({
                            tipo: 'Atenção Operacional',
                            prioridade: 'Média',
                            cedente_id: serasa.entidade_id,
                            cedente_nome: serasa.entidade_nome,
                            descricao: `Relatório de crédito desatualizado há ${diasDesatualizado} dias. Última consulta: ${dataConsulta.toLocaleDateString('pt-BR')}`,
                            acao_sugerida: 'Solicitar nova consulta Serasa para atualização de risco',
                            tipo_contato_sugerido: 'Follow-up',
                            status: 'Novo'
                        });
                        alertasSerasaGerados++;
                    }
                }
            }

            resultados.serasa = { 
                verificados: dadosSerasa.length, 
                desatualizados: alertasSerasaGerados 
            };

            // 4. VERIFICAR OPORTUNIDADES NÃO ABORDADAS
            console.log('[DAILY JOB] Etapa 4: Verificando oportunidades...');
            const oportunidades = await base44.asServiceRole.entities.Oportunidade.filter({
                status: 'Nova'
            });

            let alertasOportunidadeGerados = 0;
            for (const op of oportunidades) {
                const dataCriacao = new Date(op.created_date || op.data_geracao);
                const diasPendente = Math.floor((hoje - dataCriacao) / (1000 * 60 * 60 * 24));

                if (diasPendente > 7) {
                    // Verificar se já não existe alerta
                    const alertasExistentes = await base44.asServiceRole.entities.Alerta.filter({
                        tipo: 'Oportunidade de Expansão',
                        cedente_id: op.cedente_id,
                        status: 'Novo'
                    });

                    const jaTemAlerta = alertasExistentes.some(a => 
                        a.descricao.includes(op.titulo_curto)
                    );

                    if (!jaTemAlerta) {
                        await base44.asServiceRole.entities.Alerta.create({
                            tipo: 'Oportunidade de Expansão',
                            prioridade: op.prioridade || 'Média',
                            cedente_id: op.cedente_id,
                            cedente_nome: op.cedente_nome,
                            sacado_id: op.sacado_id,
                            sacado_nome: op.sacado_nome,
                            descricao: `Oportunidade comercial "${op.titulo_curto}" pendente há ${diasPendente} dias. Valor potencial: ${op.valor_potencial}`,
                            acao_sugerida: 'Abordar cliente sobre oportunidade mapeada',
                            tipo_contato_sugerido: 'Reunião Executiva',
                            status: 'Novo'
                        });
                        alertasOportunidadeGerados++;
                    }
                }
            }

            resultados.oportunidades = {
                verificadas: oportunidades.length,
                alertas_gerados: alertasOportunidadeGerados
            };

            console.log('[DAILY JOB] Job concluído com sucesso!');

        } catch (error) {
            console.error('[DAILY JOB] Erro durante execução:', error);
            resultados.erros.push(`Erro geral: ${error.message}`);
        }

        const fim = new Date();
        resultados.fim = fim.toISOString();
        resultados.duracao_segundos = Math.floor((fim - new Date(resultados.inicio)) / 1000);

        return Response.json(resultados);

    } catch (error) {
        console.error('[DAILY JOB] Erro fatal:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});