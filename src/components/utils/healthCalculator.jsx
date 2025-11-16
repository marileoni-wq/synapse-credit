/**
 * Sistema de Cálculo de Health - Synapse Credit
 * 
 * Separa completamente o cálculo de health entre Sacado e Cedente.
 * Sacados têm métricas próprias que influenciam o Cedente.
 */

import { base44 } from "@/api/base44Client";

/**
 * Verifica se um sacado tem parcelas com 2+ dias de atraso
 */
async function verificarParcelasAtrasadas(sacadoId) {
  try {
    const parcelas = await base44.entities.Parcela.list();
    const hoje = new Date();
    
    const parcelasDoSacado = parcelas.filter(p => {
      // Buscar títulos do sacado para relacionar parcelas
      return p.status === 'Em Atraso';
    });
    
    const temAtrasoRelevante = parcelasDoSacado.some(p => {
      if (!p.data_vencimento) return false;
      const vencimento = new Date(p.data_vencimento);
      const diasAtraso = Math.floor((hoje - vencimento) / (1000 * 60 * 60 * 24));
      return diasAtraso >= 2;
    });
    
    return temAtrasoRelevante;
  } catch {
    return false;
  }
}

/**
 * Calcula o health do SACADO baseado apenas em suas próprias métricas
 * @param {Object} sacado - Objeto sacado com suas métricas
 * @param {Array} interacoes - Lista de todas as interações (será filtrada por sacado_id)
 * @returns {string} 'Crítico' | 'Atenção' | 'Saudável'
 */
async function calcularHealthSacado(sacado, interacoes = []) {
  let pontosCritico = 0;
  let pontosAtencao = 0;

  // NOVA REGRA: Parcela com 2+ dias de atraso = Sacado Crítico
  const temParcelaAtrasada = await verificarParcelasAtrasadas(sacado.id);
  if (temParcelaAtrasada) {
    return 'Crítico';
  }

  // REGRA ABSOLUTA: Mais de 2 interações críticas = Sacado Crítico (independente do setor)
  const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
  const totalInteracoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
  
  if (totalInteracoesCriticas > 2) {
    return 'Crítico';
  }

  // 1. ÍNDICE DE ATRITO DO SACADO (peso alto)
  const atrito = sacado.indice_atrito || 0;
  if (atrito >= 70) {
    pontosCritico += 3;
  } else if (atrito >= 40) {
    pontosAtencao += 2;
  }

  // 2. TÍTULOS PROBLEMÁTICOS (atraso + pagos com atraso)
  const percProblematicos = sacado.percentual_problematicos || 0;
  if (percProblematicos >= 60) {
    pontosCritico += 3;
  } else if (percProblematicos >= 30) {
    pontosAtencao += 2;
  }

  // 3. CONFLITOS
  const percConflituosos = sacado.percentual_conflituosos || 0;
  if (percConflituosos >= 40) {
    pontosCritico += 3;
  } else if (percConflituosos >= 20) {
    pontosAtencao += 1;
  }

  // 4. INTERAÇÕES CRÍTICAS RECENTES (últimos 30 dias)
  const interacoesRecentes = interacoesSacado.filter(i => {
    const dias = (new Date() - new Date(i.created_date)) / (1000 * 60 * 60 * 24);
    return dias <= 30;
  });
  
  const interacoesCriticasRecentes = interacoesRecentes.filter(i => i.e_critica).length;
  const totalRecentes = interacoesRecentes.length;

  if (totalRecentes > 0) {
    const percCriticas = (interacoesCriticasRecentes / totalRecentes) * 100;
    if (percCriticas >= 50) {
      pontosCritico += 3;
    } else if (percCriticas >= 25) {
      pontosAtencao += 2;
    }
  }

  // 5. INTERAÇÕES POSITIVAS (reduz risco)
  const interacoesPositivas = interacoesRecentes.filter(i => i.e_positiva).length;
  if (totalRecentes > 0) {
    const percPositivas = (interacoesPositivas / totalRecentes) * 100;
    if (percPositivas >= 70) {
      pontosAtencao = Math.max(0, pontosAtencao - 2);
      pontosCritico = Math.max(0, pontosCritico - 1);
    } else if (percPositivas >= 40) {
      pontosAtencao = Math.max(0, pontosAtencao - 1);
    }
  }

  // 6. TÍTULOS ATRASADOS ESPECÍFICOS
  const titulosAtrasados = sacado.titulos_aberto_atrasados || 0;
  const titulosTotal = sacado.quantidade_titulos_total || 0;
  if (titulosTotal > 0) {
    const percAtrasados = (titulosAtrasados / titulosTotal) * 100;
    if (percAtrasados >= 50) {
      pontosCritico += 2;
    } else if (percAtrasados >= 25) {
      pontosAtencao += 1;
    }
  }

  // 7. ENGAJAMENTO
  if (sacado.engajamento === 'Baixo') {
    pontosAtencao += 1;
  }

  // 8. INTERAÇÕES POR TÍTULO (excesso indica problema)
  const interacoesPorTitulo = sacado.interacoes_por_titulo || 0;
  if (interacoesPorTitulo >= 5) {
    pontosCritico += 2;
  } else if (interacoesPorTitulo >= 3) {
    pontosAtencao += 1;
  }

  // 9. DÚVIDAS RECORRENTES
  const percDuvidas = sacado.percentual_titulos_duvida || 0;
  if (percDuvidas >= 30) {
    pontosCritico += 1;
  } else if (percDuvidas >= 15) {
    pontosAtencao += 1;
  }

  // DECISÃO FINAL
  if (pontosCritico >= 5 || (pontosCritico >= 3 && pontosAtencao >= 3)) {
    return 'Crítico';
  }

  if (pontosAtencao >= 3 || (pontosCritico >= 2 && pontosAtencao >= 1)) {
    return 'Atenção';
  }

  return 'Saudável';
}

