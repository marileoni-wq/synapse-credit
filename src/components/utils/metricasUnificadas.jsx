/**
 * Sistema de Métricas Unificadas - Synapse Credit
 * 
 * Centraliza todos os cálculos de métricas para garantir consistência
 * entre todos os módulos do sistema.
 * 
 * NOTA: Health agora é calculado via healthEngine (backend)
 */

/**
 * Calcula métricas consolidadas de sacados com base em interações
 */
export const calcularMetricasSacados = (sacados, interacoes) => {
  const sacadosEnriquecidos = sacados.map(sacado => {
    const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
    const interacoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
    
    // Sacado é crítico se tem >2 interações críticas OU se já está marcado
    const isCritico = interacoesCriticas > 2 || sacado.flag_sacado_critico || sacado.health_sacado === 'Crítico';
    const isAtencao = !isCritico && (sacado.flag_sacado_atencao || sacado.health_sacado === 'Atenção');
    const isSaudavel = !isCritico && !isAtencao;

    return {
      ...sacado,
      interacoes_criticas_count: interacoesCriticas,
      is_critico_calculado: isCritico,
      is_atencao_calculado: isAtencao,
      is_saudavel_calculado: isSaudavel,
    };
  });

  const totalSacados = sacadosEnriquecidos.length;
  const sacadosCriticos = sacadosEnriquecidos.filter(s => s.is_critico_calculado).length;
  const sacadosAtencao = sacadosEnriquecidos.filter(s => s.is_atencao_calculado).length;
  const sacadosSaudaveis = sacadosEnriquecidos.filter(s => s.is_saudavel_calculado).length;

  const percentualCriticos = totalSacados > 0 ? (sacadosCriticos / totalSacados) * 100 : 0;
  const percentualAtencao = totalSacados > 0 ? (sacadosAtencao / totalSacados) * 100 : 0;
  const percentualSaudaveis = totalSacados > 0 ? (sacadosSaudaveis / totalSacados) * 100 : 0;

  const valorEmAbertoTotal = sacadosEnriquecidos.reduce((sum, s) => sum + (s.valor_em_aberto || 0), 0);
  const atritoMedio = totalSacados > 0
    ? sacadosEnriquecidos.reduce((sum, s) => sum + (s.indice_atrito || 0), 0) / totalSacados
    : 0;

  return {
    sacadosEnriquecidos,
    totalSacados,
    sacadosCriticos,
    sacadosAtencao,
    sacadosSaudaveis,
    percentualCriticos,
    percentualAtencao,
    percentualSaudaveis,
    valorEmAbertoTotal,
    atritoMedio,
  };
};

/**
 * Calcula métricas consolidadas de cedentes
 * Health agora vem do banco (calculado via healthEngine)
 */
export const calcularMetricasCedentes = (cedentes, sacados, interacoes) => {
  const cedentesEnriquecidos = cedentes.map(cedente => {
    // Health já calculado no banco via healthEngine
    const healthFinal = cedente.health_cedente || 'Atenção';
    const isCriticoPorLimite = cedente.limite_bloqueado || (cedente.percentual_limite_utilizado || 0) >= 100;

    return {
      ...cedente,
      health_cedente: healthFinal,
      is_critico_por_limite: isCriticoPorLimite,
    };
  });

  const totalCedentes = cedentesEnriquecidos.length;
  const cedentesCriticos = cedentesEnriquecidos.filter(c => c.health_cedente === 'Crítico').length;
  const cedentesAtencao = cedentesEnriquecidos.filter(c => c.health_cedente === 'Atenção').length;
  const cedentesSaudaveis = cedentesEnriquecidos.filter(c => c.health_cedente === 'Saudável').length;
  const cedentesAtivos = cedentesEnriquecidos.filter(c => c.status_atividade === 'Ativo').length;

  const percentualCriticos = totalCedentes > 0 ? (cedentesCriticos / totalCedentes) * 100 : 0;
  const percentualAtencao = totalCedentes > 0 ? (cedentesAtencao / totalCedentes) * 100 : 0;
  const percentualSaudaveis = totalCedentes > 0 ? (cedentesSaudaveis / totalCedentes) * 100 : 0;

  const valorEmAbertoTotal = cedentesEnriquecidos.reduce((sum, c) => sum + (c.valor_em_aberto || 0), 0);
  const atritoMedio = totalCedentes > 0
    ? cedentesEnriquecidos.reduce((sum, c) => sum + (c.media_indice_atrito || 0), 0) / totalCedentes
    : 0;

  const limitesBloqueados = cedentesEnriquecidos.filter(c => c.limite_bloqueado).length;
  const exposicaoCritica = cedentesEnriquecidos
    .filter(c => c.health_cedente === 'Crítico')
    .reduce((sum, c) => sum + (c.valor_em_aberto || 0), 0);

  return {
    cedentesEnriquecidos,
    totalCedentes,
    cedentesCriticos,
    cedentesAtencao,
    cedentesSaudaveis,
    cedentesAtivos,
    percentualCriticos,
    percentualAtencao,
    percentualSaudaveis,
    valorEmAbertoTotal,
    atritoMedio,
    limitesBloqueados,
    exposicaoCritica,
  };
};

