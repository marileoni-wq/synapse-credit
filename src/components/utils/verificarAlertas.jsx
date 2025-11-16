import { base44 } from "@/api/base44Client";

/**
 * Sistema centralizado de verificação e geração automática de alertas
 * Conecta toda a plataforma à Central de Alertas
 */

export const verificarEGerarAlertasCedente = async (cedente, titulos, sacados, interacoes) => {
  try {
    const alertasExistentes = await base44.entities.Alerta.filter({ 
      cedente_id: cedente.id, 
      status: 'Novo' 
    });
    
    const temAlertaAtivo = alertasExistentes.length > 0;
    if (temAlertaAtivo) return; // Já tem alerta ativo

    const titulosCedente = titulos.filter(t => t.cedente_id === cedente.id);
    const sacadosCedente = sacados.filter(s => s.cedente_id === cedente.id);
    
    // Calcular valor em aberto real
    const valorEmAberto = titulosCedente
      .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    const percLimite = cedente.limite_credito > 0
      ? (valorEmAberto / cedente.limite_credito) * 100
      : 0;

    // Calcular sacados críticos
    const sacadosCriticos = sacadosCedente.filter(sacado => {
      const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
      const interacoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
      return interacoesCriticas > 2 || sacado.flag_critico || sacado.flag_sacado_critico;
    }).length;

    const percCriticos = sacadosCedente.length > 0 
      ? (sacadosCriticos / sacadosCedente.length) * 100 
      : 0;

    // BLOQUEIO DE LIMITE (≥100% ou bloqueado manualmente)
    if (percLimite >= 100 || cedente.limite_bloqueado) {
      await base44.entities.Alerta.create({
        tipo: 'Crítico Crédito',
        prioridade: 'Alta',
        cedente_id: cedente.id,
        cedente_nome: cedente.nome,
        descricao: `🔒 BLOQUEIO DE LIMITE POR RISCO - Cedente ${cedente.nome} atingiu ${percLimite.toFixed(0)}% de utilização${cedente.limite_bloqueado ? ' e foi bloqueado manualmente' : ''}. Limite: R$ ${((cedente.limite_credito || 0) / 1000).toFixed(0)}k. Valor em aberto: R$ ${(valorEmAberto / 1000).toFixed(0)}k.`,
        acao_sugerida: 'URGENTE: Reunião emergencial com comitê de crédito. Novas operações suspensas até revisão de garantias e exposição.',
        tipo_contato_sugerido: 'Reunião Executiva',
        status: 'Novo',
      });
      return true;
    }

    // LIMITE PRÓXIMO (85-99%)
    if (percLimite >= 85 && percLimite < 100) {
      await base44.entities.Alerta.create({
        tipo: 'Atenção Operacional',
        prioridade: percLimite >= 95 ? 'Alta' : 'Média',
        cedente_id: cedente.id,
        cedente_nome: cedente.nome,
        descricao: `⚠️ LIMITE PRÓXIMO DO ESGOTAMENTO - Cedente ${cedente.nome} está com ${percLimite.toFixed(0)}% do limite utilizado. Limite: R$ ${((cedente.limite_credito || 0) / 1000).toFixed(0)}k, em aberto: R$ ${(valorEmAberto / 1000).toFixed(0)}k.`,
        acao_sugerida: percLimite >= 95 
          ? 'Contato urgente para avaliar necessidade de aumento de limite ou redução de exposição.'
          : 'Follow-up proativo para avaliar tendência de crescimento e necessidade de expansão.',
        tipo_contato_sugerido: percLimite >= 95 ? 'Reunião Operacional' : 'Follow-up',
        status: 'Novo',
      });
      return true;
    }

    // SACADOS CRÍTICOS (>30%)
    if (percCriticos > 30) {
      await base44.entities.Alerta.create({
        tipo: 'Crítico Crédito',
        prioridade: 'Alta',
        cedente_id: cedente.id,
        cedente_nome: cedente.nome,
        descricao: `⚠️ CARTEIRA CRÍTICA - Cedente ${cedente.nome} possui ${percCriticos.toFixed(0)}% de sacados críticos (${sacadosCriticos} de ${sacadosCedente.length}). Requer revisão imediata de exposição.`,
        acao_sugerida: 'Revisão urgente de limites e garantias. Reunião com comitê de crédito para avaliar manutenção de exposição.',
        tipo_contato_sugerido: 'Reunião Executiva',
        status: 'Novo',
      });
      return true;
    }

    // RISCO DE CHURN
    if (
      (cedente.health_cedente === 'Crítico' || cedente.health_cedente === 'Atenção') &&
      (cedente.media_indice_atrito || 0) > 50 &&
      valorEmAberto > 50000
    ) {
      await base44.entities.Alerta.create({
        tipo: 'Risco de Churn',
        prioridade: cedente.health_cedente === 'Crítico' ? 'Alta' : 'Média',
        cedente_id: cedente.id,
        cedente_nome: cedente.nome,
        descricao: `⚠️ RISCO DE CHURN - Cedente ${cedente.nome} apresenta health ${cedente.health_cedente}, atrito ${(cedente.media_indice_atrito || 0).toFixed(0)} e ${cedente.conflitos_totais || 0} conflitos. Valor em risco: R$ ${(valorEmAberto / 1000).toFixed(0)}k.`,
        acao_sugerida: 'Contato urgente para diagnóstico e plano de recuperação do relacionamento.',
        tipo_contato_sugerido: valorEmAberto > 200000 ? 'Reunião Executiva' : 'Renegociação',
        status: 'Novo',
      });
      return true;
    }

    return false;
  } catch (error) {
    console.error('Erro ao verificar alertas:', error);
    return false;
  }
};

export const verificarAlertaTitulo = async (titulo, cedente) => {
  if (!cedente || !titulo) return false;
  
  try {
    // Buscar dados necessários
    const [titulos, sacados, interacoes] = await Promise.all([
      base44.entities.Titulo.list(),
      base44.entities.Sacado.list(),
      base44.entities.Interacao.list()
    ]);

    return await verificarEGerarAlertasCedente(cedente, titulos, sacados, interacoes);
  } catch (error) {
    console.error('Erro ao verificar alerta de título:', error);
    return false;
  }
};

export const verificarAlertaSacado = async (sacado, cedente) => {
  if (!cedente || !sacado) return false;
  
  try {
    const [titulos, sacados, interacoes] = await Promise.all([
      base44.entities.Titulo.list(),
      base44.entities.Sacado.list(),
      base44.entities.Interacao.list()
    ]);

    return await verificarEGerarAlertasCedente(cedente, titulos, sacados, interacoes);
  } catch (error) {
    console.error('Erro ao verificar alerta de sacado:', error);
    return false;
  }
};

export const verificarAlertaInteracao = async (interacao, cedente) => {
  if (!cedente || !interacao) return false;
  
  // Interações críticas podem gerar alertas
  if (interacao.e_critica) {
    try {
      const [titulos, sacados, interacoes] = await Promise.all([
        base44.entities.Titulo.list(),
        base44.entities.Sacado.list(),
        base44.entities.Interacao.list()
      ]);

      return await verificarEGerarAlertasCedente(cedente, titulos, sacados, interacoes);
    } catch (error) {
      console.error('Erro ao verificar alerta de interação:', error);
      return false;
    }
  }
  
  return false;
};