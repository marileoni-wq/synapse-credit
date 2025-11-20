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
        
        // Gerar insight contextual
        const insight = gerarInsightComercial(
          cedente,
          dados,
          valorConcentracao,
          sacadoPrincipal,
          limiteUtilizado,
          faturamento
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

function gerarInsightComercial(cedente, dados, valorConcentracao, sacadoPrincipal, limiteUtilizado, faturamento) {
  const numTitulos = dados.titulos.length;
  const numSacados = dados.sacados.size;
  
  let texto = `O cedente ${cedente.nome} tem R$ ${formatarValor(valorConcentracao)} em vencimentos concentrados em ${dados.mes_label}`;
  
  if (sacadoPrincipal) {
    texto += `, com foco no sacado ${sacadoPrincipal.nome}`;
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