/**
 * Calcula métricas consolidadas de títulos
 */
export const calcularMetricasTitulos = (titulos) => {
  const totalTitulos = titulos.length;
  const titulosAbertos = titulos.filter(t => t.status === 'Aberto').length;
  const titulosAtrasados = titulos.filter(t => t.status === 'Em Atraso').length;
  const titulosPagos = titulos.filter(t => t.status === 'Pago').length;
  const titulosCancelados = titulos.filter(t => t.status === 'Cancelado').length;

  const valorTotal = titulos.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
  const valorAberto = titulos
    .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
    .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
  const valorPago = titulos
    .filter(t => t.status === 'Pago')
    .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
  const valorAtrasado = titulos
    .filter(t => t.status === 'Em Atraso')
    .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

  const taxaInadimplencia = totalTitulos > 0 ? (titulosAtrasados / totalTitulos) * 100 : 0;
  const taxaPagamento = totalTitulos > 0 ? (titulosPagos / totalTitulos) * 100 : 0;
  const percentualValorAberto = valorTotal > 0 ? (valorAberto / valorTotal) * 100 : 0;

  return {
    totalTitulos,
    titulosAbertos,
    titulosAtrasados,
    titulosPagos,
    titulosCancelados,
    valorTotal,
    valorAberto,
    valorPago,
    valorAtrasado,
    taxaInadimplencia,
    taxaPagamento,
    percentualValorAberto,
  };
};

/**
 * Calcula métricas de interações por período
 */
export const calcularMetricasInteracoes = (interacoes, periodoDias = 30) => {
  const hoje = new Date();
  const dataLimite = new Date(hoje.getTime() - (periodoDias * 24 * 60 * 60 * 1000));

  const interacoesPeriodo = interacoes.filter(i => {
    const dataInteracao = new Date(i.created_date);
    return dataInteracao >= dataLimite;
  });

  const totalInteracoes = interacoesPeriodo.length;
  const interacoesCriticas = interacoesPeriodo.filter(i => i.e_critica).length;
  const interacoesPositivas = interacoesPeriodo.filter(i => i.e_positiva).length;
  const interacoesNeutras = totalInteracoes - interacoesCriticas - interacoesPositivas;

  const taxaCriticas = totalInteracoes > 0 ? (interacoesCriticas / totalInteracoes) * 100 : 0;
  const taxaPositivas = totalInteracoes > 0 ? (interacoesPositivas / totalInteracoes) * 100 : 0;

  // Por área
  const porArea = ['CS', 'Cobrança', 'Operacional', 'Crédito'].map(area => {
    const interacoesArea = interacoesPeriodo.filter(i => i.area_responsavel === area);
    return {
      area,
      total: interacoesArea.length,
      criticas: interacoesArea.filter(i => i.e_critica).length,
      positivas: interacoesArea.filter(i => i.e_positiva).length,
    };
  });

  // Por clima
  const porClima = ['Suave', 'Neutro', 'Tenso', 'Crítico'].map(clima => {
    const interacoesClima = interacoesPeriodo.filter(i => i.clima === clima);
    return {
      clima,
      total: interacoesClima.length,
    };
  });

  return {
    totalInteracoes,
    interacoesCriticas,
    interacoesPositivas,
    interacoesNeutras,
    taxaCriticas,
    taxaPositivas,
    porArea,
    porClima,
  };
};

/**
 * Calcula métricas de alertas
 */
