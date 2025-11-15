import { base44 } from "@/api/base44Client";

/**
 * Sistema de Consistência de Dados - Synapse Credit
 * 
 * Garante que todas as exclusões e atualizações mantenham a integridade
 * referencial e recalculem métricas em tempo real.
 */

/**
 * Exclui um título e atualiza todas as métricas relacionadas
 */
export const excluirTituloComConsistencia = async (titulo, cedentes, sacados, titulos) => {
  const valorEmAberto = ['Aberto', 'Em Atraso'].includes(titulo.status) ? (titulo.valor_nominal || 0) : 0;
  
  // 1. Atualizar Cedente
  const cedente = cedentes.find(c => c.id === titulo.cedente_id);
  if (cedente) {
    const novoValorAbertoCedente = Math.max(0, (cedente.valor_em_aberto || 0) - valorEmAberto);
    const novoPercUtilizado = cedente.limite_credito > 0 
      ? (novoValorAbertoCedente / cedente.limite_credito) * 100 
      : 0;
    
    await base44.entities.Cedente.update(cedente.id, {
      valor_em_aberto: novoValorAbertoCedente,
      percentual_limite_utilizado: novoPercUtilizado,
    });
  }

  // 2. Atualizar Sacado
  const sacado = sacados.find(s => s.id === titulo.sacado_id);
  if (sacado) {
    const titulosSacado = titulos.filter(t => t.sacado_id === sacado.id && t.id !== titulo.id);
    const novoValorAbertoSacado = titulosSacado
      .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    // Se não tem mais títulos, recalcular flags de health
    const novaQtdTitulos = Math.max(0, (sacado.quantidade_titulos_total || 0) - 1);
    
    await base44.entities.Sacado.update(sacado.id, {
      valor_em_aberto: novoValorAbertoSacado,
      quantidade_titulos_total: novaQtdTitulos,
    });
  }

  // 3. Excluir o título
  await base44.entities.Titulo.delete(titulo.id);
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

  // 2. Atualizar métricas do cedente
  const cedente = cedentes.find(c => c.id === sacado.cedente_id);
  if (cedente) {
    const sacadosCedente = await base44.entities.Sacado.filter({ cedente_id: cedente.id });
    const sacadosRestantes = sacadosCedente.filter(s => s.id !== sacado.id);
    
    const criticos = sacadosRestantes.filter(s => s.flag_critico).length;
    const atencao = sacadosRestantes.filter(s => s.flag_atencao).length;
    const saudaveis = sacadosRestantes.filter(s => s.flag_saudavel).length;
    const total = sacadosRestantes.length;
    
    await base44.entities.Cedente.update(cedente.id, {
      quantidade_sacados: total,
      sacados_criticos: criticos,
      sacados_atencao: atencao,
      sacados_saudaveis: saudaveis,
      percentual_sacados_criticos: total > 0 ? (criticos / total) * 100 : 0,
      percentual_sacados_atencao: total > 0 ? (atencao / total) * 100 : 0,
      percentual_sacados_saudaveis: total > 0 ? (saudaveis / total) * 100 : 0,
    });
  }

  // 3. Excluir o sacado
  await base44.entities.Sacado.delete(sacado.id);
};

/**
 * Exclui um cedente e todos os dados relacionados
 */
