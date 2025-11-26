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
export function calcularHealthSacado(sacado, interacoes = [], titulosSacado = [], parcelas = []) {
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
  // IMPORTANTE: Ignorar títulos onde TODAS as parcelas estão pagas
  // ============================================================
  console.log('🔍 VERIFICANDO REGRA ABSOLUTA #2: Títulos em atraso');
  const titulosEmAtraso = titulosSacado.filter(t => {
    if (t.status !== 'Em Atraso') return false;
    
    // Verificar se TODAS as parcelas deste título estão pagas
    const parcelasTitulo = parcelas.filter(p => p.titulo_id === t.id);
    if (parcelasTitulo.length > 0) {
      const todasPagas = parcelasTitulo.every(p => p.status === 'Paga');
      if (todasPagas) {
        console.log(`  Título ${t.numero_titulo} ignorado - todas parcelas pagas`);
        return false;
      }
    }
    
    return true;
  });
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

  // ANÁLISE DE SCORING: Não há mais regra absoluta de interações críticas
  const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);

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
 * NOVA LÓGICA:
 * - 1 Sacado em atraso = CEDENTE EM ATENÇÃO (não crítico)
 * - Múltiplos Sacados em atraso OU valor significativo em atraso = CEDENTE CRÍTICO
 * - Limite bloqueado = CEDENTE CRÍTICO
 * O Cedente é impactado pela SOMA dos Sacados, não por um atraso isolado
 * @param {Object} cedente - Objeto cedente com suas métricas
 * @param {Array} sacados - Lista de sacados do cedente
 * @param {Array} titulosCedente - Lista de títulos do cedente
 * @returns {string} 'Crítico' | 'Atenção' | 'Saudável'
 */
