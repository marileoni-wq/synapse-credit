import { base44 } from "@/api/base44Client";
import { calcularHealthSacado, calcularHealthCedente } from "./healthCalculator";
import { verificarBloqueioAutomatico } from "./bloqueioAutomatico";
import { calcularArquetipoCedente } from "./arquetipoCalculator";

/**
 * Sistema de Consistência de Dados - Synapse Credit
 * 
 * Garante que todas as exclusões e atualizações mantenham a integridade
 * referencial e recalculem métricas em tempo real.
 * 
 * Agora com separação completa entre health do Sacado e do Cedente.
 */

/**
 * Recalcula todas as métricas de um SACADO
 * Inclui: conflitos, dúvidas, atrito, percentuais e health
 */
export const recalcularMetricasSacado = async (sacadoId) => {
  console.log('═══════════════════════════════════════════════════');
  console.log('🔄 INICIANDO RECÁLCULO DO SACADO');
  
  const sacado = await base44.entities.Sacado.list().then(list => list.find(s => s.id === sacadoId));
  if (!sacado) {
    console.log('❌ Sacado não encontrado:', sacadoId);
    return null;
  }
  
  console.log('📋 Sacado:', sacado.nome);

  // Buscar dados relacionados
  let titulos = await base44.entities.Titulo.filter({ sacado_id: sacadoId });
  let todasParcelas = await base44.entities.Parcela.list();
  const tituloIds = titulos.map(t => t.id);
  const parcelas = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));
  
  // CRÍTICO: Recalcular status dos títulos ANTES de calcular health
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  
  for (const titulo of titulos) {
    if (titulo.status === 'Cancelado') {
      continue;
    }
    
    // NOVO: Verificar se TODAS as parcelas do título estão pagas
    const parcelasTitulo = parcelas.filter(p => p.titulo_id === titulo.id);
    if (parcelasTitulo.length > 0) {
      const todasPagas = parcelasTitulo.every(p => p.status === 'Paga');
      if (todasPagas && titulo.status !== 'Pago') {
        console.log(`🎉 Todas parcelas pagas! Atualizando título ${titulo.numero_titulo} para PAGO`);
        const dataHoje = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
        await base44.entities.Titulo.update(titulo.id, { status: 'Pago', data_pagamento: dataHoje });
        titulo.status = 'Pago';
        continue;
      }
    }
    
    // Se já está pago, não recalcular
    if (titulo.status === 'Pago') {
      continue;
    }
    
    if (!titulo.data_vencimento) {
      continue;
    }
    
    const dataVencimento = new Date(titulo.data_vencimento);
    dataVencimento.setHours(0, 0, 0, 0);
    
    const statusAtual = titulo.status;
    const statusCorreto = dataVencimento < hoje ? 'Em Atraso' : 'Aberto';
    
    // Atualizar apenas se o status estiver errado
    if (statusAtual !== statusCorreto && statusAtual !== 'Pago' && statusAtual !== 'Cancelado') {
      console.log(`🔄 Corrigindo status do título ${titulo.numero_titulo}: ${statusAtual} → ${statusCorreto}`);
      await base44.entities.Titulo.update(titulo.id, { status: statusCorreto });
      titulo.status = statusCorreto; // Atualizar localmente também
    }
  }
  
  const interacoes = await base44.entities.Interacao.filter({ sacado_id: sacadoId });
  
  console.log('📊 Total de títulos encontrados:', titulos.length);
  console.log('📊 Títulos detalhados:', titulos.map(t => ({
    numero: t.numero_titulo,
    status: t.status,
    valor: t.valor_nominal
  })));

  // Calcular métricas de títulos (APENAS títulos REALMENTE em atraso)
  const qtdTotal = titulos.length;
  
  // NOVO: Filtrar títulos realmente em atraso (considerar parcelas pagas)
  const titulosAbertoAtrasados = titulos.filter(t => {
    if (t.status !== 'Em Atraso') return false;
    
    // Verificar se TODAS as parcelas deste título estão pagas
    const parcelasTitulo = parcelas.filter(p => p.titulo_id === t.id);
    if (parcelasTitulo.length > 0) {
      const todasPagas = parcelasTitulo.every(p => p.status === 'Paga');
      if (todasPagas) return false; // Título não está realmente em atraso
    }
    
    return true;
  }).length;
  const titulosPagosComAtraso = titulos.filter(t => t.flag_pago_com_atraso).length;
  const titulosComConflito = titulos.filter(t => t.flag_conflito).length;
  const titulosComDuvida = titulos.filter(t => t.flag_duvida_cobranca).length;

  // Calcular percentuais
  const percProblematicos = qtdTotal > 0 
    ? ((titulosAbertoAtrasados + titulosPagosComAtraso) / qtdTotal) * 100 
    : 0;
  const percConflituosos = qtdTotal > 0 
    ? (titulosComConflito / qtdTotal) * 100 
    : 0;
  const percDuvidas = qtdTotal > 0 
    ? (titulosComDuvida / qtdTotal) * 100 
    : 0;

  // Calcular métricas de interações
  const somaInteracoes = interacoes.length;
  const somaConflitos = interacoes.filter(i => 
    i.tipos_interacao?.some(t => t.includes('Conflito'))
  ).length;
  const somaDuvidas = interacoes.filter(i => 
    i.tipos_interacao?.some(t => t.includes('Dúvida'))
  ).length;

  // Calcular índice de atrito do sacado
  const pesoTotalAtrito = interacoes.reduce((sum, i) => sum + (i.peso_atrito || 0), 0);
  const indiceAtrito = somaInteracoes > 0 
    ? (pesoTotalAtrito / somaInteracoes) * 10 // Normalizar para 0-100
    : 0;

  const interacoesPorTitulo = qtdTotal > 0 
    ? somaInteracoes / qtdTotal 
    : 0;

  // Calcular valor em aberto
  const valorEmAberto = titulos
    .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
    .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

  // Calcular health do sacado
  const sacadoAtualizado = {
    ...sacado,
    quantidade_titulos_total: qtdTotal,
    titulos_aberto_atrasados: titulosAbertoAtrasados,
    titulos_pagos_com_atraso: titulosPagosComAtraso,
    percentual_problematicos: percProblematicos,
    percentual_conflituosos: percConflituosos,
    percentual_titulos_duvida: percDuvidas,
    soma_interacoes: somaInteracoes,
    soma_conflitos: somaConflitos,
    soma_duvidas: somaDuvidas,
    indice_atrito: indiceAtrito,
    interacoes_por_titulo: interacoesPorTitulo,
    valor_em_aberto: valorEmAberto,
  };



  // IMPORTANTE: Verificar bloqueio ANTES de atualizar o sacado
  console.log('🔍 Verificando bloqueio do SACADO ANTES de calcular health...');
  const { verificarBloqueioSacado } = await import('./bloqueioAutomatico');
  const resultadoBloqueio = await verificarBloqueioSacado(sacadoId);
  
  // Se foi desbloqueado, buscar sacado atualizado
  let sacadoFinal = sacadoAtualizado;
  if (resultadoBloqueio?.desbloqueado) {
    const sacadoDesbloqueado = await base44.entities.Sacado.list().then(list => list.find(s => s.id === sacadoId));
    sacadoFinal = { ...sacadoAtualizado, bloqueado: false };
    console.log('✅ Sacado desbloqueado, recalculando health com bloqueado=false');
  }

  // RECALCULAR HEALTH COM SACADO JÁ DESBLOQUEADO
  const healthFinal = await calcularHealthSacado(sacadoFinal, interacoes, titulos, parcelas);

  console.log('═══════════════════════════════════════════════════');
  console.log('📊 RESULTADO FINAL DO CÁLCULO:');
  console.log('  Sacado:', sacado.nome);
  console.log('  Health calculado:', healthFinal);
  console.log('  Bloqueado:', sacadoFinal.bloqueado);
  console.log('  Títulos em atraso:', titulosAbertoAtrasados);
  console.log('  Total de títulos:', qtdTotal);
  console.log('═══════════════════════════════════════════════════');

  // Atualizar sacado com health correto E DESBLOQUEIO SE SAUDÁVEL
  const deveDesbloquear = healthFinal === 'Saudável' || healthFinal === 'Atenção';
  
  try {
    await base44.entities.Sacado.update(sacadoId, {
      quantidade_titulos_total: qtdTotal,
      titulos_aberto_atrasados: titulosAbertoAtrasados,
      titulos_pagos_com_atraso: titulosPagosComAtraso,
      percentual_problematicos: percProblematicos,
      percentual_conflituosos: percConflituosos,
      percentual_titulos_duvida: percDuvidas,
      soma_interacoes: somaInteracoes,
      soma_conflitos: somaConflitos,
      soma_duvidas: somaDuvidas,
      indice_atrito: indiceAtrito,
      interacoes_por_titulo: interacoesPorTitulo,
      valor_em_aberto: valorEmAberto,
      health_sacado: healthFinal,
      flag_sacado_critico: healthFinal === 'Crítico',
      flag_sacado_atencao: healthFinal === 'Atenção',
      flag_sacado_saudavel: healthFinal === 'Saudável',
      flag_critico: healthFinal === 'Crítico',
      flag_atencao: healthFinal === 'Atenção',
      flag_saudavel: healthFinal === 'Saudável',
      // FORÇAR DESBLOQUEIO se health não é crítico
      ...(deveDesbloquear ? {
        bloqueado: false,
        data_bloqueio: null,
        motivo_bloqueio: null,
      } : {}),
    });
    console.log('✅ Sacado atualizado com health correto:', sacado.nome);
    if (deveDesbloquear) {
      console.log('🔓 Sacado desbloqueado automaticamente (health:', healthFinal, ')');
    }
  } catch (error) {
    console.error('❌ ERRO ao atualizar sacado:', error);
    throw error;
  }

  // Verificar bloqueio do CEDENTE (considera a soma dos sacados)
  if (sacado.cedente_id) {
    console.log('🔍 Verificando bloqueio do CEDENTE...');
    const { verificarBloqueioAutomatico } = await import('./bloqueioAutomatico');
    await verificarBloqueioAutomatico(sacado.cedente_id);
  }

  return { ...sacadoFinal, health_sacado: healthFinal };
};

