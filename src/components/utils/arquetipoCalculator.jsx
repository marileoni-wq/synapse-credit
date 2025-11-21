/**
 * Sistema de Cálculo Dinâmico de Arquétipos - Synapse Credit
 * 
 * Combina análise de crédito + neurociência comportamental
 * para determinar o arquétipo de relacionamento do cedente de forma fluida.
 * 
 * Arquétipos disponíveis:
 * - Expansão Estruturada
 * - Conservador Consistente
 * - Sensível a Condições
 * - Transacional de Baixo Engajamento
 * - Crítico em Ajuste
 */

/**
 * Calcula o arquétipo de relacionamento do cedente baseado em múltiplos indicadores
 * @param {Object} cedente - Objeto cedente com métricas
 * @param {Array} titulos - Lista de títulos do cedente
 * @param {Array} interacoes - Lista de interações do cedente
 * @param {Array} sacados - Lista de sacados do cedente
 * @returns {string} Nome do arquétipo calculado
 */
export function calcularArquetipoCedente(cedente, titulos = [], interacoes = [], sacados = []) {
  console.log('');
  console.log('╔═══════════════════════════════════════════════════╗');
  console.log('║   CÁLCULO DE ARQUÉTIPO DO CEDENTE                 ║');
  console.log('╚═══════════════════════════════════════════════════╝');
  console.log('📝 Cedente:', cedente.nome);
  console.log('');

  // ============================================================
  // FASE 1: ANÁLISE DE CRÉDITO
  // ============================================================
  const creditoScore = calcularScoreCredito(cedente, titulos, sacados);
  console.log('💳 Score de Crédito:', creditoScore);

  // ============================================================
  // FASE 2: ANÁLISE COMPORTAMENTAL (NEUROCIÊNCIA)
  // ============================================================
  const comportamentoScore = calcularScoreComportamento(cedente, interacoes);
  console.log('🧠 Score de Comportamento:', comportamentoScore);

  // ============================================================
  // FASE 3: ANÁLISE DE TENDÊNCIAS (JANELAS TEMPORAIS)
  // ============================================================
  const tendencia = analisarTendencia(cedente, titulos, interacoes);
  console.log('📈 Tendência:', tendencia);

  // ============================================================
  // FASE 4: CLASSIFICAÇÃO DO ARQUÉTIPO
  // ============================================================
  const arquetipo = classificarArquetipo(creditoScore, comportamentoScore, tendencia, cedente);
  
  console.log('');
  console.log('╔═══════════════════════════════════════════════════╗');
  console.log('║  🎯 ARQUÉTIPO CALCULADO:', arquetipo.padEnd(26), '║');
  console.log('╚═══════════════════════════════════════════════════╝');
  console.log('');

  return arquetipo;
}

/**
 * FASE 1: Calcula score baseado em métricas de crédito
 * Pontuação: 0-100 (quanto maior, melhor o perfil de crédito)
 */
