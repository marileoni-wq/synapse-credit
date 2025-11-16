import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Zap, Loader2 } from 'lucide-react';
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

export default function GerarAlertas({ cedentes, sacados, interacoes, onGenerated }) {
  const [gerando, setGerando] = useState(false);

  const { data: alertasExistentes = [] } = useQuery({
    queryKey: ['alertas-check'],
    queryFn: () => base44.entities.Alerta.filter({ status: 'Novo' }),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const gerarAlertas = async () => {
    setGerando(true);
    const novosAlertas = [];

    for (const cedente of cedentes) {
      const temAlertaAtivo = alertasExistentes.some(
        a => a.cedente_id === cedente.id && ['Novo', 'Em Andamento'].includes(a.status)
      );

      const sacadosCedente = sacados.filter(s => s.cedente_id === cedente.id);
      const titulosCedente = titulos.filter(t => t.cedente_id === cedente.id);
      
      const valorEmAbertoReal = titulosCedente
        .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
        .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
      
      const percLimite = cedente.limite_credito > 0
        ? (valorEmAbertoReal / cedente.limite_credito) * 100
        : 0;

      const sacadosCriticosReais = sacadosCedente.filter(sacado => {
        const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
        const interacoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
        return interacoesCriticas > 2 || sacado.flag_critico || sacado.flag_sacado_critico;
      }).length;

      const percCriticosReal = sacadosCedente.length > 0 
        ? (sacadosCriticosReais / sacadosCedente.length) * 100 
        : 0;

      const interacoesCedente = interacoes.filter(i => i.cedente_id === cedente.id);
      const interacoesPositivas = interacoesCedente.filter(i => i.e_positiva).length;
      const titulosPagos = titulosCedente.filter(t => t.status === 'Pago').length;
      const titulosPagosEmDia = titulosCedente.filter(t => t.flag_pago_em_dia).length;

      // BLOQUEIO DE LIMITE POR RISCO
      if (!temAlertaAtivo && (percLimite >= 100 || cedente.limite_bloqueado)) {
        novosAlertas.push({
          tipo: 'Crítico Crédito',
          prioridade: 'Alta',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `🔒 BLOQUEIO DE LIMITE POR RISCO - Cedente ${cedente.nome} atingiu ${percLimite.toFixed(0)}% de utilização do limite de crédito${cedente.limite_bloqueado ? ' e foi bloqueado manualmente' : ''}. Limite atual: R$ ${((cedente.limite_credito || 0) / 1000).toFixed(0)}k. Valor em aberto: R$ ${(valorEmAbertoReal / 1000).toFixed(0)}k. Novas operações estão suspensas até revisão de crédito.`,
          acao_sugerida: 'URGENTE: Reunião emergencial com comitê de crédito para avaliar: 1) Revisão de garantias e exposição atual, 2) Análise de sacados críticos e inadimplência, 3) Decisão sobre continuidade de operações. Considerar: redução de limite, exigência de garantias adicionais ou encerramento gradual.',
          tipo_contato_sugerido: 'Reunião Executiva',
          status: 'Novo',
        });
      }

      // ATENÇÃO OPERACIONAL - Limite entre 85% e 99%
      if (!temAlertaAtivo && percLimite >= 85 && percLimite < 100 && !cedente.limite_bloqueado) {
        novosAlertas.push({
          tipo: 'Atenção Operacional',
          prioridade: percLimite >= 95 ? 'Alta' : 'Média',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `⚠️ LIMITE PRÓXIMO DO ESGOTAMENTO - Cedente ${cedente.nome} está com ${percLimite.toFixed(0)}% do limite utilizado. Limite: R$ ${((cedente.limite_credito || 0) / 1000).toFixed(0)}k, em aberto: R$ ${(valorEmAbertoReal / 1000).toFixed(0)}k. ${percLimite >= 95 ? 'Risco de bloqueio automático iminente.' : 'Monitoramento preventivo necessário.'}`,
          acao_sugerida: percLimite >= 95 
            ? 'Contato urgente com cedente para: 1) Informar sobre proximidade do limite, 2) Avaliar necessidade de aumento de limite ou redução de exposição, 3) Revisar pipeline de novos títulos. Análise prévia de crédito recomendada antes de novas operações.'
            : 'Follow-up proativo para avaliar: 1) Tendência de crescimento nas próximas semanas, 2) Necessidade de expansão de limite, 3) Saúde da carteira de sacados. Monitorar evolução semanal do percentual de utilização.',
          tipo_contato_sugerido: percLimite >= 95 ? 'Reunião Operacional' : 'Follow-up',
          status: 'Novo',
        });
      }

      // CRÍTICO CRÉDITO - Sacados críticos > 30%
      if (!temAlertaAtivo && percCriticosReal > 30 && percLimite < 85) {
        novosAlertas.push({
          tipo: 'Crítico Crédito',
          prioridade: 'Alta',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `ATENÇÃO: Cedente ${cedente.nome} possui ${percCriticosReal.toFixed(0)}% de sacados em situação crítica (${sacadosCriticosReais} de ${sacadosCedente.length}). ${sacadosCriticosReais} sacados têm mais de 2 interações críticas ou estão flagados como críticos. Requer revisão imediata de exposição e garantias.`,
          acao_sugerida: 'Revisão urgente de limites e garantias. Reunião com comitê de crédito para avaliar manutenção de exposição. Considerar redução gradual de novos desembolsos até normalização da carteira.',
          tipo_contato_sugerido: 'Reunião Executiva',
          status: 'Novo',
        });
      }

      // RISCO DE CHURN - Cedentes críticos com alto atrito
      if (
        !temAlertaAtivo &&
        (cedente.health_cedente === 'Crítico' || cedente.health_cedente === 'Atenção') &&
        (cedente.media_indice_atrito || 0) > 50 &&
        valorEmAbertoReal > 50000 &&
        percCriticosReal < 30 &&
        percLimite < 85
      ) {
        novosAlertas.push({
          tipo: 'Risco de Churn',
          prioridade: cedente.health_cedente === 'Crítico' ? 'Alta' : 'Média',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `Cedente ${cedente.nome} apresenta sinais de risco elevado: health ${cedente.health_cedente}, índice de atrito de ${(cedente.media_indice_atrito || 0).toFixed(0)}, ${percCriticosReal.toFixed(0)}% de sacados críticos e ${cedente.conflitos_totais || 0} conflitos registrados. Valor em aberto: R$ ${(valorEmAbertoReal / 1000).toFixed(0)}k. Relacionamento em risco.`,
          acao_sugerida: getAcaoRisco(cedente),
          tipo_contato_sugerido: getTipoContatoRisco(cedente, valorEmAbertoReal),
          status: 'Novo',
        });
      }

      // 🆕 OPORTUNIDADE: EXPANSÃO DE LIMITE PREMIUM
      if (
        !temAlertaAtivo &&
        cedente.health_cedente === 'Saudável' &&
        (cedente.media_indice_atrito || 0) < 20 &&
        valorEmAbertoReal > 150000 &&
        percCriticosReal < 5 &&
        percLimite >= 70 && percLimite < 85 &&
        cedente.status_atividade === 'Ativo' &&
        titulosPagosEmDia > titulosPagos * 0.9
      ) {
        novosAlertas.push({
          tipo: 'Oportunidade de Expansão',
          prioridade: 'Alta',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `💎 CLIENTE PREMIUM - EXPANSÃO PRIORITÁRIA - Cedente ${cedente.nome} possui perfil excepcional: health saudável, atrito baixíssimo (${(cedente.media_indice_atrito || 0).toFixed(0)}), apenas ${percCriticosReal.toFixed(0)}% sacados críticos, ${((titulosPagosEmDia / titulosPagos) * 100).toFixed(0)}% de títulos pagos em dia, utilizando ${percLimite.toFixed(0)}% do limite. Volume atual: R$ ${(valorEmAbertoReal / 1000).toFixed(0)}k. Cliente modelo com potencial alto para expansão de crédito.`,
          acao_sugerida: `Proposta de expansão de limite prioritária: 1) Oferecer aumento de 30-50% no limite atual com condições preferenciais, 2) Apresentar benefícios por volume (taxas escalonadas), 3) Propor estrutura de relacionamento premium com atendimento diferenciado, 4) Considerar cross-sell de produtos complementares (gestão de recebíveis, antecipação express). Arquétipo ${cedente.arquetipo_sugerido} sugere abordagem ${cedente.arquetipo_sugerido === 'Expansão Estruturada' ? 'estruturada com roadmap trimestral e metas definidas' : 'gradual e consultiva com foco em estabilidade'}.`,
          tipo_contato_sugerido: 'Reunião Executiva',
          status: 'Novo',
        });
      }

      // 🆕 OPORTUNIDADE: CRESCIMENTO ACELERADO
      if (
        !temAlertaAtivo &&
        cedente.health_cedente === 'Saudável' &&
        (cedente.media_indice_atrito || 0) < 30 &&
        valorEmAbertoReal > 50000 && valorEmAbertoReal < 150000 &&
        percCriticosReal < 10 &&
        percLimite >= 60 && percLimite < 80 &&
        cedente.status_atividade === 'Ativo' &&
        interacoesPositivas > 2
      ) {
        const crescimentoMes = calcularTaxaCrescimento(titulosCedente);
        novosAlertas.push({
          tipo: 'Oportunidade de Expansão',
          prioridade: 'Média',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `🚀 CRESCIMENTO ACELERADO DETECTADO - Cedente ${cedente.nome} demonstra potencial de expansão: health saudável, ${interacoesPositivas} interações positivas recentes, atrito controlado (${(cedente.media_indice_atrito || 0).toFixed(0)}), utilizando ${percLimite.toFixed(0)}% do limite. Volume atual: R$ ${(valorEmAbertoReal / 1000).toFixed(0)}k${crescimentoMes > 0 ? `, crescimento de ${crescimentoMes.toFixed(0)}% no volume mensal` : ''}. Momento ideal para propor expansão estruturada.`,
          acao_sugerida: `Abordagem comercial proativa: 1) Agendar reunião para avaliar plano de crescimento do cedente, 2) Propor aumento de limite de 20-30% alinhado à trajetória de crescimento, 3) Apresentar benefícios por escala e fidelidade, 4) Avaliar necessidade de produtos adicionais (análise de crédito de sacados, cobrança assistida). Reforçar histórico positivo e disponibilidade da instituição para crescer junto.`,
          tipo_contato_sugerido: 'Reunião Operacional',
          status: 'Novo',
        });
      }

      // 🆕 OPORTUNIDADE: CONSOLIDAÇÃO DE CARTEIRA
      if (
        !temAlertaAtivo &&
        cedente.health_cedente === 'Saudável' &&
        sacadosCedente.length >= 5 &&
        (cedente.media_indice_atrito || 0) < 35 &&
        valorEmAbertoReal > 80000 &&
        percCriticosReal < 15 &&
        percLimite < 60
      ) {
        const sacadosSaudaveis = sacadosCedente.filter(s => s.flag_saudavel || s.flag_sacado_saudavel).length;
        novosAlertas.push({
          tipo: 'Oportunidade de Expansão',
          prioridade: 'Média',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `🎯 CONSOLIDAÇÃO DE CARTEIRA - Cedente ${cedente.nome} possui carteira diversificada (${sacadosCedente.length} sacados, ${sacadosSaudaveis} saudáveis), health forte e baixa utilização de limite (${percLimite.toFixed(0)}%). Volume: R$ ${(valorEmAbertoReal / 1000).toFixed(0)}k. Perfil ideal para consolidar toda carteira de recebíveis e aumentar share of wallet.`,
          acao_sugerida: `Estratégia de consolidação: 1) Mapear outros fornecedores/factorings utilizados pelo cedente, 2) Propor centralização de toda carteira com condições competitivas, 3) Oferecer ferramentas de gestão integrada (dashboard, relatórios, conciliação), 4) Apresentar benefícios de concentrar relacionamento (agilidade, taxas melhores, limite unificado maior). Posicionar como parceiro estratégico de gestão financeira, não apenas provedor de crédito.`,
          tipo_contato_sugerido: 'Reunião Executiva',
          status: 'Novo',
        });
      }

      // 🆕 OPORTUNIDADE: CROSS-SELL - SACADOS PREMIUM
      if (
        !temAlertaAtivo &&
        cedente.health_cedente === 'Saudável' &&
        sacadosCedente.length >= 3 &&
        valorEmAbertoReal > 100000
      ) {
        const sacadosGrandes = sacadosCedente.filter(s => (s.valor_em_aberto || 0) > 30000);
        const sacadosPontualidade = sacadosCedente.filter(s => 
          (s.percentual_problematicos || 0) < 10 && (s.indice_atrito || 0) < 20
        );
        
        if (sacadosGrandes.length >= 2 && sacadosPontualidade.length >= 2) {
          novosAlertas.push({
            tipo: 'Oportunidade de Expansão',
            prioridade: 'Baixa',
            cedente_id: cedente.id,
            cedente_nome: cedente.nome,
            descricao: `💼 CROSS-SELL: SACADOS PREMIUM - Cedente ${cedente.nome} possui ${sacadosGrandes.length} sacados de alto volume (>R$ 30k) e ${sacadosPontualidade.length} sacados com excelente pontualidade. Oportunidade de oferecer produtos adicionais personalizados para sacados premium da carteira.`,
            acao_sugerida: `Abordagem de valor agregado: 1) Identificar sacados com maior volume e melhor comportamento, 2) Propor análise de crédito completa dos sacados premium (Serasa, scoring), 3) Oferecer monitoramento proativo de sacados críticos, 4) Sugerir serviços de cobrança assistida ou antecipação seletiva por sacado. Demonstrar expertise em gestão de risco e relacionamento com devedores, posicionando como parceiro além do crédito.`,
            tipo_contato_sugerido: 'Follow-up',
            status: 'Novo',
          });
        }
      }

      // 🆕 OPORTUNIDADE: REENGAJAMENTO POSITIVO
      if (
        !temAlertaAtivo &&
        cedente.health_cedente === 'Saudável' &&
        (cedente.media_indice_atrito || 0) < 25 &&
        valorEmAbertoReal > 50000 &&
        interacoesCedente.length < 3 &&
        titulosCedente.length > 10
      ) {
        novosAlertas.push({
          tipo: 'Oportunidade de Expansão',
          prioridade: 'Baixa',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `🔄 REENGAJAMENTO COMERCIAL - Cedente ${cedente.nome} possui health saudável, baixo atrito e volume relevante (R$ ${(valorEmAbertoReal / 1000).toFixed(0)}k), porém baixo engajamento (apenas ${interacoesCedente.length} interações). Cliente operacional com potencial inexplorado para aprofundar relacionamento e aumentar share.`,
          acao_sugerida: `Iniciativa de aproximação: 1) Agendar reunião comercial de relacionamento (não operacional), 2) Apresentar análise personalizada de performance da carteira, 3) Entender dores e necessidades não atendidas, 4) Propor roadmap de crescimento conjunto com metas e benefícios. Transformar relacionamento transacional em parceria estratégica.`,
          tipo_contato_sugerido: 'Reunião Operacional',
          status: 'Novo',
        });
      }

      // ATENÇÃO OPERACIONAL - Alto % problemáticos
      if (
        !temAlertaAtivo &&
        cedente.health_cedente === 'Atenção' &&
        (cedente.media_percentual_problematicos || 0) > 20 &&
        (cedente.media_indice_atrito || 0) < 60 &&
        percCriticosReal < 25 &&
        percLimite < 85
      ) {
        novosAlertas.push({
          tipo: 'Atenção Operacional',
          prioridade: 'Média',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `Cedente ${cedente.nome} requer atenção operacional: ${(cedente.media_percentual_problematicos || 0).toFixed(0)}% de títulos problemáticos, mas relacionamento ainda gerenciável (atrito ${(cedente.media_indice_atrito || 0).toFixed(0)}). Arquétipo: ${cedente.arquetipo_sugerido}. Intervenção proativa pode prevenir deterioração.`,
          acao_sugerida: getAcaoAtencao(cedente),
          tipo_contato_sugerido: 'Reunião Operacional',
          status: 'Novo',
        });
      }

      // REATIVAÇÃO - Cedentes inativos com bom histórico
      if (
        !temAlertaAtivo &&
        cedente.status_atividade === 'Inativo' &&
        (cedente.media_indice_atrito || 0) < 40 &&
        cedente.health_cedente !== 'Crítico'
      ) {
        novosAlertas.push({
          tipo: 'Reativação',
          prioridade: 'Baixa',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `Cedente ${cedente.nome} está inativo mas possui histórico favorável: atrito ${(cedente.media_indice_atrito || 0).toFixed(0)}, health anterior ${cedente.health_cedente}. Arquétipo: ${cedente.arquetipo_sugerido}. Potencial para reativação com abordagem adequada.`,
          acao_sugerida: getAcaoReativacao(cedente),
          tipo_contato_sugerido: 'Follow-up',
          status: 'Novo',
        });
      }
    }

    try {
      if (novosAlertas.length > 0) {
        await base44.entities.Alerta.bulkCreate(novosAlertas);
        const oportunidades = novosAlertas.filter(a => a.tipo === 'Oportunidade de Expansão').length;
        toast.success(`✅ ${novosAlertas.length} novo(s) alerta(s) gerado(s)!`, {
          description: oportunidades > 0 ? `${oportunidades} oportunidade(s) de negócio identificada(s)` : 'Central de Alertas atualizada'
        });
        onGenerated();
      } else {
        toast.info('✓ Sistema atualizado', {
          description: 'Nenhum novo alerta encontrado. Todas as regras foram checadas e não há atualizações no momento.'
        });
      }
    } catch (error) {
      console.error('Erro ao gerar alertas:', error);
      toast.error('Erro ao gerar alertas');
    }

    setGerando(false);
  };

  const calcularTaxaCrescimento = (titulos) => {
    const hoje = new Date();
    const mesAtual = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const mesAnterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
    
    const volumeMesAtual = titulos
      .filter(t => new Date(t.data_emissao) >= mesAtual)
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    const volumeMesAnterior = titulos
      .filter(t => {
        const emissao = new Date(t.data_emissao);
        return emissao >= mesAnterior && emissao < mesAtual;
      })
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    if (volumeMesAnterior === 0) return 0;
    return ((volumeMesAtual - volumeMesAnterior) / volumeMesAnterior) * 100;
  };

  const getAcaoRisco = (cedente) => {
    const arquetipo = cedente.arquetipo_sugerido;
    if (arquetipo === 'Expansão Estruturada') {
      return 'Reunião executiva urgente para entender desvio do padrão histórico. Apresentar dados objetivos sobre pontos de atrito e co-criar plano de ajuste estruturado com metas claras e cronograma definido.';
    }
    if (arquetipo === 'Conservador Consistente') {
      return 'Contato imediato para demonstrar comprometimento com estabilidade. Evitar mudanças bruscas. Propor ajustes graduais que restaurem sensação de previsibilidade e segurança no relacionamento.';
    }
    if (arquetipo === 'Sensível a Condições') {
      return 'Revisão de condições comerciais. Benchmarking transparente de mercado. Propor estrutura flexível que acomode necessidades sem comprometer margens da instituição.';
    }
    if (arquetipo === 'Crítico em Ajuste') {
      return 'Intervenção estruturada com escuta ativa das frustrações. Definir limites claros e plano de recuperação com checkpoints semanais. Considerar redução temporária de exposição até estabilização.';
    }
    return 'Contato proativo para diagnóstico detalhado dos pontos de atrito. Propor reunião de alinhamento para implementar ajustes necessários urgentemente.';
  };

  const getTipoContatoRisco = (cedente, valorEmAberto) => {
    if (valorEmAberto > 200000) return 'Reunião Executiva';
    if (cedente.health_cedente === 'Crítico') return 'Renegociação';
    return 'Reunião Operacional';
  };

  const getAcaoAtencao = (cedente) => {
    return `Reunião operacional para revisar processos e identificar causas raízes dos ${(cedente.media_percentual_problematicos || 0).toFixed(0)}% de títulos problemáticos. Propor melhorias operacionais específicas e treinamento se necessário. Arquétipo ${cedente.arquetipo_sugerido} sugere abordagem ${cedente.arquetipo_sugerido === 'Conservador Consistente' ? 'gradual e educativa com acompanhamento próximo' : 'estruturada e baseada em dados com KPIs claros'}.`;
  };

  const getAcaoReativacao = (cedente) => {
    const arquetipo = cedente.arquetipo_sugerido;
    if (arquetipo === 'Transacional de Baixo Engajamento') {
      return 'Contato objetivo via email com proposta comercial direta e competitiva. Sem reuniões longas. Apresentar benefícios claros, processo simplificado de reativação e incentivo comercial se aplicável.';
    }
    return 'Contato de follow-up para entender motivos da inatividade e avaliar interesse genuíno em retomada. Abordagem consultiva respeitando histórico positivo anterior e sem pressão comercial.';
  };

  return (
    <Button
      onClick={gerarAlertas}
      disabled={gerando || cedentes.length === 0}
      className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 shadow-lg shadow-purple-500/30"
    >
      {gerando ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Analisando...
        </>
      ) : (
        <>
          <Zap className="w-4 h-4 mr-2" />
          Atualizar Alertas
        </>
      )}
    </Button>
  );
}