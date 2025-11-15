// Cálculo em tempo real do Health do Cedente
function calcularHealthCedente(cedente) {
  // Caso especial: sem dados suficientes
  if (!cedente.interacoes_totais && !cedente.quantidade_sacados) {
    return 'Atenção';
  }

  let pontosCritico = 0;
  let pontosAtencao = 0;

  // 1. ÍNDICE DE ATRITO (peso alto)
  const atrito = cedente.media_indice_atrito || 0;
  if (atrito >= 7) {
    pontosCritico += 3;
  } else if (atrito >= 4) {
    pontosAtencao += 2;
  }

  // 2. SACADOS CRÍTICOS (peso alto)
  const percSacadosCriticos = cedente.percentual_sacados_criticos || 0;
  if (percSacadosCriticos >= 40) {
    pontosCritico += 3;
  } else if (percSacadosCriticos >= 20) {
    pontosAtencao += 2;
  }

  // 3. CONFLITOS (peso médio)
  if (cedente.interacoes_totais > 0) {
    const ratioConflito = (cedente.conflitos_totais || 0) / cedente.interacoes_totais;
    if (ratioConflito >= 0.3) {
      pontosCritico += 2;
    } else if (ratioConflito >= 0.15) {
      pontosAtencao += 1;
    }
  }

  // 4. TÍTULOS PROBLEMÁTICOS (peso médio)
  const percProblematicos = cedente.media_percentual_problematicos || 0;
  if (percProblematicos >= 50) {
    pontosCritico += 2;
  } else if (percProblematicos >= 25) {
    pontosAtencao += 1;
  }

  // 5. UTILIZAÇÃO DE LIMITE (peso baixo)
  const percLimite = cedente.percentual_limite_utilizado || 0;
  if (percLimite >= 95) {
    pontosAtencao += 1;
  }

  // 6. ARQUÉTIPO (ajuste fino)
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

  if (pontosAtencao >= 2 || pontosCritico >= 1) {
    return 'Atenção';
  }

  return 'Saudável';
}

// Recalcular health de todos os cedentes
function recalcularHealthCedentes(cedentes) {
  return cedentes.map(cedente => ({
    ...cedente,
    health_cedente: calcularHealthCedente(cedente)
  }));
}

export { calcularHealthCedente, recalcularHealthCedentes };