export const excluirCedenteComConsistencia = async (cedenteId) => {
  // 1. Buscar todos os sacados e títulos do cedente
  const sacados = await base44.entities.Sacado.filter({ cedente_id: cedenteId });
  const titulos = await base44.entities.Titulo.filter({ cedente_id: cedenteId });
  
  if (sacados.length > 0 || titulos.length > 0) {
    throw new Error(`Não é possível excluir um cedente que possui ${titulos.length} título(s) e ${sacados.length} sacado(s) vinculados. Exclua-os primeiro.`);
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

  // 4. Excluir o cedente
  await base44.entities.Cedente.delete(cedenteId);
};

/**
 * Exclui uma interação e recalcula métricas de atrito e health
 */
export const excluirInteracaoComConsistencia = async (interacao, cedentes, sacados, todasInteracoes) => {
  // 1. Recalcular métricas do cedente
  const cedente = cedentes.find(c => c.id === interacao.cedente_id);
  if (cedente) {
    const interacoesCedente = todasInteracoes.filter(
      i => i.cedente_id === cedente.id && i.id !== interacao.id
    );
    
    const totalInteracoes = interacoesCedente.length;
    const totalConflitos = interacoesCedente.filter(i => 
      i.tipos_interacao?.some(t => t.includes('Conflito'))
    ).length;
    
    // Recalcular índice de atrito
    const pesoTotalAtrito = interacoesCedente.reduce((sum, i) => sum + (i.peso_atrito || 0), 0);
    const indiceAtrito = totalInteracoes > 0 ? pesoTotalAtrito / totalInteracoes : 0;
    
    await base44.entities.Cedente.update(cedente.id, {
      interacoes_totais: totalInteracoes,
      conflitos_totais: totalConflitos,
      media_indice_atrito: indiceAtrito,
    });
  }

  // 2. Recalcular métricas do sacado (se houver)
  if (interacao.sacado_id) {
    const sacado = sacados.find(s => s.id === interacao.sacado_id);
    if (sacado) {
      const interacoesSacado = todasInteracoes.filter(
        i => i.sacado_id === sacado.id && i.id !== interacao.id
      );
      
      const totalInteracoesSacado = interacoesSacado.length;
      const totalConflitosSacado = interacoesSacado.filter(i => 
        i.tipos_interacao?.some(t => t.includes('Conflito'))
      ).length;
      
      const pesoTotalAtritoSacado = interacoesSacado.reduce((sum, i) => sum + (i.peso_atrito || 0), 0);
      const indiceAtritoSacado = totalInteracoesSacado > 0 ? pesoTotalAtritoSacado / totalInteracoesSacado : 0;
      
      await base44.entities.Sacado.update(sacado.id, {
        soma_interacoes: totalInteracoesSacado,
        soma_conflitos: totalConflitosSacado,
        indice_atrito: indiceAtritoSacado,
      });
    }
  }

  // 3. Excluir a interação
  await base44.entities.Interacao.delete(interacao.id);
};

/**
 * Recalcula todas as métricas de sacados críticos para um cedente
 */
export const recalcularSacadosCriticos = async (cedenteId) => {
  const sacados = await base44.entities.Sacado.filter({ cedente_id: cedenteId });
  
  const criticos = sacados.filter(s => s.flag_critico).length;
  const atencao = sacados.filter(s => s.flag_atencao).length;
  const saudaveis = sacados.filter(s => s.flag_saudavel).length;
  const total = sacados.length;
  
  const percCriticos = total > 0 ? (criticos / total) * 100 : 0;
  const percAtencao = total > 0 ? (atencao / total) * 100 : 0;
  const percSaudaveis = total > 0 ? (saudaveis / total) * 100 : 0;
  
  await base44.entities.Cedente.update(cedenteId, {
    quantidade_sacados: total,
    sacados_criticos: criticos,
    sacados_atencao: atencao,
    sacados_saudaveis: saudaveis,
    percentual_sacados_criticos: percCriticos,
    percentual_sacados_atencao: percAtencao,
    percentual_sacados_saudaveis: percSaudaveis,
  });
  
  return {
    total,
    criticos,
    atencao,
    saudaveis,
    percCriticos,
    percAtencao,
    percSaudaveis,
  };
};

/**
 * Atualiza o health de um sacado e recalcula métricas do cedente
 */
export const atualizarHealthSacado = async (sacadoId, novoHealth) => {
  const sacado = await base44.entities.Sacado.list().then(list => list.find(s => s.id === sacadoId));
  if (!sacado) return;
  
  // Atualizar flags do sacado
  await base44.entities.Sacado.update(sacadoId, {
    flag_critico: novoHealth === 'Crítico',
    flag_atencao: novoHealth === 'Atenção',
    flag_saudavel: novoHealth === 'Saudável',
  });
  
  // Recalcular métricas do cedente
  if (sacado.cedente_id) {
    await recalcularSacadosCriticos(sacado.cedente_id);
  }
};