// Lógica de cálculo do Health do Cedente
// Baseada em múltiplos indicadores de risco e relacionamento

export async function calcularHealthCedente(cedente, sacados = []) {
  // Casos especiais: sem dados suficientes
  if (!cedente.interacoes_totais && !cedente.quantidade_sacados) {
    return 'Atenção'; // Novo cedente sem histórico = Atenção até acumular dados
  }

  let pontosCritico = 0;
  let pontosAtencao = 0;

  // 1. ÍNDICE DE ATRITO (peso alto)
  if (cedente.media_indice_atrito >= 7) {
    pontosCritico += 3;
  } else if (cedente.media_indice_atrito >= 4) {
    pontosAtencao += 2;
  }

  // 2. SACADOS CRÍTICOS (peso alto)
  if (cedente.percentual_sacados_criticos >= 40) {
    pontosCritico += 3;
  } else if (cedente.percentual_sacados_criticos >= 20) {
    pontosAtencao += 2;
  }

  // 3. CONFLITOS E INTERAÇÕES PROBLEMÁTICAS (peso médio)
  if (cedente.interacoes_totais > 0) {
    const ratioConflito = cedente.conflitos_totais / cedente.interacoes_totais;
    if (ratioConflito >= 0.3) {
      pontosCritico += 2;
    } else if (ratioConflito >= 0.15) {
      pontosAtencao += 1;
    }
  }

  // 4. TÍTULOS PROBLEMÁTICOS (peso médio)
  if (cedente.media_percentual_problematicos >= 50) {
    pontosCritico += 2;
  } else if (cedente.media_percentual_problematicos >= 25) {
    pontosAtencao += 1;
  }

  // 5. UTILIZAÇÃO DE LIMITE (peso baixo, mas relevante para risco)
  if (cedente.percentual_limite_utilizado >= 95) {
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
  // Crítico: 5+ pontos críticos OU (3+ críticos + 2+ atenção)
  if (pontosCritico >= 5 || (pontosCritico >= 3 && pontosAtencao >= 2)) {
    return 'Crítico';
  }

  // Atenção: 2+ pontos atenção OU 1+ ponto crítico
  if (pontosAtencao >= 2 || pontosCritico >= 1) {
    return 'Atenção';
  }

  // Saudável: baixo risco em todos os indicadores
  return 'Saudável';
}

// Lógica de cálculo do Índice de Atrito do Cedente
// Baseado na média ponderada dos índices de atrito dos sacados
export function calcularIndiceAtritoCedente(sacados = []) {
  if (!sacados || sacados.length === 0) return 0;

  const sacadosComAtrito = sacados.filter(s => s.indice_atrito > 0);
  if (sacadosComAtrito.length === 0) return 0;

  const somaAtrito = sacadosComAtrito.reduce((sum, s) => sum + s.indice_atrito, 0);
  return somaAtrito / sacadosComAtrito.length;
}

// Exportar lógica de classificação para documentação
export const LOGICA_HEALTH_CEDENTE = {
  criterios: [
    {
      nome: 'Índice de Atrito Médio',
      critico: '≥ 7 pontos',
      atencao: '≥ 4 pontos',
      saudavel: '< 4 pontos',
      peso: 'Alto',
      pontosCritico: 3,
      pontosAtencao: 2,
    },
    {
      nome: '% Sacados Críticos',
      critico: '≥ 40%',
      atencao: '≥ 20%',
      saudavel: '< 20%',
      peso: 'Alto',
      pontosCritico: 3,
      pontosAtencao: 2,
    },
    {
      nome: 'Ratio de Conflitos',
      critico: '≥ 30% das interações',
      atencao: '≥ 15% das interações',
      saudavel: '< 15%',
      peso: 'Médio',
      pontosCritico: 2,
      pontosAtencao: 1,
    },
    {
      nome: '% Títulos Problemáticos',
      critico: '≥ 50%',
      atencao: '≥ 25%',
      saudavel: '< 25%',
      peso: 'Médio',
      pontosCritico: 2,
      pontosAtencao: 1,
    },
    {
      nome: 'Utilização de Limite',
      critico: '≥ 95%',
      atencao: 'N/A',
      saudavel: '< 95%',
      peso: 'Baixo',
      pontosCritico: 0,
      pontosAtencao: 1,
    },
    {
      nome: 'Arquétipo',
      critico: 'Crítico em Ajuste',
      atencao: 'Sensível a Condições',
      saudavel: 'Outros',
      peso: 'Ajuste Fino',
      pontosCritico: 2,
      pontosAtencao: 1,
    },
  ],
  regrasDecisao: {
    critico: 'Pontos críticos ≥ 5 OU (pontos críticos ≥ 3 E pontos atenção ≥ 2)',
    atencao: 'Pontos atenção ≥ 2 OU pontos críticos ≥ 1',
    saudavel: 'Demais casos (baixo risco em todos os indicadores)',
  },
  casoEspecial: {
    semDados: 'Cedente novo sem interações nem sacados = Atenção (aguardando histórico)',
  },
};