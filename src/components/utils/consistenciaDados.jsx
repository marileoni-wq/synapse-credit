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
    if (!titulo.data_vencimento || titulo.status === 'Pago' || titulo.status === 'Cancelado') {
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

  // Calcular métricas de títulos
  const qtdTotal = titulos.length;
  const titulosAbertoAtrasados = titulos.filter(t => t.status === 'Em Atraso').length;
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

  // Atualizar sacado com health correto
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
    });
    console.log('✅ Sacado atualizado com health correto:', sacado.nome);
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
  
  // 1. Buscar todos os dados relacionados de TODAS as entidades
  const [sacados, titulos, interacoes, alertas, notas, tarefas, visitas, parcelas, oportunidades, arquivos, dadosSerasa, insightsIA] = await Promise.all([
    base44.entities.Sacado.filter({ cedente_id: cedenteId }),
    base44.entities.Titulo.filter({ cedente_id: cedenteId }),
    base44.entities.Interacao.filter({ cedente_id: cedenteId }),
    base44.entities.Alerta.filter({ cedente_id: cedenteId }),
    base44.entities.Nota.filter({ entidade_id: cedenteId, tipo_entidade: 'Cedente' }),
    base44.entities.Tarefa.filter({ entidade_id: cedenteId, tipo_entidade: 'Cedente' }),
    base44.entities.VisitaEmLoco.filter({ cedente_id: cedenteId }),
    base44.entities.Parcela.list(),
    base44.entities.Oportunidade.filter({ cedente_id: cedenteId }),
    base44.entities.Arquivo.filter({ entidade_id: cedenteId, tipo_entidade: 'Cedente' }),
    base44.entities.DadosSerasa.filter({ entidade_id: cedenteId, tipo_entidade: 'Cedente' }),
    base44.entities.InsightIA.list()
  ]);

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
  const [notasSacados, tarefasSacados, arquivosSacados, serasaSacados] = await Promise.all([
    Promise.all(sacadoIds.map(id => base44.entities.Nota.filter({ entidade_id: id, tipo_entidade: 'Sacado' }))),
    Promise.all(sacadoIds.map(id => base44.entities.Tarefa.filter({ entidade_id: id, tipo_entidade: 'Sacado' }))),
    Promise.all(sacadoIds.map(id => base44.entities.Arquivo.filter({ entidade_id: id, tipo_entidade: 'Sacado' }))),
    Promise.all(sacadoIds.map(id => base44.entities.DadosSerasa.filter({ entidade_id: id, tipo_entidade: 'Sacado' })))
  ]);

  const todasNotasSacados = notasSacados.flat();
  const todasTarefasSacados = tarefasSacados.flat();
  const todosArquivosSacados = arquivosSacados.flat();
  const todosSerasaSacados = serasaSacados.flat();

  // 4. Excluir tudo em cascata - ordem importa!
  console.log('🗑️ Excluindo dados em cascata...');
  
  // Primeiro: parcelas e interações (dependem de títulos)
  const deletionsFase1 = [
    ...parcelasCedente.map(p => base44.entities.Parcela.delete(p.id)),
    ...interacoes.map(i => base44.entities.Interacao.delete(i.id)),
  ];
  await Promise.all(deletionsFase1);
  console.log('  ✅ Fase 1: Parcelas e interações excluídas');
  
  // Segundo: títulos
  const deletionsFase2 = titulos.map(t => base44.entities.Titulo.delete(t.id));
  await Promise.all(deletionsFase2);
  console.log('  ✅ Fase 2: Títulos excluídos');
  
  // Terceiro: dados relacionados aos sacados
  const deletionsFase3 = [
    ...todasNotasSacados.map(n => base44.entities.Nota.delete(n.id)),
    ...todasTarefasSacados.map(t => base44.entities.Tarefa.delete(t.id)),
    ...todosArquivosSacados.map(a => base44.entities.Arquivo.delete(a.id)),
    ...todosSerasaSacados.map(d => base44.entities.DadosSerasa.delete(d.id)),
  ];
  await Promise.all(deletionsFase3);
  console.log('  ✅ Fase 3: Dados dos sacados excluídos');
  
  // Quarto: sacados
  const deletionsFase4 = sacados.map(s => base44.entities.Sacado.delete(s.id));
  await Promise.all(deletionsFase4);
  console.log('  ✅ Fase 4: Sacados excluídos');
  
  // Quinto: dados do cedente
  const deletionsFase5 = [
    ...alertas.map(a => base44.entities.Alerta.delete(a.id)),
    ...notas.map(n => base44.entities.Nota.delete(n.id)),
    ...tarefas.map(t => base44.entities.Tarefa.delete(t.id)),
    ...visitas.map(v => base44.entities.VisitaEmLoco.delete(v.id)),
    ...oportunidades.map(o => base44.entities.Oportunidade.delete(o.id)),
    ...arquivos.map(a => base44.entities.Arquivo.delete(a.id)),
    ...dadosSerasa.map(d => base44.entities.DadosSerasa.delete(d.id)),
  ];
  await Promise.all(deletionsFase5);
  console.log('  ✅ Fase 5: Dados do cedente excluídos');

  // 5. Excluir o cedente
  await base44.entities.Cedente.delete(cedenteId);
  console.log('  ✅ Cedente excluído');
  
  console.log('═══════════════════════════════════════════════════');
  console.log('✅ EXCLUSÃO DO CEDENTE FINALIZADA');
  console.log('═══════════════════════════════════════════════════');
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