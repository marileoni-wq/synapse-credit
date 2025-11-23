/**
 * Sistema de Cálculo de Health - Synapse Credit
 * 
 * REGRA ABSOLUTA: Títulos em atraso = Status Crítico
 * Sacado com título em atraso = Crítico
 * Cedente com título em atraso OU sacado crítico = Crítico
 */

import { base44 } from "@/api/base44Client";

/**
 * Calcula o health do SACADO
 * REGRA ABSOLUTA: Se houver qualquer título em atraso, retorna CRÍTICO imediatamente
 * @param {Object} sacado - Objeto sacado com suas métricas
 * @param {Array} interacoes - Lista de todas as interações (será filtrada por sacado_id)
 * @param {Array} titulosSacado - Lista de títulos do sacado
 * @returns {string} 'Crítico' | 'Atenção' | 'Saudável'
 */
async function calcularHealthSacado(sacado, interacoes = [], titulosSacado = [], parcelas = []) {
  console.log('');
  console.log('╔═══════════════════════════════════════════════════╗');
  console.log('║   CÁLCULO DE HEALTH DO SACADO                     ║');
  console.log('╚═══════════════════════════════════════════════════╝');
  console.log('');
  console.log('📝 Sacado:', sacado.nome);
  console.log('📊 Total de títulos recebidos:', titulosSacado.length);
  console.log('📦 Total de parcelas recebidas:', parcelas.length);
  console.log('');
  
  // ============================================================
  // REGRA ABSOLUTA #1: Parcela vencida e não paga = SACADO CRÍTICO
  // ============================================================
  console.log('🔍 VERIFICANDO REGRA ABSOLUTA #1: Parcelas vencidas');
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  
  const tituloIds = titulosSacado.map(t => t.id);
  const parcelasVencidas = parcelas.filter(p => 
    tituloIds.includes(p.titulo_id) &&
    p.status !== 'Paga' &&
    new Date(p.data_vencimento) < hoje
  );
  
  console.log('  Parcelas vencidas encontradas:', parcelasVencidas.length);
  if (parcelasVencidas.length > 0) {
    console.log('  Parcelas vencidas:', parcelasVencidas.map(p => `#${p.numero_parcela} - ${p.data_vencimento}`).join(', '));
  }
  console.log('  Resultado:', parcelasVencidas.length > 0 ? '🚨 TEM PARCELAS VENCIDAS' : '✅ SEM PARCELAS VENCIDAS');
  console.log('');
  
  if (parcelasVencidas.length > 0) {
    console.log('╔═══════════════════════════════════════════════════╗');
    console.log('║  🚨 SACADO CRÍTICO - PARCELA VENCIDA DETECTADA   ║');
    console.log('╚═══════════════════════════════════════════════════╝');
    console.log('');
    return 'Crítico';
  }
  
  // ============================================================
  // REGRA ABSOLUTA #2: Título em atraso (sem parcelas) = SACADO CRÍTICO
  // ============================================================
  console.log('🔍 VERIFICANDO REGRA ABSOLUTA #2: Títulos em atraso');
  const titulosEmAtraso = titulosSacado.filter(t => t.status === 'Em Atraso');
  const temTituloAtrasado = titulosEmAtraso.length > 0;
  
  console.log('  Títulos em atraso encontrados:', titulosEmAtraso.length);
  if (titulosEmAtraso.length > 0) {
    console.log('  Títulos em atraso:', titulosEmAtraso.map(t => t.numero_titulo).join(', '));
  }
  console.log('  Resultado:', temTituloAtrasado ? '🚨 TEM ATRASO' : '✅ SEM ATRASO');
  console.log('');
  
  if (temTituloAtrasado) {
    console.log('╔═══════════════════════════════════════════════════╗');
    console.log('║  🚨 SACADO CRÍTICO - TÍTULO EM ATRASO DETECTADO  ║');
    console.log('╚═══════════════════════════════════════════════════╝');
    console.log('');
    return 'Crítico';
  }

  let pontosCritico = 0;
  let pontosAtencao = 0;

  // REGRA ABSOLUTA #2: Mais de 2 interações críticas = Sacado Crítico
  const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
  const totalInteracoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
  
  if (totalInteracoesCriticas > 2) {
    return 'Crítico';
  }

  // 1. ÍNDICE DE ATRITO DO SACADO
  const atrito = sacado.indice_atrito || 0;
  if (atrito >= 70) {
    pontosCritico += 3;
  } else if (atrito >= 40) {
    pontosAtencao += 2;
  }

  // 2. TÍTULOS PROBLEMÁTICOS (pagos com atraso)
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

  // 6. ENGAJAMENTO
  if (sacado.engajamento === 'Baixo') {
    pontosAtencao += 1;
  }

  // 7. INTERAÇÕES POR TÍTULO (excesso indica problema)
  const interacoesPorTitulo = sacado.interacoes_por_titulo || 0;
  if (interacoesPorTitulo >= 5) {
    pontosCritico += 2;
  } else if (interacoesPorTitulo >= 3) {
    pontosAtencao += 1;
  }

  // 8. DÚVIDAS RECORRENTES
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
 * Calcula o health do CEDENTE
 * REGRA ABSOLUTA: 
 * - Título em atraso próprio = CEDENTE CRÍTICO
 * - Sacado com título em atraso = CEDENTE CRÍTICO
 * - Limite bloqueado = CEDENTE CRÍTICO
 * @param {Object} cedente - Objeto cedente com suas métricas
 * @param {Array} sacados - Lista de sacados do cedente (opcional, para análise mais profunda)
 * @param {Array} titulosCedente - Lista de títulos do cedente
 * @returns {string} 'Crítico' | 'Atenção' | 'Saudável'
 */
async function calcularHealthCedente(cedente, sacados = [], titulosCedente = [], parcelas = []) {
  // ============================================================
  // REGRA ABSOLUTA #1: Parcelas vencidas do cedente = CRÍTICO
  // ============================================================
  console.log('🔍 calcularHealthCedente:', {
    cedenteNome: cedente.nome,
    totalTitulos: titulosCedente.length,
    totalParcelas: parcelas.length,
    titulosEmAtraso: titulosCedente.filter(t => t.status === 'Em Atraso').length
  });
  
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  
  const tituloIds = titulosCedente.map(t => t.id);
  const parcelasVencidas = parcelas.filter(p => 
    tituloIds.includes(p.titulo_id) &&
    (p.status === 'Em Atraso' || (p.status !== 'Paga' && p.status !== 'Cancelada' && new Date(p.data_vencimento) < hoje))
  );
  
  console.log('🔍 Verificando parcelas do cedente:', {
    totalParcelas: parcelas.filter(p => tituloIds.includes(p.titulo_id)).length,
    parcelasVencidas: parcelasVencidas.length,
    parcelasDetalhes: parcelasVencidas.map(p => ({ numero: p.numero_parcela, status: p.status, vencimento: p.data_vencimento }))
  });
  
  if (parcelasVencidas.length > 0) {
    console.log('🚨 CEDENTE CRÍTICO - Parcela vencida detectada!');
    return 'Crítico';
  }
  
  const temTituloAtrasado = titulosCedente.some(t => t.status === 'Em Atraso');
  if (temTituloAtrasado) {
    console.log('🚨 CEDENTE CRÍTICO - Título em atraso detectado!');
    return 'Crítico';
  }

  // ============================================================
  // REGRA ABSOLUTA #2: Qualquer sacado crítico = CEDENTE CRÍTICO
  // ============================================================
  console.log('🔍 Verificando sacados críticos:', {
    totalSacados: sacados.length,
    sacadosDetalhes: sacados.map(s => ({ 
      nome: s.nome, 
      health: s.health_sacado, 
      flag_critico: s.flag_sacado_critico 
    }))
  });
  
  const temSacadoCritico = sacados.some(s => 
    s.health_sacado === 'Crítico' || s.flag_sacado_critico === true
  );
  
  console.log('🔍 Resultado verificação sacados críticos:', temSacadoCritico);
  
  if (temSacadoCritico) {
    console.log('🚨 CEDENTE CRÍTICO - Sacado crítico detectado!');
    return 'Crítico';
  }

  // REGRA ABSOLUTA #3: Limite bloqueado = CEDENTE CRÍTICO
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

  // 2. PERCENTUAL DE SACADOS EM ATENÇÃO
  const percSacadosAtencao = cedente.percentual_sacados_atencao || 0;
  if (percSacadosAtencao >= 40) {
    pontosAtencao += 3;
  } else if (percSacadosAtencao >= 20) {
    pontosAtencao += 2;
  }

  // 3. CONFLITOS DO CEDENTE
  if (cedente.interacoes_totais > 0) {
    const ratioConflito = (cedente.conflitos_totais || 0) / cedente.interacoes_totais;
    if (ratioConflito >= 0.3) {
      pontosCritico += 2;
    } else if (ratioConflito >= 0.15) {
      pontosAtencao += 1;
    }
  }

  // 4. TÍTULOS PROBLEMÁTICOS DO CEDENTE
  const percProblematicos = cedente.media_percentual_problematicos || 0;
  if (percProblematicos >= 50) {
    pontosCritico += 2;
  } else if (percProblematicos >= 25) {
    pontosAtencao += 1;
  }

  // 5. UTILIZAÇÃO DO LIMITE
  if (percLimite >= 95) {
    pontosCritico += 2;
  } else if (percLimite >= 85) {
    pontosAtencao += 2;
  }

  // 6. ARQUÉTIPO
  if (cedente.arquetipo_sugerido === 'Crítico em Ajuste') {
    pontosCritico += 2;
  } else if (cedente.arquetipo_sugerido === 'Sensível a Condições') {
    pontosAtencao += 1;
  }

  // 7. STATUS DE ATIVIDADE
  if (cedente.status_atividade === 'Inativo') {
    pontosAtencao += 1;
  } else if (cedente.status_atividade === 'Em Reativação') {
    pontosAtencao += 2;
  }

  // DECISÃO FINAL
  if (pontosCritico >= 5 || (pontosCritico >= 3 && pontosAtencao >= 2)) {
    return 'Crítico';
  }

  if (pontosAtencao >= 3 || pontosCritico >= 1) {
    return 'Atenção';
  }

  return 'Saudável';
}

/**
 * Recalcula health de todos os sacados
 * Atualiza tanto health_sacado quanto as flags legadas para compatibilidade
 */
async function recalcularHealthSacados(sacados, interacoes = [], todosTitulos = [], todasParcelas = []) {
  const sacadosAtualizados = await Promise.all(sacados.map(async sacado => {
    const titulosSacado = todosTitulos.filter(t => t.sacado_id === sacado.id);
    const tituloIds = titulosSacado.map(t => t.id);
    const parcelasSacado = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));
    const health = await calcularHealthSacado(sacado, interacoes, titulosSacado, parcelasSacado);
    return {
      ...sacado,
      health_sacado: health,
      flag_sacado_critico: health === 'Crítico',
      flag_sacado_atencao: health === 'Atenção',
      flag_sacado_saudavel: health === 'Saudável',
      // Manter flags legadas para compatibilidade
      flag_critico: health === 'Crítico',
      flag_atencao: health === 'Atenção',
      flag_saudavel: health === 'Saudável',
    };
  }));
  
  return sacadosAtualizados;
}

