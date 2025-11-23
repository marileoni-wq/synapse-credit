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

  console.log('🧮 CALCULANDO HEALTH...');
  const health = await calcularHealthSacado(sacadoAtualizado, interacoes, titulos, parcelas);

  console.log('═══════════════════════════════════════════════════');
  console.log('📊 RESULTADO DO CÁLCULO:');
  console.log('  Sacado:', sacado.nome);
  console.log('  Health calculado:', health);
  console.log('  Títulos em atraso:', titulosAbertoAtrasados);
  console.log('  Total de títulos:', qtdTotal);
  console.log('═══════════════════════════════════════════════════');

  // Atualizar sacado com apenas os campos necessários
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
      health_sacado: health,
      flag_sacado_critico: health === 'Crítico',
      flag_sacado_atencao: health === 'Atenção',
      flag_sacado_saudavel: health === 'Saudável',
      flag_critico: health === 'Crítico',
      flag_atencao: health === 'Atenção',
      flag_saudavel: health === 'Saudável',
    });
    console.log('✅ Sacado atualizado com sucesso:', sacado.nome);
  } catch (error) {
    console.error('❌ ERRO ao atualizar sacado:', error);
    throw error;
  }

  // CRÍTICO: Verificar parcelas vencidas
  const parcelasVencidas = parcelas.filter(p => {
    const dataVenc = new Date(p.data_vencimento);
    dataVenc.setHours(0, 0, 0, 0);
    return (p.status === 'Em Atraso' || (p.status !== 'Paga' && p.status !== 'Cancelada' && dataVenc < hoje));
  });

  console.log('📊 Parcelas vencidas detectadas:', parcelasVencidas.length);

  // CRÍTICO: Verificar bloqueio automático se sacado ficou crítico por título em atraso OU parcela vencida
  if (health === 'Crítico' && (titulosAbertoAtrasados > 0 || parcelasVencidas.length > 0)) {
    console.log('🚨 Sacado crítico - verificando bloqueio do cedente...');
    const todosTitulosCedente = await base44.entities.Titulo.filter({ cedente_id: sacado.cedente_id });
    await verificarBloqueioAutomatico(sacado.cedente_id, todosTitulosCedente);
  }

  return { ...sacadoAtualizado, health_sacado: health };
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

  // Verificar parcelas vencidas do cedente
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const parcelasVencidas = parcelas.filter(p => {
    const dataVenc = new Date(p.data_vencimento);
    dataVenc.setHours(0, 0, 0, 0);
    return p.status !== 'Paga' && p.status !== 'Cancelada' && dataVenc < hoje;
  });

  console.log('🔍 DEBUG CEDENTE:', {
    cedenteId,
    cedenteNome: cedente.nome,
    health,
    criticos,
    total,
    titulosEmAtraso: titulos.filter(t => t.status === 'Em Atraso').length,
    parcelasVencidas: parcelasVencidas.length
  });

  // CRÍTICO: Verificar bloqueio automático se cedente ficou crítico E tem títulos/parcelas atrasadas
  const titulosEmAtraso = titulos.filter(t => t.status === 'Em Atraso').length;
  if (health === 'Crítico' && (titulosEmAtraso > 0 || parcelasVencidas.length > 0)) {
    console.log('🚨 Cedente crítico com atrasos - verificando bloqueio...');
    await verificarBloqueioAutomatico(cedenteId, titulos);
  }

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
 */
export const excluirTituloComConsistencia = async (titulo, cedentes, sacados, titulos) => {
  const valorEmAberto = ['Aberto', 'Em Atraso'].includes(titulo.status) ? (titulo.valor_nominal || 0) : 0;
  
  // 1. Excluir parcelas do título PRIMEIRO
  const todasParcelas = await base44.entities.Parcela.list();
  const parcelasTitulo = todasParcelas.filter(p => p.titulo_id === titulo.id);
  await Promise.all(parcelasTitulo.map(p => base44.entities.Parcela.delete(p.id)));
  
  // 2. Excluir o título
  await base44.entities.Titulo.delete(titulo.id);

  // 3. Limpar oportunidades do War Room relacionadas ao cedente
  if (titulo.cedente_id) {
    const oportunidades = await base44.entities.Oportunidade.filter({ cedente_id: titulo.cedente_id });
    // Excluir oportunidades que podem ter sido afetadas
    await Promise.all(oportunidades.map(o => base44.entities.Oportunidade.delete(o.id)));
  }

  // 4. Recalcular métricas do sacado
  if (titulo.sacado_id) {
    await recalcularMetricasSacado(titulo.sacado_id);
  }

  // 5. Verificar bloqueio automático se título está em atraso
  if (titulo.status === 'Em Atraso' && titulo.cedente_id) {
    const todosTitulos = titulos.filter(t => t.cedente_id === titulo.cedente_id);
    await verificarBloqueioAutomatico(titulo.cedente_id, todosTitulos);
  }

  // 6. Recalcular métricas do cedente (agora vai buscar títulos automaticamente)
  if (titulo.cedente_id) {
    await recalcularMetricasCedente(titulo.cedente_id);
  }
};

