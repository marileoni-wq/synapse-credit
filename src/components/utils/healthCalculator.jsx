// Cálculo em tempo real do Health do Cedente
function calcularHealthCedente(cedente) {
  if (!cedente.interacoes_totais && !cedente.quantidade_sacados) {
    return 'Atenção';
  }

  let pontosCritico = 0;
  let pontosAtencao = 0;

  const atrito = cedente.media_indice_atrito || 0;
  if (atrito >= 70) {
    pontosCritico += 3;
  } else if (atrito >= 40) {
    pontosAtencao += 2;
  }

  const percSacadosCriticos = cedente.percentual_sacados_criticos || 0;
  if (percSacadosCriticos >= 40) {
    pontosCritico += 3;
  } else if (percSacadosCriticos >= 20) {
    pontosAtencao += 2;
  }

  if (cedente.interacoes_totais > 0) {
    const ratioConflito = (cedente.conflitos_totais || 0) / cedente.interacoes_totais;
    if (ratioConflito >= 0.3) {
      pontosCritico += 2;
    } else if (ratioConflito >= 0.15) {
      pontosAtencao += 1;
    }
  }

  const percProblematicos = cedente.media_percentual_problematicos || 0;
  if (percProblematicos >= 50) {
    pontosCritico += 2;
  } else if (percProblematicos >= 25) {
    pontosAtencao += 1;
  }

  const percLimite = cedente.percentual_limite_utilizado || 0;
  if (percLimite >= 95) {
    pontosAtencao += 1;
  }

  if (cedente.arquetipo_sugerido === 'Crítico em Ajuste') {
    pontosCritico += 2;
  } else if (cedente.arquetipo_sugerido === 'Sensível a Condições') {
    pontosAtencao += 1;
  }

  if (cedente.status_atividade === 'Inativo') {
    pontosAtencao += 1;
  } else if (cedente.status_atividade === 'Em Reativação') {
    pontosAtencao += 2;
  }

  if (pontosCritico >= 5 || (pontosCritico >= 3 && pontosAtencao >= 2)) {
    return 'Crítico';
  }

  if (pontosAtencao >= 2 || pontosCritico >= 1) {
    return 'Atenção';
  }

  return 'Saudável';
}

// Cálculo em tempo real do Health do Sacado
function calcularHealthSacado(sacado, interacoes = []) {
  let pontosCritico = 0;
  let pontosAtencao = 0;

  // 1. ÍNDICE DE ATRITO (peso alto)
  const atrito = sacado.indice_atrito || 0;
  if (atrito >= 70) {
    pontosCritico += 3;
  } else if (atrito >= 40) {
    pontosAtencao += 2;
  }

  // 2. TÍTULOS PROBLEMÁTICOS (peso alto)
  const percProblematicos = sacado.percentual_problematicos || 0;
  if (percProblematicos >= 60) {
    pontosCritico += 3;
  } else if (percProblematicos >= 30) {
    pontosAtencao += 2;
  }

  // 3. CONFLITOS (peso alto)
  const percConflituosos = sacado.percentual_conflituosos || 0;
  if (percConflituosos >= 40) {
    pontosCritico += 3;
  } else if (percConflituosos >= 20) {
    pontosAtencao += 1;
  }

  // 4. INTERAÇÕES CRÍTICAS RECENTES (peso alto)
  const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
  const interacoesRecentes = interacoesSacado.filter(i => {
    const dias = (new Date() - new Date(i.created_date)) / (1000 * 60 * 60 * 24);
    return dias <= 30;
  });
  
  const interacoesCriticas = interacoesRecentes.filter(i => i.e_critica).length;
  const totalRecentes = interacoesRecentes.length;

  if (totalRecentes > 0) {
    const percCriticas = (interacoesCriticas / totalRecentes) * 100;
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

  // 6. TÍTULOS ATRASADOS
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

  // 7. ENGAJAMENTO (peso médio)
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

  // DECISÃO FINAL
  if (pontosCritico >= 5 || (pontosCritico >= 3 && pontosAtencao >= 3)) {
    return 'Crítico';
  }

  if (pontosAtencao >= 3 || (pontosCritico >= 2 && pontosAtencao >= 1)) {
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

// Recalcular health de todos os sacados
function recalcularHealthSacados(sacados, interacoes = []) {
  return sacados.map(sacado => {
    const health = calcularHealthSacado(sacado, interacoes);
    return {
      ...sacado,
      health_sacado: health,
      flag_critico: health === 'Crítico',
      flag_atencao: health === 'Atenção',
      flag_saudavel: health === 'Saudável',
    };
  });
}

export { 
  calcularHealthCedente, 
  recalcularHealthCedentes,
  calcularHealthSacado,
  recalcularHealthSacados
};