function calcularScoreCredito(cedente, titulos, sacados) {
  let score = 100; // Começa com score perfeito

  // 1. HISTÓRICO DE PAGAMENTO (peso: 30%)
  const titulosPagos = titulos.filter(t => t.status === 'Pago');
  const titulosEmAtraso = titulos.filter(t => t.status === 'Em Atraso');
  const titulosPagosComAtraso = titulos.filter(t => t.flag_pago_com_atraso);
  
  if (titulos.length > 0) {
    const percAtrasados = (titulosEmAtraso.length / titulos.length) * 100;
    const percPagosComAtraso = (titulosPagosComAtraso.length / titulos.length) * 100;
    
    score -= percAtrasados * 3; // Título em atraso: -3 pontos por %
    score -= percPagosComAtraso * 1.5; // Pago com atraso: -1.5 pontos por %
  }

  // 2. UTILIZAÇÃO DE LIMITE (peso: 25%)
  const percLimite = cedente.percentual_limite_utilizado || 0;
  if (percLimite >= 95) {
    score -= 25;
  } else if (percLimite >= 85) {
    score -= 15;
  } else if (percLimite >= 70) {
    score -= 8;
  } else if (percLimite < 30 && percLimite > 0) {
    score += 5; // Uso conservador: bônus
  }

  // 3. VOLUME DE OPERAÇÕES (peso: 15%)
  const qtdTitulos = titulos.length;
  if (qtdTitulos === 0) {
    score -= 15; // Sem operações: penalidade
  } else if (qtdTitulos < 5) {
    score -= 5; // Poucas operações
  } else if (qtdTitulos >= 20) {
    score += 10; // Alto volume: bônus
  }

  // 4. HEALTH SCORE (peso: 20%)
  if (cedente.health_cedente === 'Crítico') {
    score -= 30;
  } else if (cedente.health_cedente === 'Atenção') {
    score -= 10;
  } else if (cedente.health_cedente === 'Saudável') {
    score += 5;
  }

  // 5. SACADOS CRÍTICOS (peso: 10%)
  const percSacadosCriticos = cedente.percentual_sacados_criticos || 0;
  score -= percSacadosCriticos * 0.3; // -0.3 por % de sacados críticos

  return Math.max(0, Math.min(100, score));
}

/**
 * FASE 2: Calcula score baseado em comportamento/interações (neurociência)
 * Pontuação: 0-100 (quanto maior, melhor o relacionamento)
 */