/**
 * Recalcula health de todos os cedentes
 * Considera o impacto dos sacados críticos
 * IMPORTANTE: Garante que limite_bloqueado seja true quando limite >= 100%
 */
async function recalcularHealthCedentes(cedentes, todosSacados = [], todosTitulos = [], todasParcelas = []) {
  const cedentesAtualizados = await Promise.all(cedentes.map(async cedente => {
    const sacadosCedente = todosSacados.filter(s => s.cedente_id === cedente.id);
    const titulosCedente = todosTitulos.filter(t => t.cedente_id === cedente.id);
    const tituloIds = titulosCedente.map(t => t.id);
    const parcelasCedente = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));
    const percLimite = cedente.percentual_limite_utilizado || 0;
    
    // Garantir que limite_bloqueado seja true quando >= 100%
    const limiteBloqueado = cedente.limite_bloqueado === true || percLimite >= 100;
    
    const health = await calcularHealthCedente({ ...cedente, limite_bloqueado: limiteBloqueado }, sacadosCedente, titulosCedente, parcelasCedente);
    
    return {
      ...cedente,
      limite_bloqueado: limiteBloqueado,
      health_cedente: health
    };
  }));
  
  return cedentesAtualizados;
}

export { 
  calcularHealthCedente, 
  calcularHealthSacado,
  recalcularHealthCedentes,
  recalcularHealthSacados
};