/**
 * Recalcula todas as métricas de sacados críticos para um CEDENTE
 * Considera health_sacado (não as flags legadas)
 * VALOR EM ABERTO AGORA É CALCULADO DIRETAMENTE DOS TÍTULOS
 */
export const recalcularMetricasCedente = async (cedenteId) => {
  console.log('');
  console.log('╔═══════════════════════════════════════════════════╗');
  console.log('║   RECÁLCULO MÉTRICAS CEDENTE                      ║');
  console.log('╚═══════════════════════════════════════════════════╝');
  console.log('');
  
  const cedente = await base44.entities.Cedente.list().then(list => list.find(c => c.id === cedenteId));
  if (!cedente) {
    console.log('❌ Cedente não encontrado:', cedenteId);
    return null;
  }

  console.log('📋 Cedente:', cedente.nome);

  const sacados = await base44.entities.Sacado.filter({ cedente_id: cedenteId });
  const interacoes = await base44.entities.Interacao.filter({ cedente_id: cedenteId });
  const titulos = await base44.entities.Titulo.filter({ cedente_id: cedenteId });
  const todasParcelas = await base44.entities.Parcela.list();
  const tituloIds = titulos.map(t => t.id);
  const parcelas = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));
  
  console.log('📊 Dados carregados:', {
    totalSacados: sacados.length,
    totalTitulos: titulos.length,
    totalParcelas: parcelas.length
  });

  // CALCULAR ARQUÉTIPO DINÂMICO baseado em crédito + neurociência
  const arquetipoCalculado = calcularArquetipoCedente(cedente, titulos, interacoes, sacados);

  // Contar sacados por health_sacado
  const criticos = sacados.filter(s => s.health_sacado === 'Crítico' || s.flag_sacado_critico).length;
  const atencao = sacados.filter(s => s.health_sacado === 'Atenção' || s.flag_sacado_atencao).length;
  const saudaveis = sacados.filter(s => s.health_sacado === 'Saudável' || s.flag_sacado_saudavel).length;
  const total = sacados.length;

  const percCriticos = total > 0 ? (criticos / total) * 100 : 0;
  const percAtencao = total > 0 ? (atencao / total) * 100 : 0;
  const percSaudaveis = total > 0 ? (saudaveis / total) * 100 : 0;

  // Calcular média de índice de atrito dos sacados
  const mediaIndiceAtrito = total > 0
    ? sacados.reduce((sum, s) => sum + (s.indice_atrito || 0), 0) / total
    : 0;

  // Calcular média de percentual problemáticos
  const mediaPercentualProblematicos = total > 0
    ? sacados.reduce((sum, s) => sum + (s.percentual_problematicos || 0), 0) / total
    : 0;

  // Métricas de interações do cedente
  const totalInteracoes = interacoes.length;
  const totalConflitos = interacoes.filter(i => 
    i.tipos_interacao?.some(t => t.includes('Conflito'))
  ).length;

  // CORRIGIDO: Calcular valor em aberto diretamente dos TÍTULOS do cedente
  const valorEmAberto = titulos
    .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
    .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

  const percLimiteUtilizado = cedente.limite_credito > 0
    ? (valorEmAberto / cedente.limite_credito) * 100
    : 0;

  // Calcular health do cedente considerando sacados críticos e títulos
  const cedenteAtualizado = {
    ...cedente,
    quantidade_sacados: total,
    sacados_criticos: criticos,
    sacados_atencao: atencao,
    sacados_saudaveis: saudaveis,
    percentual_sacados_criticos: percCriticos,
    percentual_sacados_atencao: percAtencao,
    percentual_sacados_saudaveis: percSaudaveis,
    media_indice_atrito: mediaIndiceAtrito,
    media_percentual_problematicos: mediaPercentualProblematicos,
    interacoes_totais: totalInteracoes,
    conflitos_totais: totalConflitos,
    valor_em_aberto: valorEmAberto,
    percentual_limite_utilizado: percLimiteUtilizado,
  };
  
  const health = await calcularHealthCedente(cedenteAtualizado, sacados, titulos, parcelas);

  console.log('🔍 DEBUG CEDENTE:', {
    cedenteId,
    cedenteNome: cedente.nome,
    health,
    criticos,
    total
  });

  // NOVA LÓGICA: Verificar bloqueio baseado em sacados críticos
  console.log('🔍 Verificando bloqueio do CEDENTE (nova lógica)...');
  await verificarBloqueioAutomatico(cedenteId, titulos);

  // Atualizar cedente com apenas os campos necessários
  try {
    await base44.entities.Cedente.update(cedenteId, {
      quantidade_sacados: total,
      sacados_criticos: criticos,
      sacados_atencao: atencao,
      sacados_saudaveis: saudaveis,
      percentual_sacados_criticos: percCriticos,
      percentual_sacados_atencao: percAtencao,
      percentual_sacados_saudaveis: percSaudaveis,
      media_indice_atrito: mediaIndiceAtrito,
      media_percentual_problematicos: mediaPercentualProblematicos,
      interacoes_totais: totalInteracoes,
      conflitos_totais: totalConflitos,
      valor_em_aberto: valorEmAberto,
      percentual_limite_utilizado: percLimiteUtilizado,
      health_cedente: health,
      arquetipo_sugerido: arquetipoCalculado, // Arquétipo fluido calculado automaticamente
    });
    console.log('✅ Cedente atualizado com sucesso:', cedente.nome);
    console.log('🎯 Arquétipo atualizado para:', arquetipoCalculado);
  } catch (error) {
    console.error('❌ ERRO ao atualizar cedente:', error);
    throw error;
  }

  return { ...cedenteAtualizado, health_cedente: health };
};