export const calcularMetricasAlertas = (alertas) => {
  const totalAlertas = alertas.length;
  const alertasNovos = alertas.filter(a => a.status === 'Novo').length;
  const alertasAndamento = alertas.filter(a => a.status === 'Em Andamento').length;
  const alertasResolvidos = alertas.filter(a => a.status === 'Resolvido').length;
  const alertasArquivados = alertas.filter(a => a.status === 'Arquivado').length;

  const alertasAtivos = alertasNovos + alertasAndamento;

  const porPrioridade = {
    alta: alertas.filter(a => a.prioridade === 'Alta' && ['Novo', 'Em Andamento'].includes(a.status)).length,
    media: alertas.filter(a => a.prioridade === 'Média' && ['Novo', 'Em Andamento'].includes(a.status)).length,
    baixa: alertas.filter(a => a.prioridade === 'Baixa' && ['Novo', 'Em Andamento'].includes(a.status)).length,
  };

  const porTipo = alertas.reduce((acc, a) => {
    acc[a.tipo] = (acc[a.tipo] || 0) + 1;
    return acc;
  }, {});

  return {
    totalAlertas,
    alertasNovos,
    alertasAndamento,
    alertasResolvidos,
    alertasArquivados,
    alertasAtivos,
    porPrioridade,
    porTipo,
  };
};

/**
 * Calcula score de performance de um cedente (0-100)
 * Usa dados já calculados (health_cedente, métricas, etc)
 */
export const calcularScorePerformance = (cedente, sacados, titulos, interacoes) => {
  let score = 100;

  // Health como base do score
  if (cedente.health_cedente === 'Crítico') score -= 40;
  else if (cedente.health_cedente === 'Atenção') score -= 20;

  // Penalidades
  score -= (cedente.media_indice_atrito || 0) * 0.3; // Atrito
  score -= (cedente.percentual_sacados_criticos || 0) * 0.4; // Sacados críticos

  // Bonificações
  const interacoesCedente = interacoes.filter(i => i.cedente_id === cedente.id);
  const interacoesPositivas = interacoesCedente.filter(i => i.e_positiva).length;
  score += interacoesPositivas * 2;

  // Penalidade por limite bloqueado
  if (cedente.limite_bloqueado) {
    score -= 50;
  }

  return Math.max(0, Math.min(100, score));
};

/**
 * Calcula tendências temporais (últimos 6 meses)
 */
export const calcularTendenciasTemporais = (titulos, interacoes, alertas) => {
  const meses = [];
  const hoje = new Date();
  
  for (let i = 5; i >= 0; i--) {
    const mes = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const mesProximo = new Date(hoje.getFullYear(), hoje.getMonth() - i + 1, 1);
    
    const titulosMes = titulos.filter(t => {
      const dataVenc = new Date(t.data_vencimento);
      return dataVenc >= mes && dataVenc < mesProximo;
    });

    const interacoesMes = interacoes.filter(i => {
      const dataInt = new Date(i.created_date);
      return dataInt >= mes && dataInt < mesProximo;
    });

    const alertasMes = alertas.filter(a => {
      const dataAlert = new Date(a.created_date);
      return dataAlert >= mes && dataAlert < mesProximo;
    });

    const valorAberto = titulosMes
      .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

    const valorPago = titulosMes
      .filter(t => t.status === 'Pago')
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

    const titulosAtrasados = titulosMes.filter(t => t.status === 'Em Atraso').length;
    const taxaInadimplencia = titulosMes.length > 0 ? (titulosAtrasados / titulosMes.length) * 100 : 0;

    const interacoesCriticas = interacoesMes.filter(i => i.e_critica).length;
    const alertasAlta = alertasMes.filter(a => a.prioridade === 'Alta').length;

    meses.push({
      mes: mes.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
      mesCompleto: mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
      valorAberto: valorAberto / 1000, // Em milhares
      valorPago: valorPago / 1000,
      taxaInadimplencia,
      interacoesCriticas,
      interacoesTotal: interacoesMes.length,
      alertasAlta,
      titulosAtrasados,
    });
  }

  return meses;
};

/**
 * Calcula concentração de risco
 */