/**
 * Calcula o health do CEDENTE considerando suas métricas + impacto dos sacados críticos
 * REGRA ABSOLUTA: Limite bloqueado = Cedente Crítico automaticamente
 * @param {Object} cedente - Objeto cedente com suas métricas
 * @param {Array} sacados - Lista de sacados do cedente (opcional, para análise mais profunda)
 * @returns {string} 'Crítico' | 'Atenção' | 'Saudável'
 */
function calcularHealthCedente(cedente, sacados = []) {
  // REGRA ABSOLUTA: Limite bloqueado = Cedente CRÍTICO
  if (cedente.limite_bloqueado) {
    return 'Crítico';
  }

  // REGRA AUTOMÁTICA: Limite 100% utilizado = Bloqueio automático = Crítico
  const percLimite = cedente.percentual_limite_utilizado || 0;
  if (percLimite >= 100) {
    return 'Crítico';
  }

  if (!cedente.interacoes_totais && !cedente.quantidade_sacados) {
    return 'Atenção';
  }

  let pontosCritico = 0;
  let pontosAtencao = 0;

  // 1. ÍNDICE DE ATRITO DO CEDENTE
  const atrito = cedente.media_indice_atrito || 0;
  if (atrito >= 70) {
    pontosCritico += 3;
  } else if (atrito >= 40) {
    pontosAtencao += 2;
  }

  // 2. PERCENTUAL DE SACADOS CRÍTICOS (peso muito alto)
  const percSacadosCriticos = cedente.percentual_sacados_criticos || 0;
  if (percSacadosCriticos >= 40) {
    pontosCritico += 4;
  } else if (percSacadosCriticos >= 20) {
    pontosAtencao += 2;
  } else if (percSacadosCriticos >= 10) {
    pontosAtencao += 1;
  }

  // 3. IMPACTO DOS SACADOS CRÍTICOS NO VALOR EM ABERTO
  if (sacados.length > 0) {
    const sacadosCriticos = sacados.filter(s => 
      s.health_sacado === 'Crítico' || s.flag_sacado_critico
    );
    
    if (sacadosCriticos.length > 0 && cedente.valor_em_aberto > 0) {
      const valorSacadosCriticos = sacadosCriticos.reduce(
        (sum, s) => sum + (s.valor_em_aberto || 0), 
        0
      );
      const percValorCritico = (valorSacadosCriticos / cedente.valor_em_aberto) * 100;
      
      if (percValorCritico >= 50) {
        pontosCritico += 3;
      } else if (percValorCritico >= 30) {
        pontosCritico += 2;
      } else if (percValorCritico >= 15) {
        pontosAtencao += 2;
      }
    }
  }

  // 4. CONFLITOS DO CEDENTE
  if (cedente.interacoes_totais > 0) {
    const ratioConflito = (cedente.conflitos_totais || 0) / cedente.interacoes_totais;
    if (ratioConflito >= 0.3) {
      pontosCritico += 2;
    } else if (ratioConflito >= 0.15) {
      pontosAtencao += 1;
    }
  }

  // 5. TÍTULOS PROBLEMÁTICOS DO CEDENTE
  const percProblematicos = cedente.media_percentual_problematicos || 0;
  if (percProblematicos >= 50) {
    pontosCritico += 2;
  } else if (percProblematicos >= 25) {
    pontosAtencao += 1;
  }

  // 6. UTILIZAÇÃO DO LIMITE (peso aumentado)
  if (percLimite >= 95) {
    pontosCritico += 2;
  } else if (percLimite >= 85) {
    pontosAtencao += 2;
  }

  // 7. ARQUÉTIPO
  if (cedente.arquetipo_sugerido === 'Crítico em Ajuste') {
    pontosCritico += 2;
  } else if (cedente.arquetipo_sugerido === 'Sensível a Condições') {
    pontosAtencao += 1;
  }

  // 8. STATUS DE ATIVIDADE
  if (cedente.status_atividade === 'Inativo') {
    pontosAtencao += 1;
  } else if (cedente.status_atividade === 'Em Reativação') {
    pontosAtencao += 2;
  }

  // DECISÃO FINAL
  const temSacadosCriticosRelevantes = (cedente.percentual_sacados_criticos || 0) >= 15;
  
  if (pontosCritico >= 5 || (pontosCritico >= 3 && pontosAtencao >= 2)) {
    return 'Crítico';
  }

  if (pontosAtencao >= 2 || pontosCritico >= 1 || temSacadosCriticosRelevantes) {
    return pontosCritico >= 3 ? 'Crítico' : 'Atenção';
  }

  return 'Saudável';
}

