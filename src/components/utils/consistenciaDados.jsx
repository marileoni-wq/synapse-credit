import { base44 } from "@/api/base44Client";
import { calcularHealthSacado, calcularHealthCedente } from "./healthCalculator";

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
  const sacado = await base44.entities.Sacado.list().then(list => list.find(s => s.id === sacadoId));
  if (!sacado) return null;

  // Buscar dados relacionados
  const titulos = await base44.entities.Titulo.filter({ sacado_id: sacadoId });
  const interacoes = await base44.entities.Interacao.filter({ sacado_id: sacadoId });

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

  const health = calcularHealthSacado(sacadoAtualizado, interacoes);

  // Atualizar sacado
  await base44.entities.Sacado.update(sacadoId, {
    ...sacadoAtualizado,
    health_sacado: health,
    flag_sacado_critico: health === 'Crítico',
    flag_sacado_atencao: health === 'Atenção',
    flag_sacado_saudavel: health === 'Saudável',
    // Manter flags legadas
    flag_critico: health === 'Crítico',
    flag_atencao: health === 'Atenção',
    flag_saudavel: health === 'Saudável',
  });

  return { ...sacadoAtualizado, health_sacado: health };
};

/**
 * Recalcula todas as métricas de sacados críticos para um CEDENTE
 * Considera health_sacado (não as flags legadas)
 */
export const recalcularMetricasCedente = async (cedenteId) => {
  const cedente = await base44.entities.Cedente.list().then(list => list.find(c => c.id === cedenteId));
  if (!cedente) return null;

  const sacados = await base44.entities.Sacado.filter({ cedente_id: cedenteId });
  const interacoes = await base44.entities.Interacao.filter({ cedente_id: cedenteId });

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

  // Calcular valor em aberto total
  const valorEmAberto = sacados.reduce((sum, s) => sum + (s.valor_em_aberto || 0), 0);
  const percLimiteUtilizado = cedente.limite_credito > 0
    ? (valorEmAberto / cedente.limite_credito) * 100
    : 0;

  // Atualizar cedente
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

  // Calcular health do cedente considerando sacados críticos
  const health = calcularHealthCedente(cedenteAtualizado, sacados);

  await base44.entities.Cedente.update(cedenteId, {
    ...cedenteAtualizado,
    health_cedente: health,
  });

  return { ...cedenteAtualizado, health_cedente: health };
};

/**
 * Exclui um título e atualiza todas as métricas relacionadas
 */
export const excluirTituloComConsistencia = async (titulo, cedentes, sacados, titulos) => {
  const valorEmAberto = ['Aberto', 'Em Atraso'].includes(titulo.status) ? (titulo.valor_nominal || 0) : 0;
  
  // 1. Excluir o título
  await base44.entities.Titulo.delete(titulo.id);

  // 2. Recalcular métricas do sacado
  if (titulo.sacado_id) {
    await recalcularMetricasSacado(titulo.sacado_id);
  }

  // 3. Recalcular métricas do cedente
  if (titulo.cedente_id) {
    await recalcularMetricasCedente(titulo.cedente_id);
  }
};

/**
 * Exclui um sacado e atualiza todas as métricas do cedente
 */
export const excluirSacadoComConsistencia = async (sacado, titulos, cedentes) => {
  // 1. Verificar se há títulos vinculados
  const titulosSacado = titulos.filter(t => t.sacado_id === sacado.id);
  
  if (titulosSacado.length > 0) {
    throw new Error('Não é possível excluir um sacado que possui títulos vinculados. Exclua os títulos primeiro.');
  }

  // 2. Excluir o sacado
  await base44.entities.Sacado.delete(sacado.id);

  // 3. Recalcular métricas do cedente
  if (sacado.cedente_id) {
    await recalcularMetricasCedente(sacado.cedente_id);
  }
};

/**
 * Exclui um cedente e todos os dados relacionados
 */
export const excluirCedenteComConsistencia = async (cedenteId) => {
  try {
    // 1. Buscar todos os sacados e títulos do cedente
    const sacados = await base44.entities.Sacado.filter({ cedente_id: cedenteId });
    const titulos = await base44.entities.Titulo.filter({ cedente_id: cedenteId });
    
    if (sacados.length > 0 || titulos.length > 0) {
      throw new Error(`Não é possível excluir este cedente pois possui ${titulos.length} título(s) e ${sacados.length} sacado(s) vinculados. Exclua-os primeiro.`);
    }

    // 2. Excluir interações do cedente
    const interacoes = await base44.entities.Interacao.filter({ cedente_id: cedenteId });
    for (const interacao of interacoes) {
      await base44.entities.Interacao.delete(interacao.id);
    }

    // 3. Excluir alertas do cedente
    const alertas = await base44.entities.Alerta.filter({ cedente_id: cedenteId });
    for (const alerta of alertas) {
      await base44.entities.Alerta.delete(alerta.id);
    }

    // 4. Excluir notas do cedente
    const notas = await base44.entities.Nota.filter({ entidade_id: cedenteId, tipo_entidade: 'Cedente' });
    for (const nota of notas) {
      await base44.entities.Nota.delete(nota.id);
    }

    // 5. Excluir tarefas do cedente
    const tarefas = await base44.entities.Tarefa.filter({ entidade_id: cedenteId, tipo_entidade: 'Cedente' });
    for (const tarefa of tarefas) {
      await base44.entities.Tarefa.delete(tarefa.id);
    }

    // 6. Excluir visitas do cedente
    const visitas = await base44.entities.VisitaEmLoco.filter({ cedente_id: cedenteId });
    for (const visita of visitas) {
      await base44.entities.VisitaEmLoco.delete(visita.id);
    }

    // 7. Excluir o cedente
    await base44.entities.Cedente.delete(cedenteId);
    
    return { success: true };
  } catch (error) {
    console.error('Erro ao excluir cedente:', error);
    throw error;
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