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
      
      // Calcular valor em aberto real dos títulos
      const valorEmAbertoReal = titulosCedente
        .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
        .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
      
      const percLimite = cedente.limite_credito > 0
        ? (valorEmAbertoReal / cedente.limite_credito) * 100
        : 0;

      // Calcular sacados críticos com regra de >2 interações críticas
      const sacadosCriticosReais = sacadosCedente.filter(sacado => {
        const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
        const interacoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
        return interacoesCriticas > 2 || sacado.flag_critico || sacado.flag_sacado_critico;
      }).length;

      const percCriticosReal = sacadosCedente.length > 0 
        ? (sacadosCriticosReais / sacadosCedente.length) * 100 
        : 0;

      // BLOQUEIO DE LIMITE POR RISCO - Limite ≥100% ou bloqueado manualmente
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

      // OPORTUNIDADE DE EXPANSÃO - Cedentes saudáveis
      if (
        !temAlertaAtivo &&
        cedente.health_cedente === 'Saudável' &&
        (cedente.media_indice_atrito || 0) < 30 &&
        valorEmAbertoReal > 30000 &&
        percCriticosReal < 10 &&
        cedente.status_atividade === 'Ativo' &&
        percLimite < 70
      ) {
        novosAlertas.push({
          tipo: 'Oportunidade de Expansão',
          prioridade: valorEmAbertoReal > 100000 ? 'Alta' : 'Média',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `Cedente ${cedente.nome} possui perfil excelente para expansão: health saudável, atrito baixo (${(cedente.media_indice_atrito || 0).toFixed(0)}), apenas ${percCriticosReal.toFixed(0)}% de sacados críticos, limite utilizado em ${percLimite.toFixed(0)}% (margem confortável). Arquétipo: ${cedente.arquetipo_sugerido}. Valor atual: R$ ${(valorEmAbertoReal / 1000).toFixed(0)}k. Momento ideal para propor crescimento.`,
          acao_sugerida: getAcaoExpansao(cedente),
          tipo_contato_sugerido: getTipoContatoExpansao(valorEmAbertoReal),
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
        toast.success(`✅ ${novosAlertas.length} novo(s) alerta(s) gerado(s)!`, {
          description: 'Central de Alertas atualizada com sucesso'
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

  const getAcaoExpansao = (cedente) => {
    const arquetipo = cedente.arquetipo_sugerido;
    if (arquetipo === 'Expansão Estruturada') {
      return 'Propor projeto de expansão estruturado em fases: análise conjunta de capacidade, definição de metas trimestrais, condições preferenciais para volume incremental. Reforçar histórico de entregas bem-sucedidas e apresentar roadmap de crescimento.';
    }
    if (arquetipo === 'Conservador Consistente') {
      return 'Abordagem gradual: propor aumento modesto de limite (10-15%) com condições estáveis e previsíveis. Enfatizar segurança e continuidade do padrão atual bem-sucedido. Sem surpresas.';
    }
    if (arquetipo === 'Sensível a Condições') {
      return 'Apresentar proposta de valor para expansão com benefícios escalonados por volume. Mostrar cases similares e vantagens competitivas claras. Estrutura flexível de condições com benchmarking de mercado.';
    }
    return 'Reunião comercial para apresentar oportunidades de crescimento alinhadas ao perfil e capacidade atual do cedente. Apresentar análise de potencial de mercado.';
  };

  const getTipoContatoExpansao = (valorEmAberto) => {
    if (valorEmAberto > 150000) return 'Reunião Executiva';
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