export function calcularHealthCedente(cedente, sacados = [], titulosCedente = [], parcelas = []) {
  console.log('');
  console.log('╔═══════════════════════════════════════════════════╗');
  console.log('║   CÁLCULO DE HEALTH DO CEDENTE (NOVA LÓGICA)      ║');
  console.log('╚═══════════════════════════════════════════════════╝');
  console.log('');
  console.log('📝 Cedente:', cedente.nome);
  console.log('📊 Total de títulos:', titulosCedente.length);
  console.log('📦 Total de sacados:', sacados.length);
  console.log('');
  
  // ============================================================
  // ANÁLISE DE SACADOS CRÍTICOS
  // ============================================================
  const sacadosCriticos = sacados.filter(s => 
    s.health_sacado === 'Crítico' || s.flag_sacado_critico === true || s.bloqueado === true
  );
  
  const qtdSacadosCriticos = sacadosCriticos.length;
  
  console.log('🔍 Sacados Críticos:', qtdSacadosCriticos, 'de', sacados.length);
  if (qtdSacadosCriticos > 0) {
    console.log('   Sacados críticos:', sacadosCriticos.map(s => s.nome).join(', '));
  }
  
  // ============================================================
  // ANÁLISE DE VALOR EM ATRASO
  // ============================================================
  const valorEmAtraso = cedente.valor_em_aberto || 0;
  const limiteCredito = cedente.limite_credito || 1;
  const percAtrasoSobreLimite = (valorEmAtraso / limiteCredito) * 100;
  
  console.log('💰 Valor em aberto:', valorEmAtraso.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
  console.log('💳 Limite de crédito:', limiteCredito.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
  console.log('📈 Percentual sobre limite:', percAtrasoSobreLimite.toFixed(2), '%');
  console.log('');
  
  // ============================================================
  // REGRA #1: Limite bloqueado manualmente = CRÍTICO
  // ============================================================
  if (cedente.limite_bloqueado === true) {
    console.log('🚨 CEDENTE CRÍTICO - Limite bloqueado manualmente');
    console.log('');
    return 'Crítico';
  }
  
  // ============================================================
  // REGRA #2: Limite 100% utilizado = CRÍTICO
  // ============================================================
  const percLimite = cedente.percentual_limite_utilizado || 0;
  if (percLimite >= 100) {
    console.log('🚨 CEDENTE CRÍTICO - Limite 100% utilizado');
    console.log('');
    return 'Crítico';
  }
  
  // ============================================================
  // REGRA #3: MÚLTIPLOS SACADOS CRÍTICOS = CEDENTE CRÍTICO
  // ============================================================
  if (qtdSacadosCriticos >= 4) {
    console.log('🚨 CEDENTE CRÍTICO - Múltiplos sacados críticos (', qtdSacadosCriticos, ')');
    console.log('   Motivação: Problema generalizado na carteira');
    console.log('');
    return 'Crítico';
  }
  
  // ============================================================
  // REGRA #4: VALOR EM ATRASO > 40% DO LIMITE = CEDENTE CRÍTICO
  // ============================================================
  if (percAtrasoSobreLimite > 40) {
    console.log('🚨 CEDENTE CRÍTICO - Valor em atraso significativo (', percAtrasoSobreLimite.toFixed(1), '% do limite)');
    console.log('   Motivação: Concentração de risco financeiro');
    console.log('');
    return 'Crítico';
  }
  
  // ============================================================
  // REGRA #5: MÚLTIPLOS SACADOS CRÍTICOS (3+) OU VALOR 25-40% = CEDENTE EM ATENÇÃO
  // ============================================================
  if (qtdSacadosCriticos === 3 || (percAtrasoSobreLimite > 25 && percAtrasoSobreLimite <= 40)) {
    console.log('⚠️ CEDENTE EM ATENÇÃO - Sacados em alerta (', qtdSacadosCriticos, ') ou valor elevado (', percAtrasoSobreLimite.toFixed(1), '%)');
    console.log('   Motivação: Situação intermediária de risco');
    console.log('');
    return 'Atenção';
  }
  
  // ============================================================
  // REGRA #6: 1 OU 2 SACADOS CRÍTICOS SEM VALOR ALTO = SAUDÁVEL (problema localizado)
  // ============================================================
  if (qtdSacadosCriticos > 0 && qtdSacadosCriticos <= 2 && percAtrasoSobreLimite <= 25) {
    console.log('✅ CEDENTE SAUDÁVEL - Problemas localizados (', qtdSacadosCriticos, ' sacado(s), ', percAtrasoSobreLimite.toFixed(1), '% do limite)');
    console.log('   Motivação: Risco isolado, não sistêmico');
    console.log('');
    return 'Saudável';
  }
  
  // ============================================================
  // REGRA #7: VALOR EM ATRASO ENTRE 15-25% = ATENÇÃO
  // ============================================================
  if (percAtrasoSobreLimite > 15 && percAtrasoSobreLimite <= 25) {
    console.log('⚠️ CEDENTE EM ATENÇÃO - Valor em atraso moderado (', percAtrasoSobreLimite.toFixed(1), '% do limite)');
    console.log('');
    return 'Atenção';
  }

  // ============================================================
  // ANÁLISE DE PONTOS COMPLEMENTARES
  // ============================================================
  
  if (!cedente.interacoes_totais && !cedente.quantidade_sacados) {
    console.log('⚠️ CEDENTE EM ATENÇÃO - Sem histórico suficiente');
    console.log('');
    return 'Atenção';
  }

  let pontosCritico = 0;
  let pontosAtencao = 0;

  // 1. ÍNDICE DE ATRITO DO CEDENTE (reduzido peso)
  const atrito = cedente.media_indice_atrito || 0;
  console.log('📊 Índice de atrito:', atrito);
  if (atrito >= 80) {
    pontosCritico += 2;
  } else if (atrito >= 60) {
    pontosAtencao += 1;
  }

  // 2. PERCENTUAL DE SACADOS EM ATENÇÃO (ajustado)
  const percSacadosAtencao = cedente.percentual_sacados_atencao || 0;
  console.log('📊 % Sacados em atenção:', percSacadosAtencao);
  if (percSacadosAtencao >= 60) {
    pontosAtencao += 2;
  } else if (percSacadosAtencao >= 40) {
    pontosAtencao += 1;
  }

  // 3. CONFLITOS DO CEDENTE (reduzido peso)
  if (cedente.interacoes_totais > 0) {
    const ratioConflito = (cedente.conflitos_totais || 0) / cedente.interacoes_totais;
    console.log('📊 Ratio de conflito:', (ratioConflito * 100).toFixed(1), '%');
    if (ratioConflito >= 0.5) {
      pontosCritico += 1;
    } else if (ratioConflito >= 0.3) {
      pontosAtencao += 1;
    }
  }

  // 4. TÍTULOS PROBLEMÁTICOS DO CEDENTE (ajustado)
  const percProblematicos = cedente.media_percentual_problematicos || 0;
  console.log('📊 % Títulos problemáticos:', percProblematicos);
  if (percProblematicos >= 70) {
    pontosCritico += 1;
  } else if (percProblematicos >= 45) {
    pontosAtencao += 1;
  }

  // 5. UTILIZAÇÃO DO LIMITE (ajustado - menos sensível)
  console.log('📊 % Limite utilizado:', percLimite);
  if (percLimite >= 98) {
    pontosCritico += 1;
  } else if (percLimite >= 90) {
    pontosAtencao += 1;
  }

  // 6. ARQUÉTIPO (reduzido impacto)
  if (cedente.arquetipo_sugerido === 'Crítico em Ajuste') {
    pontosAtencao += 1;
  }

  // 7. STATUS DE ATIVIDADE (removido - não é risco crítico)
  // Status inativo não indica risco, apenas inatividade

  console.log('📊 Pontuação final:', {
    pontosCritico,
    pontosAtencao
  });
  console.log('');

  // DECISÃO FINAL (muito mais tolerante)
  if (pontosCritico >= 8) {
    console.log('🚨 CEDENTE CRÍTICO - Pontuação muito alta');
    console.log('');
    return 'Crítico';
  }

  if (pontosAtencao >= 5 || (pontosCritico >= 3 && pontosAtencao >= 3)) {
    console.log('⚠️ CEDENTE EM ATENÇÃO - Sinais de alerta');
    console.log('');
    return 'Atenção';
  }

  console.log('✅ CEDENTE SAUDÁVEL');
  console.log('');
  return 'Saudável';
}

/**
 * Recalcula health de todos os sacados
 * Atualiza tanto health_sacado quanto as flags legadas para compatibilidade
 */
export async function recalcularHealthSacados(sacados, interacoes = [], todosTitulos = [], todasParcelas = []) {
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
export async function recalcularHealthCedentes(cedentes, todosSacados = [], todosTitulos = [], todasParcelas = []) {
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

export default {
  calcularHealthCedente, 
  calcularHealthSacado,
  recalcularHealthCedentes,
  recalcularHealthSacados
};