export const calcularConcentracaoRisco = (cedentes, limite = 10) => {
  return cedentes
    .filter(c => (c.valor_em_aberto || 0) > 0)
    .sort((a, b) => (b.valor_em_aberto || 0) - (a.valor_em_aberto || 0))
    .slice(0, limite)
    .map(c => ({
      id: c.id,
      nome: c.nome,
      valorAberto: c.valor_em_aberto || 0,
      percentualLimite: c.percentual_limite_utilizado || 0,
      health: c.health_cedente,
      limiteBloqueado: c.limite_bloqueado || false,
      percentualSacadosCriticos: c.percentual_sacados_criticos || 0,
    }));
};

/**
 * Identifica oportunidades de expansão
 */
export const identificarOportunidadesExpansao = (cedentes, interacoes, limite = 10) => {
  return cedentes
    .filter(c => {
      const atrito = c.media_indice_atrito || 0;
      const percSacadosCriticos = c.percentual_sacados_criticos || 0;
      const percLimite = c.percentual_limite_utilizado || 0;
      
      return (
        c.health_cedente === 'Saudável' &&
        !c.limite_bloqueado &&
        atrito < 30 &&
        percSacadosCriticos < 10 &&
        percLimite < 80 &&
        (c.valor_em_aberto || 0) > 50000
      );
    })
    .map(c => {
      const interacoesCedente = interacoes.filter(i => i.cedente_id === c.id);
      const interacoesRecentes = interacoesCedente.filter(i => {
        const dias = (new Date() - new Date(i.created_date)) / (1000 * 60 * 60 * 24);
        return dias <= 60;
      });
      const interacoesPositivas = interacoesRecentes.filter(i => i.e_positiva).length;

      return {
        ...c,
        potencial_expansao: (100 - (c.percentual_limite_utilizado || 0)) * (c.limite_credito || 0) / 100,
        interacoes_positivas_recentes: interacoesPositivas,
        score_oportunidade: (100 - atrito) * 0.4 + (100 - (c.percentual_limite_utilizado || 0)) * 0.3 + interacoesPositivas * 5,
      };
    })
    .sort((a, b) => b.score_oportunidade - a.score_oportunidade)
    .slice(0, limite);
};

/**
 * Calcula eficiência operacional
 */
export const calcularEficienciaOperacional = (notas, tarefas) => {
  const totalTarefas = tarefas.length;
  const tarefasConcluidas = tarefas.filter(t => t.status === 'Concluída').length;
  const tarefasPendentes = tarefas.filter(t => t.status === 'Pendente').length;
  const tarefasAtrasadas = tarefas.filter(t => {
    if (!t.data_vencimento || t.status === 'Concluída') return false;
    return new Date(t.data_vencimento) < new Date();
  }).length;

  const taxaConclusao = totalTarefas > 0 ? (tarefasConcluidas / totalTarefas) * 100 : 0;

  const tempoMedioConclusao = tarefas
    .filter(t => t.status === 'Concluída' && t.data_conclusao)
    .reduce((acc, t) => {
      const dias = (new Date(t.data_conclusao) - new Date(t.created_date)) / (1000 * 60 * 60 * 24);
      return acc + dias;
    }, 0) / (tarefasConcluidas || 1);

  const notasRecentes = notas.filter(n => {
    const dias = (new Date() - new Date(n.created_date)) / (1000 * 60 * 60 * 24);
    return dias <= 30;
  }).length;

  return {
    totalTarefas,
    tarefasConcluidas,
    tarefasPendentes,
    tarefasAtrasadas,
    taxaConclusao,
    tempoMedioConclusao,
    totalNotas: notas.length,
    notasRecentes,
  };
};

/**
 * Health helper (fallback local)
 */
const calcularHealthCedenteLocal = (cedente, sacados) => {
  // Usar health já calculado no banco como prioridade
  if (cedente.health_cedente) return cedente.health_cedente;
  
  // Fallback local básico
  const criticos = sacados.filter(s => s.health_sacado === 'Crítico').length;
  const total = sacados.length;
  const percCriticos = total > 0 ? (criticos / total) * 100 : 0;
  
  if (cedente.limite_bloqueado || percCriticos >= 40) return 'Crítico';
  if (percCriticos >= 15 || criticos >= 2) return 'Atenção';
  return 'Saudável';
};

export default {
  calcularMetricasSacados,
  calcularMetricasCedentes,
  calcularMetricasTitulos,
  calcularMetricasInteracoes,
  calcularMetricasAlertas,
  calcularScorePerformance,
  calcularTendenciasTemporais,
  calcularConcentracaoRisco,
  identificarOportunidadesExpansao,
  calcularEficienciaOperacional,
};