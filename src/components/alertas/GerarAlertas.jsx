import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Zap, Loader2 } from 'lucide-react';
import { useQuery } from "@tanstack/react-query";

export default function GerarAlertas({ cedentes, onGenerated }) {
  const [gerando, setGerando] = useState(false);

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const gerarAlertas = async () => {
    setGerando(true);
    const novosAlertas = [];

    for (const cedente of cedentes) {
      // RISCO DE CHURN - Cedentes críticos com alto atrito
      if (
        (cedente.health_cedente === 'Crítico' || cedente.health_cedente === 'Atenção') &&
        (cedente.media_indice_atrito || 0) > 60 &&
        (cedente.valor_em_aberto || 0) > 50000
      ) {
        novosAlertas.push({
          tipo: 'Risco de Churn',
          prioridade: cedente.health_cedente === 'Crítico' ? 'Alta' : 'Média',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `Cedente ${cedente.nome} apresenta sinais de risco elevado: health ${cedente.health_cedente}, índice de atrito de ${(cedente.media_indice_atrito || 0).toFixed(0)}, ${(cedente.percentual_sacados_criticos || 0).toFixed(0)}% de sacados críticos e ${cedente.conflitos_totais || 0} conflitos registrados. Valor em aberto: R$ ${((cedente.valor_em_aberto || 0) / 1000).toFixed(0)}k.`,
          acao_sugerida: getAcaoRisco(cedente),
          tipo_contato_sugerido: getTipoContatoRisco(cedente),
        });
      }

      // OPORTUNIDADE DE EXPANSÃO - Cedentes saudáveis com baixo atrito
      if (
        cedente.health_cedente === 'Saudável' &&
        (cedente.media_indice_atrito || 0) < 30 &&
        (cedente.valor_em_aberto || 0) > 30000 &&
        (cedente.percentual_sacados_criticos || 0) < 10
      ) {
        novosAlertas.push({
          tipo: 'Oportunidade de Expansão',
          prioridade: (cedente.valor_em_aberto || 0) > 100000 ? 'Alta' : 'Média',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `Cedente ${cedente.nome} possui perfil excelente para expansão: health saudável, atrito baixo (${(cedente.media_indice_atrito || 0).toFixed(0)}), apenas ${(cedente.percentual_sacados_criticos || 0).toFixed(0)}% de sacados críticos. Arquétipo: ${cedente.arquetipo_sugerido}. Valor atual: R$ ${((cedente.valor_em_aberto || 0) / 1000).toFixed(0)}k.`,
          acao_sugerida: getAcaoExpansao(cedente),
          tipo_contato_sugerido: getTipoContatoExpansao(cedente),
        });
      }

      // ATENÇÃO OPERACIONAL - Alto % de problemáticos mas health ainda gerenciável
      if (
        cedente.health_cedente === 'Atenção' &&
        (cedente.media_percentual_problematicos || 0) > 15 &&
        (cedente.media_indice_atrito || 0) < 60
      ) {
        novosAlertas.push({
          tipo: 'Atenção Operacional',
          prioridade: 'Média',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `Cedente ${cedente.nome} requer atenção operacional: ${(cedente.media_percentual_problematicos || 0).toFixed(0)}% de títulos problemáticos, mas relacionamento ainda gerenciável (atrito ${(cedente.media_indice_atrito || 0).toFixed(0)}). Arquétipo: ${cedente.arquetipo_sugerido}.`,
          acao_sugerida: getAcaoAtencao(cedente),
          tipo_contato_sugerido: 'Reunião Operacional',
        });
      }

      // CRÍTICO CRÉDITO - Sacados críticos representam mais de 30%
      if ((cedente.percentual_sacados_criticos || 0) > 30) {
        novosAlertas.push({
          tipo: 'Crítico Crédito',
          prioridade: 'Alta',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `ATENÇÃO: Cedente ${cedente.nome} possui ${(cedente.percentual_sacados_criticos || 0).toFixed(0)}% de sacados em situação crítica (${cedente.sacados_criticos || 0} de ${cedente.quantidade_sacados || 0}). Requer revisão imediata de exposição e garantias.`,
          acao_sugerida: 'Revisão urgente de limites e garantias. Reunião com comitê de crédito para avaliar manutenção de exposição. Considerar redução gradual de novos desembolsos até normalização.',
          tipo_contato_sugerido: 'Reunião Executiva',
        });
      }

      // REATIVAÇÃO - Cedentes inativos com bom histórico
      if (
        cedente.status_atividade === 'Inativo' &&
        (cedente.media_indice_atrito || 0) < 40 &&
        cedente.health_cedente !== 'Crítico'
      ) {
        novosAlertas.push({
          tipo: 'Reativação',
          prioridade: 'Baixa',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: `Cedente ${cedente.nome} está inativo mas possui histórico favorável: atrito ${(cedente.media_indice_atrito || 0).toFixed(0)}, health anterior ${cedente.health_cedente}. Arquétipo: ${cedente.arquetipo_sugerido}. Potencial para reativação.`,
          acao_sugerida: getAcaoReativacao(cedente),
          tipo_contato_sugerido: 'Follow-up',
        });
      }
    }

    // Criar alertas no banco
    try {
      if (novosAlertas.length > 0) {
        await base44.entities.Alerta.bulkCreate(novosAlertas);
        onGenerated();
      }
    } catch (error) {
      console.error('Erro ao gerar alertas:', error);
    }

    setGerando(false);
  };

  // Funções auxiliares para definir ações baseadas em arquétipos
  const getAcaoRisco = (cedente) => {
    const arquetipo = cedente.arquetipo_sugerido;
    if (arquetipo === 'Expansão Estruturada') {
      return 'Reunião executiva urgente para entender desvio do padrão histórico. Apresentar dados objetivos sobre pontos de atrito e co-criar plano de ajuste estruturado com metas claras.';
    }
    if (arquetipo === 'Conservador Consistente') {
      return 'Contato imediato para demonstrar comprometimento com estabilidade. Evitar mudanças bruscas. Propor ajustes graduais que restaurem sensação de previsibilidade e segurança.';
    }
    if (arquetipo === 'Sensível a Condições') {
      return 'Revisão de condições comerciais. Benchmarking transparente de mercado. Propor estrutura flexível que acomode necessidades sem comprometer margens.';
    }
    if (arquetipo === 'Crítico em Ajuste') {
      return 'Intervenção estruturada com escuta ativa das frustrações. Definir limites claros e plano de recuperação com checkpoints semanais. Considerar redução temporária de exposição.';
    }
    return 'Contato proativo para diagnóstico detalhado dos pontos de atrito. Propor reunião de alinhamento para ajustes necessários.';
  };

  const getTipoContatoRisco = (cedente) => {
    if ((cedente.valor_em_aberto || 0) > 200000) return 'Reunião Executiva';
    if (cedente.health_cedente === 'Crítico') return 'Renegociação';
    return 'Reunião Operacional';
  };

  const getAcaoExpansao = (cedente) => {
    const arquetipo = cedente.arquetipo_sugerido;
    if (arquetipo === 'Expansão Estruturada') {
      return 'Propor projeto de expansão estruturado em fases: análise conjunta de capacidade, definição de metas trimestrais, condições preferenciais para volume incremental. Reforçar histórico de entregas bem-sucedidas.';
    }
    if (arquetipo === 'Conservador Consistente') {
      return 'Abordagem gradual: propor aumento modesto de limite com condições estáveis e previsíveis. Enfatizar segurança e continuidade do padrão atual bem-sucedido.';
    }
    if (arquetipo === 'Sensível a Condições') {
      return 'Apresentar proposta de valor para expansão com benefícios escalonados por volume. Mostrar cases similares e vantagens competitivas. Estrutura flexível de condições.';
    }
    return 'Reunião comercial para apresentar oportunidades de crescimento alinhadas ao perfil e capacidade atual do cedente.';
  };

  const getTipoContatoExpansao = (cedente) => {
    if ((cedente.valor_em_aberto || 0) > 150000) return 'Reunião Executiva';
    return 'Reunião Operacional';
  };

  const getAcaoAtencao = (cedente) => {
    return `Reunião operacional para revisar processos e identificar causas dos ${(cedente.media_percentual_problematicos || 0).toFixed(0)}% de títulos problemáticos. Propor melhorias operacionais e treinamento se necessário. Arquétipo ${cedente.arquetipo_sugerido} sugere abordagem ${cedente.arquetipo_sugerido === 'Conservador Consistente' ? 'gradual e educativa' : 'estruturada e baseada em dados'}.`;
  };

  const getAcaoReativacao = (cedente) => {
    const arquetipo = cedente.arquetipo_sugerido;
    if (arquetipo === 'Transacional de Baixo Engajamento') {
      return 'Contato objetivo via email com proposta comercial direta. Sem reuniões longas. Apresentar benefícios claros e processo simplificado de reativação.';
    }
    return 'Contato de follow-up para entender motivos da inatividade e avaliar interesse em retomada. Abordagem consultiva respeitando histórico positivo anterior.';
  };

  return (
    <Button
      onClick={gerarAlertas}
      disabled={gerando || cedentes.length === 0}
      className="bg-purple-600 hover:bg-purple-700"
    >
      {gerando ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Gerando...
        </>
      ) : (
        <>
          <Zap className="w-4 h-4 mr-2" />
          Gerar Alertas Inteligentes
        </>
      )}
    </Button>
  );
}