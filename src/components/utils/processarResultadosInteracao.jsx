/**
 * Utilitários para processar resultados de interações e gerar alertas/métricas em tempo real
 */

/**
 * Analisa os resultados da interação e retorna métricas de impacto
 */
export const analisarResultadosInteracao = (resultados, clima, area, tiposInteracao) => {
  const analise = {
    geraAlerta: false,
    tipoAlerta: null,
    prioridadeAlerta: null,
    impactoCredito: false,
    impactoRelacionamento: 0, // -10 a +10
    riscoChurn: 0, // 0 a 100
    oportunidadeExpansao: false,
    requereAcaoImediata: false,
  };

  // Análise dos resultados críticos
  if (resultados.includes('Cliente efetivamente encerrou relação')) {
    analise.geraAlerta = true;
    analise.tipoAlerta = 'Risco de Churn';
    analise.prioridadeAlerta = 'Alta';
    analise.impactoRelacionamento = -10;
    analise.riscoChurn = 100;
    analise.requereAcaoImediata = true;
  } else if (resultados.includes('Cliente ameaçou encerrar relação')) {
    analise.geraAlerta = true;
    analise.tipoAlerta = 'Risco de Churn';
    analise.prioridadeAlerta = 'Alta';
    analise.impactoRelacionamento = -8;
    analise.riscoChurn = 80;
    analise.requereAcaoImediata = true;
  } else if (resultados.includes('Protesto autorizado')) {
    analise.geraAlerta = true;
    analise.tipoAlerta = 'Crítico Crédito';
    analise.prioridadeAlerta = 'Alta';
    analise.impactoCredito = true;
    analise.impactoRelacionamento = -7;
    analise.riscoChurn = 60;
    analise.requereAcaoImediata = true;
  } else if (resultados.includes('Gerou revisão de condição de crédito')) {
    analise.geraAlerta = true;
    analise.tipoAlerta = 'Atenção Operacional';
    analise.prioridadeAlerta = 'Média';
    analise.impactoCredito = true;
    analise.impactoRelacionamento = -5;
  } else if (resultados.includes('Escalado internamente')) {
    analise.geraAlerta = true;
    analise.tipoAlerta = 'Atenção Operacional';
    analise.prioridadeAlerta = clima === 'Crítico' ? 'Alta' : 'Média';
    analise.impactoRelacionamento = -4;
  }

  // Análise de resultados positivos
  if (resultados.includes('Resolvido no primeiro contato')) {
    analise.impactoRelacionamento = +5;
    if (area === 'Cobrança' && clima === 'Suave') {
      analise.oportunidadeExpansao = true;
    }
  } else if (resultados.includes('Acordo firmado')) {
    analise.impactoRelacionamento = +4;
    analise.impactoCredito = true;
  } else if (resultados.includes('Pagamento confirmado')) {
    analise.impactoRelacionamento = +3;
    analise.impactoCredito = true;
  }

  // Análise de interações de Cobrança
  if (area === 'Cobrança') {
    if (clima === 'Crítico' || clima === 'Tenso') {
      analise.geraAlerta = true;
      analise.tipoAlerta = 'Crítico Crédito';
      analise.prioridadeAlerta = clima === 'Crítico' ? 'Alta' : 'Média';
      analise.impactoRelacionamento -= 3;
    }
    
    if (tiposInteracao.some(t => t.includes('Inadimplência') || t.includes('Atraso'))) {
      analise.riscoChurn += 30;
    }
  }

  return analise;
};

/**
 * Calcula métricas de eficiência de atendimento por resultados
 */
export const calcularMetricasEficiencia = (interacoes) => {
  const total = interacoes.length;
  if (total === 0) return null;

  const metricas = {
    resolvidoPrimeiroContato: 0,
    emAcompanhamento: 0,
    escalado: 0,
    gerou Revisao Credito: 0,
    ameacaEncerramento: 0,
    encerramentoEfetivo: 0,
    acordoFirmado: 0,
    protestoAutorizado: 0,
  };

  interacoes.forEach(i => {
    if (!i.resultados) return;
    
    i.resultados.forEach(r => {
      if (r.includes('Resolvido no primeiro contato')) metricas.resolvidoPrimeiroContato++;
      if (r.includes('Em acompanhamento')) metricas.emAcompanhamento++;
      if (r.includes('Escalado internamente')) metricas.escalado++;
      if (r.includes('Gerou revisão de condição de crédito')) metricas.gerou RevisaoCredito++;
      if (r.includes('Cliente ameaçou encerrar relação')) metricas.ameacaEncerramento++;
      if (r.includes('Cliente efetivamente encerrou relação')) metricas.encerramentoEfetivo++;
      if (r.includes('Acordo firmado')) metricas.acordoFirmado++;
      if (r.includes('Protesto autorizado')) metricas.protestoAutorizado++;
    });
  });

  return {
    ...metricas,
    total,
    percResolvidoPrimeiroContato: ((metricas.resolvidoPrimeiroContato / total) * 100).toFixed(1),
    percEmAcompanhamento: ((metricas.emAcompanhamento / total) * 100).toFixed(1),
    percEscalado: ((metricas.escalado / total) * 100).toFixed(1),
    percCriticos: (((metricas.ameacaEncerramento + metricas.encerramentoEfetivo) / total) * 100).toFixed(1),
  };
};

/**
 * Gera descrição de alerta baseada na interação
 */
export const gerarDescricaoAlerta = (interacao, cedente, analise) => {
  const area = interacao.area_responsavel;
  const clima = interacao.clima;
  const resultado = interacao.resultados?.[0] || 'Sem resultado registrado';

  let descricao = `Interação registrada por ${area} com clima ${clima}. `;
  
  if (analise.requereAcaoImediata) {
    descricao += `AÇÃO IMEDIATA NECESSÁRIA: ${resultado}. `;
  } else {
    descricao += `Resultado: ${resultado}. `;
  }

  if (analise.impactoCredito) {
    descricao += 'Impacto em condições de crédito detectado. ';
  }

  if (analise.riscoChurn > 50) {
    descricao += `Alto risco de churn (${analise.riscoChurn}%). `;
  }

  return descricao;
};

/**
 * Define ação sugerida baseada na análise
 */
export const definirAcaoSugerida = (analise, area) => {
  if (analise.requereAcaoImediata) {
    if (analise.tipoAlerta === 'Risco de Churn') {
      return 'Reunião executiva urgente com stakeholders do cliente. Avaliar condições de retenção.';
    }
    if (analise.tipoAlerta === 'Crítico Crédito') {
      return 'Revisão imediata de limite e condições. Análise de risco de carteira.';
    }
  }

  if (analise.impactoCredito) {
    return 'Avaliar ajuste de condições de crédito e monitorar evolução da carteira.';
  }

  if (area === 'Cobrança' && analise.riscoChurn > 30) {
    return 'CS deve realizar contato proativo para avaliar satisfação e identificar atritos.';
  }

  return 'Monitorar evolução e registrar próximas interações.';
};

/**
 * Define tipo de contato sugerido
 */
export const definirTipoContato = (analise) => {
  if (analise.requereAcaoImediata) return 'Reunião Executiva';
  if (analise.impactoCredito) return 'Renegociação';
  if (analise.riscoChurn > 30) return 'Follow-up';
  return 'Educativo';
};