function calcularScoreComportamento(cedente, interacoes) {
  let score = 100; // Começa com score perfeito

  // 1. ÍNDICE DE ATRITO (peso: 35%)
  const indiceAtrito = cedente.media_indice_atrito || 0;
  if (indiceAtrito >= 70) {
    score -= 40;
  } else if (indiceAtrito >= 50) {
    score -= 25;
  } else if (indiceAtrito >= 30) {
    score -= 12;
  } else if (indiceAtrito < 15) {
    score += 10; // Baixo atrito: bônus
  }

  // 2. CLIMA DAS INTERAÇÕES (peso: 30%)
  const interacoesRecentes = interacoes.filter(i => {
    const dias = (new Date() - new Date(i.created_date)) / (1000 * 60 * 60 * 24);
    return dias <= 90; // Últimos 90 dias
  });

  if (interacoesRecentes.length > 0) {
    const climatica = {
      'Crítico': 0,
      'Tenso': 0,
      'Neutro': 0,
      'Suave': 0
    };

    interacoesRecentes.forEach(i => {
      if (i.clima) climatica[i.clima]++;
    });

    const percCritico = (climatica['Crítico'] / interacoesRecentes.length) * 100;
    const percTenso = (climatica['Tenso'] / interacoesRecentes.length) * 100;
    const percSuave = (climatica['Suave'] / interacoesRecentes.length) * 100;

    score -= percCritico * 2; // -2 pontos por % crítico
    score -= percTenso * 1; // -1 ponto por % tenso
    score += percSuave * 0.5; // +0.5 ponto por % suave
  }

  // 3. TIPOS DE INTERAÇÃO (peso: 20%)
  const conflitos = interacoes.filter(i => 
    i.tipos_interacao?.some(t => t.includes('Conflito'))
  ).length;
  const reclamacoes = interacoes.filter(i => 
    i.tipos_interacao?.some(t => t.includes('Reclamação'))
  ).length;
  const elogios = interacoes.filter(i => 
    i.tipos_interacao?.some(t => t.includes('Elogio'))
  ).length;

  if (interacoes.length > 0) {
    score -= (conflitos / interacoes.length) * 30;
    score -= (reclamacoes / interacoes.length) * 15;
    score += (elogios / interacoes.length) * 20;
  }

  // 4. ENGAJAMENTO (peso: 15%)
  if (interacoes.length === 0) {
    score -= 20; // Sem engajamento: penalidade alta
  } else if (interacoes.length < 3) {
    score -= 10; // Baixo engajamento
  } else if (interacoes.length >= 15) {
    // Alto engajamento: pode ser bom ou ruim dependendo do clima
    const mediaAtrito = cedente.media_indice_atrito || 0;
    if (mediaAtrito < 30) {
      score += 10; // Muitas interações positivas
    } else {
      score -= 5; // Muitas interações problemáticas
    }
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * FASE 3: Analisa tendência temporal (últimos 30 vs 90 dias)
 * Retorna: 'crescimento', 'estavel', 'declinio', 'volatil'
 */
function analisarTendencia(cedente, titulos, interacoes) {
  const agora = new Date();
  
  // ANÁLISE DE VOLUME DE OPERAÇÕES
  const ultimos30 = titulos.filter(t => {
    const dias = (agora - new Date(t.data_emissao || t.created_date)) / (1000 * 60 * 60 * 24);
    return dias <= 30;
  }).length;

  const entre30e90 = titulos.filter(t => {
    const dias = (agora - new Date(t.data_emissao || t.created_date)) / (1000 * 60 * 60 * 24);
    return dias > 30 && dias <= 90;
  }).length;

  // ANÁLISE DE INTERAÇÕES
  const interacoes30 = interacoes.filter(i => {
    const dias = (agora - new Date(i.created_date)) / (1000 * 60 * 60 * 24);
    return dias <= 30;
  }).length;

  const interacoes90 = interacoes.filter(i => {
    const dias = (agora - new Date(i.created_date)) / (1000 * 60 * 60 * 24);
    return dias > 30 && dias <= 90;
  }).length;

  // CALCULAR VARIAÇÃO
  const variacaoOperacoes = entre30e90 > 0 ? ((ultimos30 - entre30e90) / entre30e90) * 100 : 0;
  const variacaoInteracoes = interacoes90 > 0 ? ((interacoes30 - interacoes90) / interacoes90) * 100 : 0;

  // DETERMINAR TENDÊNCIA
  if (Math.abs(variacaoOperacoes) > 50 || Math.abs(variacaoInteracoes) > 50) {
    return 'volatil';
  } else if (variacaoOperacoes > 20 && cedente.media_indice_atrito < 40) {
    return 'crescimento';
  } else if (variacaoOperacoes < -20 || cedente.health_cedente === 'Crítico') {
    return 'declinio';
  } else {
    return 'estavel';
  }
}

/**
 * FASE 4: Classifica o arquétipo baseado nos scores e tendências
 */
function classificarArquetipo(creditoScore, comportamentoScore, tendencia, cedente) {
  // CASO 1: CRÍTICO EM AJUSTE
  // Prioridade máxima: problemas graves
  if (creditoScore < 40 || comportamentoScore < 40 || cedente.health_cedente === 'Crítico') {
    return 'Crítico em Ajuste';
  }

  // CASO 2: EXPANSÃO ESTRUTURADA
  // Alto score em ambos + tendência de crescimento
  if (creditoScore >= 75 && comportamentoScore >= 75 && tendencia === 'crescimento') {
    return 'Expansão Estruturada';
  }

  // CASO 3: SENSÍVEL A CONDIÇÕES
  // Score bom mas volátil OU score médio com declínio
  if (tendencia === 'volatil' || 
     (tendencia === 'declinio' && creditoScore > 50 && comportamentoScore > 50)) {
    return 'Sensível a Condições';
  }

  // CASO 4: TRANSACIONAL DE BAIXO ENGAJAMENTO
  // Score crédito bom, mas comportamento apático (poucas interações)
  const totalInteracoes = cedente.interacoes_totais || 0;
  if (creditoScore >= 60 && totalInteracoes < 5) {
    return 'Transacional de Baixo Engajamento';
  }

  // CASO 5: CONSERVADOR CONSISTENTE
  // Score médio/bom em ambos + estável
  if (creditoScore >= 55 && comportamentoScore >= 55 && tendencia === 'estavel') {
    return 'Conservador Consistente';
  }

  // FALLBACK: Usar score dominante
  if (creditoScore < 50 || comportamentoScore < 50) {
    return 'Crítico em Ajuste';
  }

  return 'Conservador Consistente'; // Default seguro
}

export default {
  calcularArquetipoCedente,
};