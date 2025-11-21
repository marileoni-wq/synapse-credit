import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Buscar dados
    const cedentes = await base44.asServiceRole.entities.Cedente.list();
    const titulos = await base44.asServiceRole.entities.Titulo.list();
    const sacados = await base44.asServiceRole.entities.Sacado.list();
    const interacoes = await base44.asServiceRole.entities.Interacao.list();
    
    const oportunidadesGeradas = [];
    
    // Para cada cedente, analisar HISTÓRICO e projetar FUTURO
    for (const cedente of cedentes) {
      if (!cedente.id || cedente.status_atividade !== 'Ativo') continue;
      
      const titulosCedente = titulos.filter(t => t.cedente_id === cedente.id);
      if (titulosCedente.length === 0) continue;
      
      // ANALISAR HISTÓRICO (todos os títulos, independente de status_oportunidade)
      const padraoHistorico = analisarPadraoHistorico(titulosCedente, sacados);
      
      if (!padraoHistorico || !padraoHistorico.mesesComAtividade || padraoHistorico.mesesComAtividade.length === 0) {
        continue; // Sem histórico suficiente, pular cedente
      }
      
      // PROJETAR PRÓXIMOS PERÍODOS baseado no histórico
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      const proximosPeriodos = [];
      
      // Analisar próximos 6 meses (incluindo o mês atual se ainda há dias nele)
      for (let i = 0; i <= 6; i++) {
        const mesProjecao = new Date(hoje.getFullYear(), hoje.getMonth() + i, 1);
        const mesNumero = mesProjecao.getMonth();
        const mesAno = `${mesProjecao.getFullYear()}-${String(mesProjecao.getMonth() + 1).padStart(2, '0')}`;
        
        // Verificar se há padrão histórico para este mês
        const dadosHistoricoMes = padraoHistorico.mesesComAtividade.find(m => m.mes === mesNumero);
        
        // Incluir todos os meses com histórico, independente do valor (remover threshold de 20k)
        if (dadosHistoricoMes && dadosHistoricoMes.valorTotal > 0) {
          proximosPeriodos.push({
            mesAno,
            mes: mesNumero,
            mes_label: mesProjecao.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
            mes_inicio: `${mesAno}-01`,
            projecao: dadosHistoricoMes,
            diasParaInicio: Math.ceil((mesProjecao - hoje) / (1000 * 60 * 60 * 24))
          });
        }
      }
      
      // Gerar oportunidades para os períodos projetados
      for (const periodo of proximosPeriodos) {
        const valorProjetado = periodo.projecao.valorTotal;
        const limiteUtilizado = cedente.percentual_limite_utilizado || 0;
        const faturamento = cedente.faturamento_mensal || 0;

        // Buscar títulos reais do cedente no período ESPECÍFICO (mês e ano corretos)
        const anoProjecao = parseInt(periodo.mesAno.split('-')[0]);
        const mesProjecao = parseInt(periodo.mesAno.split('-')[1]) - 1; // JavaScript months são 0-indexed
        
        const titulosNoPeriodo = titulosCedente.filter(t => {
          if (!t.data_vencimento) return false;
          const vencimento = new Date(t.data_vencimento + 'T00:00:00');
          const mesVencimento = vencimento.getMonth();
          const anoVencimento = vencimento.getFullYear();
          
          // Filtrar por mês E ano corretos
          return mesVencimento === mesProjecao && anoVencimento === anoProjecao;
        });
        
        // Calcular valor real em aberto que pode gerar operação
        const titulosEmAbertoNoPeriodo = titulosNoPeriodo.filter(t => 
          t.status === 'Aberto' && t.status_oportunidade === 'Em aberto / ainda pode gerar operação'
        );
        const valorRealAberto = titulosEmAbertoNoPeriodo.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

        // Sacado principal do histórico
        const sacadoPrincipalId = periodo.projecao.sacadoPrincipal;
        const sacadoPrincipal = sacados.find(s => s.id === sacadoPrincipalId);
        const valorSacadoPrincipal = periodo.projecao.valorSacadoPrincipal;
        const ocorrenciasSacadoPrincipal = periodo.projecao.ocorrenciasSacadoPrincipal;

        // USAR O VALOR REAL EM ABERTO, OU O HISTÓRICO SE NÃO HOUVER TÍTULOS AINDA
        const valorOportunidade = valorRealAberto > 0 
          ? valorRealAberto 
          : ((sacadoPrincipal && valorSacadoPrincipal > 0) ? valorSacadoPrincipal : valorProjetado);
        const ocorrenciasOportunidade = (sacadoPrincipal && ocorrenciasSacadoPrincipal > 0) ? ocorrenciasSacadoPrincipal : periodo.projecao.ocorrencias;

        // Prioridade baseada em valor real
        let prioridade = 'Média';
        if (valorOportunidade >= 100000 || periodo.diasParaInicio <= 30) prioridade = 'Alta';
        if (valorOportunidade < 50000 && periodo.diasParaInicio > 60) prioridade = 'Baixa';

        // Tipo de operação baseado em padrão histórico
        let tipoOperacao = 'Antecipação';
        if (ocorrenciasOportunidade >= 3) tipoOperacao = 'Programa Recorrente';
        if (valorOportunidade >= 150000) tipoOperacao = 'Cessão';

        // Analisar padrões do sacado
        const padroesSacado = sacadoPrincipal ? analisarPadroesSacado(sacadoPrincipal, titulos, interacoes) : null;

        // Gerar insight FOCADO NO FUTURO com IA
        const insight = await gerarInsightFuturoIA(
          base44,
          cedente,
          periodo,
          valorOportunidade,
          ocorrenciasOportunidade,
          sacadoPrincipal,
          padroesSacado,
          limiteUtilizado,
          faturamento,
          padraoHistorico,
          titulosNoPeriodo
        );
        
        // Verificar se já existe oportunidade similar
        const oportunidadesExistentes = await base44.asServiceRole.entities.Oportunidade.filter({
          cedente_id: cedente.id,
          periodo_relevante: periodo.mes_label
        });
        
        if (oportunidadesExistentes.length === 0) {
          // Encontrar data de vencimento mais próxima
          const tituloMaisProximo = titulosNoPeriodo.length > 0 
            ? titulosNoPeriodo.sort((a, b) => new Date(a.data_vencimento + 'T00:00:00') - new Date(b.data_vencimento + 'T00:00:00'))[0]
            : null;
          
          const oportunidade = {
            cedente_id: cedente.id,
            cedente_nome: cedente.nome,
            sacado_id: sacadoPrincipalId || null,
            sacado_nome: sacadoPrincipal?.nome || null,
            titulo_curto: `Próxima janela de operação em ${periodo.mes_label}`,
            periodo_relevante: periodo.mes_label,
            mes_inicio: periodo.mes_inicio,
            mes_fim: `${periodo.mesAno}-${new Date(parseInt(periodo.mesAno.split('-')[0]), parseInt(periodo.mesAno.split('-')[1]), 0).getDate()}`,
            valor_potencial: valorOportunidade,
            tipo_operacao: tipoOperacao,
            prioridade: prioridade,
            status: 'Nova',
            insight_ia: insight.texto,
            timing_abordagem: insight.timing,
            justificativa: insight.justificativa,
            data_vencimento_mais_proxima: tituloMaisProximo?.data_vencimento || null,
            data_geracao: new Date().toISOString().split('T')[0],
            data_ultima_atualizacao: new Date().toISOString().split('T')[0],
          };
          
          await base44.asServiceRole.entities.Oportunidade.create(oportunidade);
          oportunidadesGeradas.push(oportunidade);
        }
      }
    }
    
    return Response.json({
      success: true,
      oportunidades_geradas: oportunidadesGeradas.length,
      mensagem: `${oportunidadesGeradas.length} novas oportunidades comerciais identificadas`
    });
    
  } catch (error) {
    console.error('Erro ao gerar oportunidades:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});

function analisarPadraoHistorico(titulosCedente, sacados) {
  // Agrupar por mês de vencimento
  const atividadePorMes = {};
  
  titulosCedente.forEach(t => {
    if (!t.data_vencimento) return;
    const mes = new Date(t.data_vencimento + 'T00:00:00').getMonth();
    
    if (!atividadePorMes[mes]) {
      atividadePorMes[mes] = {
        valores: [],
        sacados: {},
        ocorrenciasSacado: {},
        ocorrencias: 0
      };
    }
    
    atividadePorMes[mes].valores.push(t.valor_nominal || 0);
    atividadePorMes[mes].ocorrencias++;
    
    if (t.sacado_id) {
      atividadePorMes[mes].sacados[t.sacado_id] = (atividadePorMes[mes].sacados[t.sacado_id] || 0) + (t.valor_nominal || 0);
      atividadePorMes[mes].ocorrenciasSacado[t.sacado_id] = (atividadePorMes[mes].ocorrenciasSacado[t.sacado_id] || 0) + 1;
    }
  });
  
  // Calcular total por mês e identificar sacados principais
  const mesesComAtividade = Object.entries(atividadePorMes).map(([mes, dados]) => {
    const valorTotal = dados.valores.reduce((a, b) => a + b, 0);
    const sacadoPrincipal = Object.entries(dados.sacados).sort((a, b) => b[1] - a[1])[0]?.[0];
    const valorSacadoPrincipal = sacadoPrincipal ? dados.sacados[sacadoPrincipal] : 0;
    const ocorrenciasSacadoPrincipal = sacadoPrincipal ? dados.ocorrenciasSacado[sacadoPrincipal] : 0;
    
    return {
      mes: parseInt(mes),
      valorTotal,
      ocorrencias: dados.ocorrencias,
      sacadoPrincipal,
      valorSacadoPrincipal,
      ocorrenciasSacadoPrincipal
    };
  }).filter(m => m.valorTotal > 0);
  
  return {
    mesesComAtividade,
    totalTitulos: titulosCedente.length
  };
}

function analisarPadroesSacado(sacado, titulos, interacoes) {
  const titulosSacado = titulos.filter(t => t.sacado_id === sacado.id);
  const titulosPagos = titulosSacado.filter(t => t.status === 'Pago' && t.data_pagamento);
  
  // Padrão de pagamento (média de atraso)
  let somaAtrasos = 0;
  let countAtrasos = 0;
  titulosPagos.forEach(t => {
    if (t.atraso_dias) {
      somaAtrasos += t.atraso_dias;
      countAtrasos++;
    }
  });
  const mediaAtrasos = countAtrasos > 0 ? somaAtrasos / countAtrasos : 0;
  
  // Meses com maior volume (sazonalidade)
  const volumePorMes = {};
  titulosSacado.forEach(t => {
    if (!t.data_vencimento) return;
    const mes = new Date(t.data_vencimento + 'T00:00:00').getMonth();
    volumePorMes[mes] = (volumePorMes[mes] || 0) + (t.valor_nominal || 0);
  });
  
  const mesesAltoVolume = Object.entries(volumePorMes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([mes]) => parseInt(mes));
  
  // Histórico de interações críticas
  const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
  const interacoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
  
  return {
    mediaAtrasos,
    mesesAltoVolume,
    totalTitulos: titulosSacado.length,
    interacoesCriticas,
    percentualPago: titulosSacado.length > 0 ? (titulosPagos.length / titulosSacado.length) * 100 : 0
  };
}

async function gerarInsightFuturoIA(base44, cedente, periodo, valorOportunidade, ocorrenciasOportunidade, sacadoPrincipal, padroesSacado, limiteUtilizado, faturamento, padraoHistorico, titulosNoPeriodo) {
  const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const mesAno = periodo.mesAno;
  const mes = parseInt(mesAno.split('-')[1]);
  const diasParaInicio = periodo.diasParaInicio;
  
  // Encontrar título com vencimento mais próximo
  const tituloMaisProximo = titulosNoPeriodo.length > 0 
    ? titulosNoPeriodo.sort((a, b) => new Date(a.data_vencimento + 'T00:00:00') - new Date(b.data_vencimento + 'T00:00:00'))[0]
    : null;
  const dataVencimentoReal = tituloMaisProximo?.data_vencimento || null;
  
  let vencimentoPrompt = '';
  if (dataVencimentoReal) {
    const dataVenc = new Date(dataVencimentoReal + 'T00:00:00');
    vencimentoPrompt = `VENCIMENTO REAL: ${dataVenc.getDate()}/${dataVenc.getMonth() + 1}/${dataVenc.getFullYear()}\n`;
  }
  
  const prompt = `Você é um analista comercial. Gere um insight SUCINTO (máximo 2-3 linhas) sobre esta oportunidade:

CEDENTE: ${cedente.nome}
${vencimentoPrompt}HISTÓRICO: ${ocorrenciasOportunidade} operações ${sacadoPrincipal ? `com ${sacadoPrincipal.nome}` : ''} em ${periodo.mes_label.split('/')[0]} no valor de ${formatarValor(valorOportunidade)}
${sacadoPrincipal ? `SACADO: ${sacadoPrincipal.nome}` : ''}

Escreva UMA FRASE CURTA E DIRETA explicando POR QUE esta é uma boa oportunidade comercial, focando em dados concretos do histórico.`;

  try {
    const response = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: prompt,
      add_context_from_internet: false
    });
    
    const insightIA = typeof response === 'string' ? response : (response?.data || response?.output || '');
    
    // Se a IA não retornou nada útil, usar fallback
    if (!insightIA || insightIA.length < 50) {
      return gerarInsightFuturoBasico(cedente, periodo, valorOportunidade, ocorrenciasOportunidade, sacadoPrincipal, limiteUtilizado, faturamento, padroesSacado, titulosNoPeriodo);
    }
    
    // Limpar caracteres especiais e markdown
    const textoLimpo = insightIA.replace(/\*\*/g, '').replace(/#+/g, '').replace(/\d+\./g, '').trim();
    
    // Pegar só as primeiras 2-3 linhas como insight
    const linhas = textoLimpo.split('\n').filter(l => l.trim());
    const insightCurto = linhas.slice(0, 2).join(' ').substring(0, 400);
    
    // Gerar timing preciso baseado em títulos reais
    const timingPreciso = gerarTimingPreciso(periodo, diasParaInicio, titulosNoPeriodo);
    
    // Gerar justificativa
    const justificativaTexto = gerarJustificativa(ocorrenciasOportunidade, valorOportunidade, periodo, sacadoPrincipal, padroesSacado, faturamento, cedente, dataVencimentoReal);
    
    // Fallback se ainda estiver vazio
    const resultado = gerarInsightFuturoBasico(cedente, periodo, valorOportunidade, ocorrenciasOportunidade, sacadoPrincipal, limiteUtilizado, faturamento, padroesSacado, titulosNoPeriodo);
    
    return {
      texto: insightCurto || resultado.texto,
      timing: timingPreciso,
      justificativa: justificativaTexto
    };
  } catch (error) {
    console.error('Erro ao gerar insight com IA:', error);
    return gerarInsightFuturoBasico(cedente, periodo, valorOportunidade, ocorrenciasOportunidade, sacadoPrincipal, limiteUtilizado, faturamento, padroesSacado, titulosNoPeriodo);
  }
}

function extrairTiming(texto) {
  const patterns = [
    /timing[:\s]+([^\n]+)/i,
    /abordar[:\s]+([^\n]+)/i,
    /(próximos?\s+\d+\s+dias?|imediato|urgente|[\d]+-[\d]+\s+dias)/i
  ];
  
  for (const pattern of patterns) {
    const match = texto.match(pattern);
    if (match) return match[1] || match[0];
  }
  return null;
}

function gerarTimingPreciso(periodo, diasParaInicio, titulosNoPeriodo) {
  const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  
  // Se não há títulos reais no período, retornar vazio
  if (!titulosNoPeriodo || titulosNoPeriodo.length === 0) {
    return "";
  }
  
  // Encontrar o título com vencimento mais próximo (não mutate o array original)
  const titulosOrdenados = [...titulosNoPeriodo].sort((a, b) => {
    const dataA = new Date(a.data_vencimento + 'T00:00:00');
    const dataB = new Date(b.data_vencimento + 'T00:00:00');
    return dataA - dataB;
  });
  
  const tituloReferencia = titulosOrdenados[0];
  
  // Parsear corretamente a data evitando problemas de timezone
  const dataVencimento = new Date(tituloReferencia.data_vencimento + 'T00:00:00');
  
  // Calcular 1 a 3 dias antes do vencimento
  const dataContatoInicio = new Date(dataVencimento);
  dataContatoInicio.setDate(dataVencimento.getDate() - 3);
  
  const dataContatoFim = new Date(dataVencimento);
  dataContatoFim.setDate(dataVencimento.getDate() - 1);
  
  const diaInicio = dataContatoInicio.getDate();
  const diaFim = dataContatoFim.getDate();
  const mesContatoInicio = meses[dataContatoInicio.getMonth()];
  const mesContatoFim = meses[dataContatoFim.getMonth()];
  const anoContatoInicio = dataContatoInicio.getFullYear();
  const anoContatoFim = dataContatoFim.getFullYear();
  const diaVencimento = dataVencimento.getDate();
  const mesVencimento = meses[dataVencimento.getMonth()];
  const anoVencimento = dataVencimento.getFullYear();
  
  // Se as datas de início e fim do contato estão no mesmo mês
  if (mesContatoInicio === mesContatoFim && anoContatoInicio === anoContatoFim) {
    return `Timing ideal: Iniciar contato entre os dias ${diaInicio} e ${diaFim} de ${mesContatoInicio} de ${anoContatoInicio}, para ter 1 a 3 dias de antecedência em relação ao vencimento real em ${diaVencimento} de ${mesVencimento} de ${anoVencimento}.`;
  } else {
    // Se as datas cruzam meses (ex: 30/jan a 1/fev)
    return `Timing ideal: Iniciar contato entre ${diaInicio} de ${mesContatoInicio} e ${diaFim} de ${mesContatoFim} de ${anoContatoFim}, para ter 1 a 3 dias de antecedência em relação ao vencimento real em ${diaVencimento} de ${mesVencimento} de ${anoVencimento}.`;
  }
}

function gerarJustificativa(ocorrencias, valorProjetado, periodo, sacadoPrincipal, padroesSacado, faturamento, cedente, dataVencimentoReal = null) {
  const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  
  let justificativa = `Motivo: O histórico da operação indica que a empresa ${cedente.nome} possui transações no valor de ${formatarValor(valorProjetado)} neste período. `;
  
  let dataVencimentoStr = periodo.mes_label;
  if (dataVencimentoReal) {
    const data = new Date(dataVencimentoReal + 'T00:00:00');
    dataVencimentoStr = `${data.getDate()} de ${meses[data.getMonth()]} de ${data.getFullYear()}`;
  }
  
  justificativa += `Como a próxima data de vencimento está prevista para ${dataVencimentoStr} e falta pouco mais de ${Math.ceil(periodo.diasParaInicio / 30)} mês${periodo.diasParaInicio > 60 ? 'es' : ''}, `;
  
  if (sacadoPrincipal) {
    justificativa += `uma abordagem proativa nesse período pode facilitar a negociação do plano de pagamento ou a antecipação de títulos, `;
  } else {
    justificativa += `uma abordagem proativa pode facilitar a negociação, `;
  }
  
  justificativa += `evitando surpresas, como prazos ou condições de pagamento, antes da data do vencimento. `;
  
  justificativa += `Isso garantirá que ambas as partes estejam alinhadas e minimizará riscos de inadimplência.`;
  
  return justificativa;
}

function gerarInsightFuturoBasico(cedente, periodo, valorOportunidade, ocorrenciasOportunidade, sacadoPrincipal, limiteUtilizado, faturamento, padroesSacado, titulosNoPeriodo) {
  let texto = `Histórico indica ${ocorrenciasOportunidade} operações em ${periodo.mes_label.split('/')[0]} no valor de ${formatarValor(valorOportunidade)}`;
  if (sacadoPrincipal) {
    texto += `, principalmente com ${sacadoPrincipal.nome}`;
  }
  texto += `.`;
  
  const timing = gerarTimingPreciso(periodo, periodo.diasParaInicio, titulosNoPeriodo);
  const dataVencimentoReal = titulosNoPeriodo && titulosNoPeriodo.length > 0 
    ? titulosNoPeriodo.sort((a, b) => new Date(a.data_vencimento + 'T00:00:00') - new Date(b.data_vencimento + 'T00:00:00'))[0]?.data_vencimento
    : null;
  const justificativa = gerarJustificativa(ocorrenciasOportunidade, valorOportunidade, periodo, sacadoPrincipal, padroesSacado, faturamento, cedente, dataVencimentoReal);
  
  return { texto, timing, justificativa };
}

function formatarValor(valor) {
  if (!valor) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}