/**
 * Exclui um título e atualiza todas as métricas relacionadas
 * LIMPEZA COMPLETA DE TODOS OS DADOS RELACIONADOS
 */
export const excluirTituloComConsistencia = async (titulo, cedentes, sacados, titulos) => {
  console.log('═══════════════════════════════════════════════════');
  console.log('🗑️ INICIANDO EXCLUSÃO COMPLETA DO TÍTULO:', titulo.numero_titulo);
  console.log('═══════════════════════════════════════════════════');
  
  const cedenteId = titulo.cedente_id;
  const sacadoId = titulo.sacado_id;
  const tituloId = titulo.id;
  
  // 1. Excluir TODAS as parcelas do título
  console.log('🗑️ Excluindo parcelas...');
  const todasParcelas = await base44.entities.Parcela.list();
  const parcelasTitulo = todasParcelas.filter(p => p.titulo_id === tituloId);
  if (parcelasTitulo.length > 0) {
    await Promise.all(parcelasTitulo.map(p => base44.entities.Parcela.delete(p.id)));
    console.log(`  ✅ ${parcelasTitulo.length} parcela(s) excluída(s)`);
  }
  
  // 2. Excluir interações relacionadas ao título
  console.log('🗑️ Excluindo interações do título...');
  const interacoesTitulo = await base44.entities.Interacao.filter({ titulo_id: tituloId });
  if (interacoesTitulo.length > 0) {
    await Promise.all(interacoesTitulo.map(i => base44.entities.Interacao.delete(i.id)));
    console.log(`  ✅ ${interacoesTitulo.length} interação(ões) excluída(s)`);
  }
  
  // 3. Excluir o título
  console.log('🗑️ Excluindo título...');
  await base44.entities.Titulo.delete(tituloId);
  console.log('  ✅ Título excluído');

  // 4. Limpar TODAS as oportunidades do cedente (recalcular do zero)
  if (cedenteId) {
    console.log('🗑️ Limpando oportunidades do cedente...');
    const oportunidades = await base44.entities.Oportunidade.filter({ cedente_id: cedenteId });
    if (oportunidades.length > 0) {
      await Promise.all(oportunidades.map(o => base44.entities.Oportunidade.delete(o.id)));
      console.log(`  ✅ ${oportunidades.length} oportunidade(s) excluída(s)`);
    }
  }

  // 5. Limpar alertas relacionados ao título ou que podem estar desatualizados
  if (cedenteId) {
    console.log('🗑️ Limpando alertas desatualizados...');
    const alertas = await base44.entities.Alerta.filter({ cedente_id: cedenteId });
    // Excluir alertas "Novo" que podem estar desatualizados
    const alertasNovos = alertas.filter(a => a.status === 'Novo');
    if (alertasNovos.length > 0) {
      await Promise.all(alertasNovos.map(a => base44.entities.Alerta.delete(a.id)));
      console.log(`  ✅ ${alertasNovos.length} alerta(s) limpo(s)`);
    }
  }

  // 6. Recalcular métricas do sacado
  if (sacadoId) {
    console.log('🔄 Recalculando métricas do sacado...');
    await recalcularMetricasSacado(sacadoId);
  }

  // 7. Recalcular métricas do cedente
  if (cedenteId) {
    console.log('🔄 Recalculando métricas do cedente...');
    await recalcularMetricasCedente(cedenteId);
  }
  
  console.log('═══════════════════════════════════════════════════');
  console.log('✅ EXCLUSÃO COMPLETA FINALIZADA');
  console.log('═══════════════════════════════════════════════════');
};