/**
 * Exclui um sacado e todos os dados relacionados (EXCLUSÃO EM CASCATA)
 */
export const excluirSacadoComConsistencia = async (sacado) => {
  // 1. Buscar todos os dados relacionados
  const [titulosSacado, interacoes, notas, tarefas, todasParcelas] = await Promise.all([
    base44.entities.Titulo.filter({ sacado_id: sacado.id }),
    base44.entities.Interacao.filter({ sacado_id: sacado.id }),
    base44.entities.Nota.filter({ entidade_id: sacado.id, tipo_entidade: 'Sacado' }),
    base44.entities.Tarefa.filter({ entidade_id: sacado.id, tipo_entidade: 'Sacado' }),
    base44.entities.Parcela.list()
  ]);

  // 2. Buscar parcelas dos títulos do sacado
  const tituloIds = titulosSacado.map(t => t.id);
  const parcelasSacado = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));

  // 3. Excluir tudo em cascata
  const deletions = [
    ...parcelasSacado.map(p => base44.entities.Parcela.delete(p.id)),
    ...titulosSacado.map(t => base44.entities.Titulo.delete(t.id)),
    ...interacoes.map(i => base44.entities.Interacao.delete(i.id)),
    ...notas.map(n => base44.entities.Nota.delete(n.id)),
    ...tarefas.map(t => base44.entities.Tarefa.delete(t.id))
  ];

  await Promise.all(deletions);

  // 4. Excluir o sacado
  await base44.entities.Sacado.delete(sacado.id);

  // 5. Recalcular métricas do cedente
  if (sacado.cedente_id) {
    await recalcularMetricasCedente(sacado.cedente_id);
  }
};

/**
 * Exclui um cedente e todos os dados relacionados (EXCLUSÃO EM CASCATA)
 */
export const excluirCedenteComConsistencia = async (cedenteId) => {
  // 1. Buscar todos os dados relacionados
  const [sacados, titulos, interacoes, alertas, notas, tarefas, visitas, parcelas] = await Promise.all([
    base44.entities.Sacado.filter({ cedente_id: cedenteId }),
    base44.entities.Titulo.filter({ cedente_id: cedenteId }),
    base44.entities.Interacao.filter({ cedente_id: cedenteId }),
    base44.entities.Alerta.filter({ cedente_id: cedenteId }),
    base44.entities.Nota.filter({ entidade_id: cedenteId, tipo_entidade: 'Cedente' }),
    base44.entities.Tarefa.filter({ entidade_id: cedenteId, tipo_entidade: 'Cedente' }),
    base44.entities.VisitaEmLoco.filter({ cedente_id: cedenteId }),
    base44.entities.Parcela.list()
  ]);

  // 2. Buscar parcelas dos títulos do cedente
  const tituloIds = titulos.map(t => t.id);
  const parcelasCedente = parcelas.filter(p => tituloIds.includes(p.titulo_id));

  // 3. Excluir tudo em cascata
  const deletions = [
    ...parcelasCedente.map(p => base44.entities.Parcela.delete(p.id)),
    ...titulos.map(t => base44.entities.Titulo.delete(t.id)),
    ...sacados.map(s => base44.entities.Sacado.delete(s.id)),
    ...interacoes.map(i => base44.entities.Interacao.delete(i.id)),
    ...alertas.map(a => base44.entities.Alerta.delete(a.id)),
    ...notas.map(n => base44.entities.Nota.delete(n.id)),
    ...tarefas.map(t => base44.entities.Tarefa.delete(t.id)),
    ...visitas.map(v => base44.entities.VisitaEmLoco.delete(v.id))
  ];

  await Promise.all(deletions);

  // 4. Excluir o cedente
  await base44.entities.Cedente.delete(cedenteId);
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