/**
 * Recalcula health de todos os sacados
 * Atualiza tanto health_sacado quanto as flags legadas para compatibilidade
 */
async function recalcularHealthSacados(sacados, interacoes = []) {
  const sacadosAtualizados = [];
  
  for (const sacado of sacados) {
    const health = await calcularHealthSacado(sacado, interacoes);
    sacadosAtualizados.push({
      ...sacado,
      health_sacado: health,
      flag_sacado_critico: health === 'Crítico',
      flag_sacado_atencao: health === 'Atenção',
      flag_sacado_saudavel: health === 'Saudável',
      // Manter flags legadas para compatibilidade
      flag_critico: health === 'Crítico',
      flag_atencao: health === 'Atenção',
      flag_saudavel: health === 'Saudável',
    });
  }
  
  return sacadosAtualizados;
}

/**
 * Recalcula health de todos os cedentes
 * Considera o impacto dos sacados críticos
 * IMPORTANTE: Garante que limite_bloqueado seja true quando limite >= 100%
 */
function recalcularHealthCedentes(cedentes, todosSacados = []) {
  return cedentes.map(cedente => {
    const sacadosCedente = todosSacados.filter(s => s.cedente_id === cedente.id);
    const percLimite = cedente.percentual_limite_utilizado || 0;
    
    // Garantir que limite_bloqueado seja true quando >= 100%
    const limiteBloqueado = cedente.limite_bloqueado === true || percLimite >= 100;
    
    return {
      ...cedente,
      limite_bloqueado: limiteBloqueado,
      health_cedente: calcularHealthCedente({ ...cedente, limite_bloqueado: limiteBloqueado }, sacadosCedente)
    };
  });
}

export { 
  calcularHealthCedente, 
  calcularHealthSacado,
  recalcularHealthCedentes,
  recalcularHealthSacados,
  verificarParcelasAtrasadas
};