/**
 * Exclui um sacado e todos os dados relacionados (EXCLUSÃO EM CASCATA COMPLETA)
 */
export const excluirSacadoComConsistencia = async (sacado) => {
  console.log('═══════════════════════════════════════════════════');
  console.log('🗑️ INICIANDO EXCLUSÃO COMPLETA DO SACADO:', sacado.nome);
  console.log('═══════════════════════════════════════════════════');
  
  const sacadoId = sacado.id;
  const cedenteId = sacado.cedente_id;
  
  // 1. Buscar todos os dados relacionados
  const [titulosSacado, interacoes, notas, tarefas, arquivos, dadosSerasa, todasParcelas] = await Promise.all([
    base44.entities.Titulo.filter({ sacado_id: sacadoId }),
    base44.entities.Interacao.filter({ sacado_id: sacadoId }),
    base44.entities.Nota.filter({ entidade_id: sacadoId, tipo_entidade: 'Sacado' }),
    base44.entities.Tarefa.filter({ entidade_id: sacadoId, tipo_entidade: 'Sacado' }),
    base44.entities.Arquivo.filter({ entidade_id: sacadoId, tipo_entidade: 'Sacado' }),
    base44.entities.DadosSerasa.filter({ entidade_id: sacadoId, tipo_entidade: 'Sacado' }),
    base44.entities.Parcela.list()
  ]);

  console.log('📊 Dados encontrados:', {
    titulos: titulosSacado.length,
    interacoes: interacoes.length,
    notas: notas.length,
    tarefas: tarefas.length,
    arquivos: arquivos.length,
    dadosSerasa: dadosSerasa.length
  });

  // 2. Buscar parcelas dos títulos do sacado
  const tituloIds = titulosSacado.map(t => t.id);
  const parcelasSacado = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));

  // 3. Excluir tudo em cascata
  console.log('🗑️ Excluindo dados em cascata...');
  const deletions = [
    ...parcelasSacado.map(p => base44.entities.Parcela.delete(p.id)),
    ...titulosSacado.map(t => base44.entities.Titulo.delete(t.id)),
    ...interacoes.map(i => base44.entities.Interacao.delete(i.id)),
    ...notas.map(n => base44.entities.Nota.delete(n.id)),
    ...tarefas.map(t => base44.entities.Tarefa.delete(t.id)),
    ...arquivos.map(a => base44.entities.Arquivo.delete(a.id)),
    ...dadosSerasa.map(d => base44.entities.DadosSerasa.delete(d.id))
  ];

  await Promise.all(deletions);
  console.log('  ✅ Dados relacionados excluídos');

  // 4. Excluir o sacado
  await base44.entities.Sacado.delete(sacadoId);
  console.log('  ✅ Sacado excluído');

  // 5. Limpar oportunidades do cedente (precisam ser recalculadas)
  if (cedenteId) {
    const oportunidades = await base44.entities.Oportunidade.filter({ cedente_id: cedenteId });
    if (oportunidades.length > 0) {
      await Promise.all(oportunidades.map(o => base44.entities.Oportunidade.delete(o.id)));
      console.log(`  ✅ ${oportunidades.length} oportunidade(s) do cedente limpas`);
    }
  }

  // 6. Recalcular métricas do cedente
  if (cedenteId) {
    console.log('🔄 Recalculando métricas do cedente...');
    await recalcularMetricasCedente(cedenteId);
  }
  
  console.log('═══════════════════════════════════════════════════');
  console.log('✅ EXCLUSÃO DO SACADO FINALIZADA');
  console.log('═══════════════════════════════════════════════════');
};

