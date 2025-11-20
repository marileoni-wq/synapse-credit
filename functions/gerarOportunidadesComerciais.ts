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
    
    // Para cada cedente, analisar portfolio
    for (const cedente of cedentes) {
      if (!cedente.id || cedente.status_atividade !== 'Ativo') continue;
      
      const titulosCedente = titulos.filter(t => t.cedente_id === cedente.id);
      if (titulosCedente.length === 0) continue;
      
      // Analisar vencimentos por período (próximos 90 dias)
      const hoje = new Date();
      const vencimentosPorMes = {};
      
      titulosCedente
        .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
        .forEach(titulo => {
          if (!titulo.data_vencimento) return;
          
          const dataVenc = new Date(titulo.data_vencimento);
          const diffDias = Math.ceil((dataVenc - hoje) / (1000 * 60 * 60 * 24));
          
          if (diffDias > 0 && diffDias <= 90) {
            const mesAno = `${dataVenc.getFullYear()}-${String(dataVenc.getMonth() + 1).padStart(2, '0')}`;
            
            if (!vencimentosPorMes[mesAno]) {
              vencimentosPorMes[mesAno] = {
                valor: 0,
                titulos: [],
                sacados: new Set(),
                mes_inicio: `${mesAno}-01`,
                mes_label: new Date(dataVenc.getFullYear(), dataVenc.getMonth(), 1)
                  .toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
              };
            }
            
            vencimentosPorMes[mesAno].valor += titulo.valor_nominal || 0;
            vencimentosPorMes[mesAno].titulos.push(titulo);
            if (titulo.sacado_id) vencimentosPorMes[mesAno].sacados.add(titulo.sacado_id);
          }
        });
      
      // Gerar oportunidades para concentrações significativas
      for (const [mesAno, dados] of Object.entries(vencimentosPorMes)) {
        const valorConcentracao = dados.valor;
        const limiteUtilizado = cedente.percentual_limite_utilizado || 0;
        const faturamento = cedente.faturamento_mensal || 0;
        
        // Verificar se é uma oportunidade significativa
        let prioridade = 'Baixa';
        let score = 50;
        
        if (valorConcentracao >= 50000) {
          prioridade = 'Média';
          score = 65;
        }
        
        if (valorConcentracao >= 100000 || limiteUtilizado > 70) {
          prioridade = 'Alta';
          score = 80;
        }
        
        // Determinar tipo de operação
        let tipoOperacao = 'Desconto';
        if (dados.titulos.length >= 5) tipoOperacao = 'Cessão';
        if (limiteUtilizado > 80) tipoOperacao = 'Programa Recorrente';
        
        // Sacado principal (maior concentração)
        const sacadosValores = {};
        dados.titulos.forEach(t => {
          if (t.sacado_id) {
            sacadosValores[t.sacado_id] = (sacadosValores[t.sacado_id] || 0) + (t.valor_nominal || 0);
          }
        });
        
        const sacadoPrincipalId = Object.entries(sacadosValores)
          .sort((a, b) => b[1] - a[1])[0]?.[0];
        const sacadoPrincipal = sacados.find(s => s.id === sacadoPrincipalId);
        
        // Analisar padrões do sacado
        const padroesSacado = sacadoPrincipal ? analisarPadroesSacado(sacadoPrincipal, titulos, interacoes) : null;
        
        // Gerar insight contextual enriquecido com IA
        const insight = await gerarInsightComercialIA(
          base44,
          cedente,
          dados,
          valorConcentracao,
          sacadoPrincipal,
          padroesSacado,
          limiteUtilizado,
          faturamento,
          mesAno
        );
        
        // Verificar se já existe oportunidade similar
        const oportunidadesExistentes = await base44.asServiceRole.entities.Oportunidade.filter({
          cedente_id: cedente.id,
          periodo_relevante: dados.mes_label
        });
        
        if (oportunidadesExistentes.length === 0 && valorConcentracao >= 30000) {
          const oportunidade = {
            cedente_id: cedente.id,
            cedente_nome: cedente.nome,
            sacado_id: sacadoPrincipalId || null,
            sacado_nome: sacadoPrincipal?.nome || null,
            titulo_curto: `Concentração de ${formatarValor(valorConcentracao)} em ${dados.mes_label}`,
            periodo_relevante: dados.mes_label,
            mes_inicio: dados.mes_inicio,
            mes_fim: `${mesAno}-${new Date(parseInt(mesAno.split('-')[0]), parseInt(mesAno.split('-')[1]), 0).getDate()}`,
            valor_potencial: valorConcentracao,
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

async function gerarInsightComercialIA(base44, cedente, dados, valorConcentracao, sacadoPrincipal, padroesSacado, limiteUtilizado, faturamento, mesAno) {
  const numTitulos = dados.titulos.length;
  const numSacados = dados.sacados.size;
  const mes = parseInt(mesAno.split('-')[1]);
  
  // Construir contexto para IA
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
    oportunidade: {
      valor: valorConcentracao,
      mes_numero: mes,
      mes_label: dados.mes_label,
      num_titulos: numTitulos,
      num_sacados: numSacados
    }
  };
  
  const prompt = `Você é um analista comercial especializado em operações de crédito e antecipação de recebíveis.

CONTEXTO DA OPORTUNIDADE:
- Cedente: ${contexto.cedente.nome}
- Segmento: ${contexto.cedente.segmento}
- CNAE: ${contexto.cedente.cnae} - ${contexto.cedente.cnae_descricao}
- Faturamento Mensal: ${formatarValor(faturamento)}
- Limite de Crédito Utilizado: ${limiteUtilizado.toFixed(0)}%
${contexto.cedente.analise_risco_cnae ? `- Análise de Risco do CNAE: ${contexto.cedente.analise_risco_cnae}` : ''}

CONCENTRAÇÃO IDENTIFICADA:
- Período: ${dados.mes_label}
- Valor Total: ${formatarValor(valorConcentracao)}
- ${numTitulos} títulos de ${numSacados} sacado(s)
${sacadoPrincipal ? `
SACADO PRINCIPAL: ${sacadoPrincipal.nome}
- CNAE: ${sacadoPrincipal.cnae_principal || 'não informado'}
- Atividade: ${sacadoPrincipal.atividade_principal || 'não informada'}
${padroesSacado ? `- Média de Atraso: ${padroesSacado.mediaAtrasos.toFixed(0)} dias
- Taxa de Pagamento: ${padroesSacado.percentualPago.toFixed(0)}%
- Interações Críticas: ${padroesSacado.interacoesCriticas}
- Meses de Alto Volume: ${padroesSacado.mesesAltoVolume.map(m => new Date(2025, m, 1).toLocaleDateString('pt-BR', {month: 'long'})).join(', ')}` : ''}` : ''}

TAREFA:
Considerando:
1. O contexto econômico atual do Brasil
2. A sazonalidade típica do CNAE do cedente e do sacado
3. Os padrões de pagamento identificados
4. O período da oportunidade (${dados.mes_label})

Gere uma análise comercial objetiva e prática com:
- Um parágrafo de insight (máx 3 linhas) sobre a oportunidade
- Timing ideal de abordagem (ex: "próximos 15 dias", "imediato", "45 dias antes do vencimento")
- Justificativa estratégica (máx 4 linhas) considerando sazonalidade, CNAE e contexto econômico

IMPORTANTE: Seja DIRETO, PRÁTICO e foque em INSIGHTS ACIONÁVEIS para a equipe comercial.`;

  try {
    const response = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: prompt,
      add_context_from_internet: true
    });
    
    const insightIA = typeof response === 'string' ? response : response.data || '';
    
    // Parsear resposta da IA (espera-se texto estruturado)
    const linhas = insightIA.split('\n').filter(l => l.trim());
    
    return {
      texto: linhas.slice(0, 3).join(' ').trim() || `Concentração de ${formatarValor(valorConcentracao)} identificada em ${dados.mes_label}`,
      timing: extrairTiming(insightIA) || 'Abordar com 30-45 dias de antecedência',
      justificativa: linhas.slice(-4).join(' ').trim() || `Oportunidade comercial com ${numTitulos} títulos.`
    };
  } catch (error) {
    console.error('Erro ao gerar insight com IA:', error);
    // Fallback para lógica básica
    return gerarInsightBasico(cedente, dados, valorConcentracao, sacadoPrincipal, limiteUtilizado, faturamento, padroesSacado);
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

function gerarInsightBasico(cedente, dados, valorConcentracao, sacadoPrincipal, limiteUtilizado, faturamento, padroesSacado) {
  const numTitulos = dados.titulos.length;
  const numSacados = dados.sacados.size;
  
  let texto = `O cedente ${cedente.nome} tem ${formatarValor(valorConcentracao)} em vencimentos concentrados em ${dados.mes_label}`;
  
  if (sacadoPrincipal) {
    texto += `, com foco no sacado ${sacadoPrincipal.nome}`;
    if (padroesSacado && padroesSacado.mediaAtrasos > 15) {
      texto += ` (histórico de atrasos de ${padroesSacado.mediaAtrasos.toFixed(0)} dias)`;
    }
  }
  
  texto += `. São ${numTitulos} títulos distribuídos entre ${numSacados} sacado(s).`;
  
  let timing = 'Abordar com 30-45 dias de antecedência';
  let justificativa = '';
  
  if (limiteUtilizado > 80) {
    timing = 'URGENTE - Abordar imediatamente';
    justificativa = `Cedente já utiliza ${limiteUtilizado.toFixed(0)}% do limite. Esta concentração de vencimentos pode gerar pressão de caixa crítica.`;
  } else if (limiteUtilizado > 60) {
    timing = 'Abordar nos próximos 15-20 dias';
    justificativa = `Com ${limiteUtilizado.toFixed(0)}% de utilização do limite, o cedente pode precisar antecipar parte desses recebíveis para manter o fluxo operacional.`;
  } else {
    justificativa = `Momento ideal para propor antecipação estratégica. Cedente tem capacidade financeira saudável e pode usar esta operação para alavancar crescimento.`;
  }
  
  if (faturamento > 0 && valorConcentracao > faturamento * 0.5) {
    justificativa += ` O valor concentrado representa mais de 50% do faturamento mensal médio (${formatarValor(faturamento)}), indicando alta relevância comercial.`;
  }
  
  if (cedente.segmento_cedente === 'Serviço') {
    justificativa += ` Atenção: cedente de serviços tem maior risco de cancelamento de notas.`;
  }
  
  if (padroesSacado && padroesSacado.mesesAltoVolume.includes(parseInt(dados.mes_inicio.split('-')[1]) - 1)) {
    justificativa += ` Período coincide com sazonalidade histórica de alto volume do sacado.`;
  }
  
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