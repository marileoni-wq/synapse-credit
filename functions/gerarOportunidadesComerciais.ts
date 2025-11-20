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
      const proximosPeriodos = [];
      
      // Analisar próximos 6 meses
      for (let i = 1; i <= 6; i++) {
        const mesProjecao = new Date(hoje.getFullYear(), hoje.getMonth() + i, 1);
        const mesNumero = mesProjecao.getMonth();
        const mesAno = `${mesProjecao.getFullYear()}-${String(mesProjecao.getMonth() + 1).padStart(2, '0')}`;
        
        // Verificar se há padrão histórico para este mês
        const dadosHistoricoMes = padraoHistorico.mesesComAtividade.find(m => m.mes === mesNumero);
        
        if (dadosHistoricoMes && dadosHistoricoMes.mediaValor > 20000) {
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
        const valorProjetado = periodo.projecao.mediaValor;
        const limiteUtilizado = cedente.percentual_limite_utilizado || 0;
        const faturamento = cedente.faturamento_mensal || 0;
        
        // Prioridade baseada em valor projetado e timing
        let prioridade = 'Média';
        if (valorProjetado >= 100000 || periodo.diasParaInicio <= 30) prioridade = 'Alta';
        if (valorProjetado < 50000 && periodo.diasParaInicio > 60) prioridade = 'Baixa';
        
        // Tipo de operação baseado em padrão histórico
        let tipoOperacao = 'Antecipação';
        if (periodo.projecao.ocorrencias >= 3) tipoOperacao = 'Programa Recorrente';
        if (valorProjetado >= 150000) tipoOperacao = 'Cessão';
        
        // Sacado principal do histórico
        const sacadoPrincipalId = periodo.projecao.sacadoPrincipal;
        const sacadoPrincipal = sacados.find(s => s.id === sacadoPrincipalId);
        
        // Analisar padrões do sacado
        const padroesSacado = sacadoPrincipal ? analisarPadroesSacado(sacadoPrincipal, titulos, interacoes) : null;
        
        // Gerar insight FOCADO NO FUTURO com IA
        const insight = await gerarInsightFuturoIA(
          base44,
          cedente,
          periodo,
          valorProjetado,
          sacadoPrincipal,
          padroesSacado,
          limiteUtilizado,
          faturamento,
          padraoHistorico
        );
        
        // Verificar se já existe oportunidade similar
        const oportunidadesExistentes = await base44.asServiceRole.entities.Oportunidade.filter({
          cedente_id: cedente.id,
          periodo_relevante: periodo.mes_label
        });
        
        if (oportunidadesExistentes.length === 0) {
          const oportunidade = {
            cedente_id: cedente.id,
            cedente_nome: cedente.nome,
            sacado_id: sacadoPrincipalId || null,
            sacado_nome: sacadoPrincipal?.nome || null,
            titulo_curto: `Próxima janela de operação em ${periodo.mes_label}`,
            periodo_relevante: periodo.mes_label,
            mes_inicio: periodo.mes_inicio,
            mes_fim: `${periodo.mesAno}-${new Date(parseInt(periodo.mesAno.split('-')[0]), parseInt(periodo.mesAno.split('-')[1]), 0).getDate()}`,
            valor_potencial: valorProjetado,
            tipo_operacao: tipoOperacao,
            prioridade: prioridade,
            status: 'Nova',
            insight_ia: insight.texto,
            timing_abordagem: insight.timing,
            justificativa: insight.justificativa,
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
    const mes = new Date(t.data_vencimento).getMonth();
    
    if (!atividadePorMes[mes]) {
      atividadePorMes[mes] = {
        valores: [],
        sacados: {},
        ocorrencias: 0
      };
    }
    
    atividadePorMes[mes].valores.push(t.valor_nominal || 0);
    atividadePorMes[mes].ocorrencias++;
    
    if (t.sacado_id) {
      atividadePorMes[mes].sacados[t.sacado_id] = (atividadePorMes[mes].sacados[t.sacado_id] || 0) + (t.valor_nominal || 0);
    }
  });
  
  // Calcular médias e identificar sacados principais
  const mesesComAtividade = Object.entries(atividadePorMes).map(([mes, dados]) => {
    const mediaValor = dados.valores.reduce((a, b) => a + b, 0) / dados.valores.length;
    const sacadoPrincipal = Object.entries(dados.sacados).sort((a, b) => b[1] - a[1])[0]?.[0];
    
    return {
      mes: parseInt(mes),
      mediaValor,
      ocorrencias: dados.ocorrencias,
      sacadoPrincipal
    };
  }).filter(m => m.mediaValor > 0);
  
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
    const mes = new Date(t.data_vencimento).getMonth();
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

async function gerarInsightFuturoIA(base44, cedente, periodo, valorProjetado, sacadoPrincipal, padroesSacado, limiteUtilizado, faturamento, padraoHistorico) {
  const mesAno = periodo.mesAno;
  const mes = parseInt(mesAno.split('-')[1]);
  const diasParaInicio = periodo.diasParaInicio;
  const ocorrenciasHistoricas = periodo.projecao.ocorrencias;
  
  // Construir contexto FOCADO NO FUTURO
  const contexto = {
    cedente: {
      nome: cedente.nome,
      segmento: cedente.segmento_cedente,
      cnae: cedente.cnae_principal,
      cnae_descricao: cedente.cnae_descricao,
      faturamento_mensal: faturamento,
      limite_utilizado: limiteUtilizado,
      analise_risco_cnae: cedente.analise_risco_cnae
    },
    sacado_principal: sacadoPrincipal ? {
      nome: sacadoPrincipal.nome,
      cnae: sacadoPrincipal.cnae_principal,
      atividade_principal: sacadoPrincipal.atividade_principal,
      padroes: padroesSacado
    } : null,
    projecao: {
      valor_medio: valorProjetado,
      mes_numero: mes,
      mes_label: periodo.mes_label,
      dias_para_inicio: diasParaInicio,
      ocorrencias_historicas: ocorrenciasHistoricas,
      base_historico: padraoHistorico.totalTitulos
    }
  };
  
  const prompt = `Você é um analista comercial de uma securitizadora focado em GERAR NOVAS OPERAÇÕES.

CEDENTE: ${contexto.cedente.nome}
SEGMENTO: ${contexto.cedente.segmento}
HISTÓRICO: ${ocorrenciasHistoricas} operações em ${periodo.mes_label.split('/')[0]} com valor médio de ${formatarValor(valorProjetado)}
${sacadoPrincipal ? `SACADO PRINCIPAL: ${sacadoPrincipal.nome}` : ''}
PRÓXIMO PERÍODO: ${periodo.mes_label} (faltam ${diasParaInicio} dias)

SEU OBJETIVO: Sugerir uma abordagem comercial para CAPTAR NOVA OPERAÇÃO.

Escreva 2-3 parágrafos diretos e práticos focando em:
1. QUANDO e COMO abordar o cedente para propor antecipação/desconto de recebíveis
2. Por que AGORA é o momento ideal baseado no histórico de emissão de notas
3. Qual produto/operação propor (antecipação, cessão, programa recorrente)

FOQUE EM OPORTUNIDADE COMERCIAL, não em cobrança ou inadimplência.`;

  try {
    const response = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: prompt,
      add_context_from_internet: false
    });
    
    const insightIA = typeof response === 'string' ? response : (response?.data || response?.output || '');
    
    // Se a IA não retornou nada útil, usar fallback
    if (!insightIA || insightIA.length < 50) {
      return gerarInsightFuturoBasico(cedente, periodo, valorProjetado, sacadoPrincipal, limiteUtilizado, faturamento, padroesSacado);
    }
    
    // Limpar caracteres especiais e markdown
    const textoLimpo = insightIA.replace(/\*\*/g, '').replace(/#+/g, '').replace(/\d+\./g, '').trim();
    
    // Dividir em parágrafos
    const paragrafos = textoLimpo.split('\n\n').filter(p => p.trim()).map(p => p.trim());
    
    // Usar tudo como insight principal
    const insightCompleto = paragrafos.slice(0, 2).join('\n\n'); // Primeiros 2 parágrafos
    const justificativaTexto = paragrafos.slice(2).join('\n\n'); // Resto como justificativa
    
    // Fallback se ainda estiver vazio
    const resultado = gerarInsightFuturoBasico(cedente, periodo, valorProjetado, sacadoPrincipal, limiteUtilizado, faturamento, padroesSacado);
    
    return {
      texto: (insightCompleto || resultado.texto).substring(0, 800),
      timing: '', // Não usado mais
      justificativa: (justificativaTexto || resultado.justificativa).substring(0, 1000)
    };
  } catch (error) {
    console.error('Erro ao gerar insight com IA:', error);
    return gerarInsightFuturoBasico(cedente, periodo, valorProjetado, sacadoPrincipal, limiteUtilizado, faturamento, padroesSacado);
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

function gerarInsightFuturoBasico(cedente, periodo, valorProjetado, sacadoPrincipal, limiteUtilizado, faturamento, padroesSacado) {
  const diasParaInicio = periodo.diasParaInicio;
  const ocorrencias = periodo.projecao.ocorrencias;
  
  let timingTexto = '';
  if (diasParaInicio <= 15) {
    timingTexto = 'nos próximos 7 dias';
  } else if (diasParaInicio <= 30) {
    timingTexto = 'na próxima semana';
  } else if (diasParaInicio <= 45) {
    timingTexto = 'nos próximos 15-20 dias';
  } else {
    timingTexto = 'com 30 dias de antecedência';
  }
  
  let texto = `Oportunidade comercial: contatar ${cedente.nome} ${timingTexto} para propor antecipação de recebíveis em ${periodo.mes_label}`;
  if (sacadoPrincipal) {
    texto += `. Focar na operação com ${sacadoPrincipal.nome}`;
  }
  texto += `. `;
  
  texto += `Histórico confirma padrão de ${ocorrencias} emissões de notas neste período, com volume médio de ${formatarValor(valorProjetado)}. Momento ideal para estruturar programa de antecipação recorrente.`;
  
  let justificativa = `Janela comercial identificada: `;
  
  if (faturamento > 0 && valorProjetado > faturamento * 0.3) {
    justificativa += `Volume projetado representa ${((valorProjetado / faturamento) * 100).toFixed(0)}% do faturamento mensal. `;
  }
  
  if (padroesSacado && padroesSacado.percentualPago >= 85) {
    justificativa += `Sacado ${sacadoPrincipal?.nome || ''} com bom histórico de pagamento (${padroesSacado.percentualPago.toFixed(0)}% adimplência), favorável para operação. `;
  }
  
  if (cedente.segmento_cedente) {
    const segmentoMsg = {
      'Fabricante': 'Fabricante com ciclo previsível - propor programa estruturado de antecipação.',
      'Distribuidor': 'Distribuidor com demanda recorrente - ideal para cessão mensal de recebíveis.',
      'Serviço': 'Prestador de serviços - validar calendário de emissão de NF e propor antecipação.'
    };
    justificativa += segmentoMsg[cedente.segmento_cedente] || '';
  }
  
  return { texto, timing: '', justificativa };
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