/**
 * Exclui um cedente e todos os dados relacionados (EXCLUSÃO EM CASCATA COMPLETA)
 */
export const excluirCedenteComConsistencia = async (cedenteId) => {
  console.log('═══════════════════════════════════════════════════');
  console.log('🗑️ INICIANDO EXCLUSÃO COMPLETA DO CEDENTE:', cedenteId);
  console.log('═══════════════════════════════════════════════════');
  
  // Helper para deletar com segurança (ignora erros de item não encontrado)
  const safeDelete = async (entity, id) => {
    try {
      await entity.delete(id);
      return true;
    } catch (error) {
      console.log(`  ⚠️ Não foi possível deletar item ${id}:`, error.message);
      return false;
    }
  };

  // Helper para buscar com segurança
  const safeFilter = async (entity, filter) => {
    try {
      return await entity.filter(filter);
    } catch (error) {
      console.log(`  ⚠️ Erro ao buscar:`, error.message);
      return [];
    }
  };

  const safeList = async (entity) => {
    try {
      return await entity.list();
    } catch (error) {
      console.log(`  ⚠️ Erro ao listar:`, error.message);
      return [];
    }
  };

  try {
    // 1. Buscar todos os dados relacionados de TODAS as entidades
    // NOTA: Filtros com múltiplos campos precisam ser buscados separadamente e filtrados no cliente
    const [sacados, titulos, interacoes, alertas, todasNotas, todasTarefas, visitas, parcelas, oportunidades, todosArquivos, todosDadosSerasa] = await Promise.all([
      safeFilter(base44.entities.Sacado, { cedente_id: cedenteId }),
      safeFilter(base44.entities.Titulo, { cedente_id: cedenteId }),
      safeFilter(base44.entities.Interacao, { cedente_id: cedenteId }),
      safeFilter(base44.entities.Alerta, { cedente_id: cedenteId }),
      safeList(base44.entities.Nota),
      safeList(base44.entities.Tarefa),
      safeFilter(base44.entities.VisitaEmLoco, { cedente_id: cedenteId }),
      safeList(base44.entities.Parcela),
      safeFilter(base44.entities.Oportunidade, { cedente_id: cedenteId }),
      safeList(base44.entities.Arquivo),
      safeList(base44.entities.DadosSerasa),
    ]);
    
    // Filtrar notas, tarefas, arquivos e dados serasa do cedente no cliente
    const notas = todasNotas.filter(n => n.entidade_id === cedenteId && n.tipo_entidade === 'Cedente');
    const tarefas = todasTarefas.filter(t => t.entidade_id === cedenteId && t.tipo_entidade === 'Cedente');
    const arquivos = todosArquivos.filter(a => a.entidade_id === cedenteId && a.tipo_entidade === 'Cedente');
    const dadosSerasa = todosDadosSerasa.filter(d => d.entidade_id === cedenteId && d.tipo_entidade === 'Cedente');

    console.log('📊 Dados encontrados:', {
      sacados: sacados.length,
      titulos: titulos.length,
      interacoes: interacoes.length,
      alertas: alertas.length,
      notas: notas.length,
      tarefas: tarefas.length,
      visitas: visitas.length,
      oportunidades: oportunidades.length,
      arquivos: arquivos.length,
      dadosSerasa: dadosSerasa.length
    });

    // 2. Buscar parcelas dos títulos do cedente
    const tituloIds = titulos.map(t => t.id);
    const parcelasCedente = parcelas.filter(p => tituloIds.includes(p.titulo_id));

    // 3. Buscar dados dos sacados (notas, tarefas, arquivos, serasa)
    const sacadoIds = sacados.map(s => s.id);
    let todasNotasSacados = [];
    let todasTarefasSacados = [];
    let todosArquivosSacados = [];
    let todosSerasaSacados = [];

    if (sacadoIds.length > 0) {
      // Filtrar dados dos sacados a partir das listas já carregadas
      todasNotasSacados = todasNotas.filter(n => sacadoIds.includes(n.entidade_id) && n.tipo_entidade === 'Sacado');
      todasTarefasSacados = todasTarefas.filter(t => sacadoIds.includes(t.entidade_id) && t.tipo_entidade === 'Sacado');
      todosArquivosSacados = todosArquivos.filter(a => sacadoIds.includes(a.entidade_id) && a.tipo_entidade === 'Sacado');
      todosSerasaSacados = todosDadosSerasa.filter(d => sacadoIds.includes(d.entidade_id) && d.tipo_entidade === 'Sacado');
    }

    // 4. Excluir tudo em cascata - ordem importa!
    console.log('🗑️ Excluindo dados em cascata...');
    
    // Primeiro: parcelas e interações (dependem de títulos)
    if (parcelasCedente.length > 0 || interacoes.length > 0) {
      await Promise.all([
        ...parcelasCedente.map(p => safeDelete(base44.entities.Parcela, p.id)),
        ...interacoes.map(i => safeDelete(base44.entities.Interacao, i.id)),
      ]);
      console.log('  ✅ Fase 1: Parcelas e interações excluídas');
    }
    
    // Segundo: títulos
    if (titulos.length > 0) {
      await Promise.all(titulos.map(t => safeDelete(base44.entities.Titulo, t.id)));
      console.log('  ✅ Fase 2: Títulos excluídos');
    }
    
    // Terceiro: dados relacionados aos sacados
    const dadosSacados = [...todasNotasSacados, ...todasTarefasSacados, ...todosArquivosSacados, ...todosSerasaSacados];
    if (dadosSacados.length > 0) {
      await Promise.all([
        ...todasNotasSacados.map(n => safeDelete(base44.entities.Nota, n.id)),
        ...todasTarefasSacados.map(t => safeDelete(base44.entities.Tarefa, t.id)),
        ...todosArquivosSacados.map(a => safeDelete(base44.entities.Arquivo, a.id)),
        ...todosSerasaSacados.map(d => safeDelete(base44.entities.DadosSerasa, d.id)),
      ]);
      console.log('  ✅ Fase 3: Dados dos sacados excluídos');
    }
    
    // Quarto: sacados
    if (sacados.length > 0) {
      await Promise.all(sacados.map(s => safeDelete(base44.entities.Sacado, s.id)));
      console.log('  ✅ Fase 4: Sacados excluídos');
    }
    
    // Quinto: dados do cedente
    const dadosCedente = [...alertas, ...notas, ...tarefas, ...visitas, ...oportunidades, ...arquivos, ...dadosSerasa];
    if (dadosCedente.length > 0) {
      await Promise.all([
        ...alertas.map(a => safeDelete(base44.entities.Alerta, a.id)),
        ...notas.map(n => safeDelete(base44.entities.Nota, n.id)),
        ...tarefas.map(t => safeDelete(base44.entities.Tarefa, t.id)),
        ...visitas.map(v => safeDelete(base44.entities.VisitaEmLoco, v.id)),
        ...oportunidades.map(o => safeDelete(base44.entities.Oportunidade, o.id)),
        ...arquivos.map(a => safeDelete(base44.entities.Arquivo, a.id)),
        ...dadosSerasa.map(d => safeDelete(base44.entities.DadosSerasa, d.id)),
      ]);
      console.log('  ✅ Fase 5: Dados do cedente excluídos');
    }

    // 5. Excluir o cedente
    await base44.entities.Cedente.delete(cedenteId);
    console.log('  ✅ Cedente excluído');
    
    console.log('═══════════════════════════════════════════════════');
    console.log('✅ EXCLUSÃO DO CEDENTE FINALIZADA');
    console.log('═══════════════════════════════════════════════════');
  } catch (error) {
    console.error('❌ ERRO na exclusão do cedente:', error);
    throw new Error(`Erro ao excluir cedente: ${error.message}`);
  }
};

/**
 * Exclui uma interação e recalcula métricas de atrito e health
 */
export const excluirInteracaoComConsistencia = async (interacao, cedentes, sacados, todasInteracoes) => {
  // 1. Excluir a interação
  await base44.entities.Interacao.delete(interacao.id);

  // 2. Recalcular métricas do sacado (se houver)
  if (interacao.sacado_id) {
    await recalcularMetricasSacado(interacao.sacado_id);
  }

  // 3. Recalcular métricas do cedente
  if (interacao.cedente_id) {
    await recalcularMetricasCedente(interacao.cedente_id);
  }
};

/**
 * Atualiza o health de um sacado e recalcula métricas do cedente
 * DEPRECATED: Use recalcularMetricasSacado para recálculo completo
 */
export const atualizarHealthSacado = async (sacadoId, novoHealth) => {
  return await recalcularMetricasSacado(sacadoId);
};

/**
 * Recalcula todas as métricas de sacados críticos para um cedente
 * DEPRECATED: Use recalcularMetricasCedente para recálculo completo
 */
export const recalcularSacadosCriticos = async (cedenteId) => {
  return await recalcularMetricasCedente(cedenteId);
};

export default {
  recalcularMetricasSacado,
  recalcularMetricasCedente,
  excluirTituloComConsistencia,
  excluirSacadoComConsistencia,
  excluirCedenteComConsistencia,
  excluirInteracaoComConsistencia,
  atualizarHealthSacado,
  recalcularSacadosCriticos,
};