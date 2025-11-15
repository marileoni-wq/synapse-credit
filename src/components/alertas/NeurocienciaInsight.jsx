import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Brain, AlertCircle, CheckCircle2, Target } from 'lucide-react';
import { Skeleton } from "@/components/ui/skeleton";

const arquetipoNeurociencia = {
  'Expansão Estruturada': {
    estilo_mental: 'Busca de crescimento com segurança estruturada. Alta capacidade de planejamento e preferência por metas claras e mensuráveis.',
    gatilhos_negativos: [
      'Mudanças abruptas sem justificativa',
      'Falta de transparência nos processos',
      'Promessas não cumpridas',
      'Ausência de dados concretos'
    ],
    abordagem_recomendada: 'Consultiva e baseada em evidências. Apresentar planos estruturados com etapas claras, KPIs definidos e cronograma previsível. Reforçar histórico de entregas.',
    principios: [
      'Reciprocidade: reforçar histórico positivo da parceria',
      'Consistência: alinhar expansão com padrões anteriores bem-sucedidos',
      'Autoridade: usar dados e cases de sucesso'
    ]
  },
  'Conservador Consistente': {
    estilo_mental: 'Forte aversão à perda e busca por previsibilidade. Valoriza estabilidade acima de ganhos potenciais. Necessidade de controle sobre variáveis.',
    gatilhos_negativos: [
      'Propostas de mudança radical',
      'Pressão por volume ou velocidade',
      'Experimentação sem garantias',
      'Comunicação errática ou inconsistente'
    ],
    abordagem_recomendada: 'Educativa e gradual. Evitar alterações bruscas. Manter cadência regular de comunicação. Enfatizar segurança, histórico de estabilidade e previsibilidade de condições.',
    principios: [
      'Aversão à perda: enfatizar proteção do que já funciona',
      'Prova social: mostrar outros clientes similares satisfeitos',
      'Escassez cautelosa: evitar criar sensação de urgência artificial'
    ]
  },
  'Sensível a Condições': {
    estilo_mental: 'Orientado por comparação e contexto de mercado. Alta sensibilidade a percepção de valor relativo. Busca oportunidades mas avalia riscos constantemente.',
    gatilhos_negativos: [
      'Condições percebidas como desfavoráveis vs mercado',
      'Falta de flexibilidade em negociações',
      'Sensação de estar "perdendo oportunidades"',
      'Comunicação rígida sem espaço para ajustes'
    ],
    abordagem_recomendada: 'Comercial e flexível. Mostrar valor agregado além de preço. Criar estruturas de condições adaptáveis. Antecipar objeções com dados de mercado.',
    principios: [
      'Ancoragem: apresentar referências de valor antes de condições',
      'Contraste: evidenciar diferenciais vs concorrência',
      'Reciprocidade condicional: oferecer benefícios vinculados a contrapartidas'
    ]
  },
  'Transacional de Baixo Engajamento': {
    estilo_mental: 'Relação puramente funcional. Baixa disponibilidade emocional para interações. Foco em eficiência e resolução rápida.',
    gatilhos_negativos: [
      'Excesso de reuniões ou contatos desnecessários',
      'Tentativas de "aprofundar relacionamento" forçadas',
      'Processos burocráticos complexos',
      'Demandas de atenção não justificadas'
    ],
    abordagem_recomendada: 'Objetiva e automatizada. Reduzir fricção operacional ao mínimo. Contato apenas quando necessário. Priorizar eficiência e simplicidade.',
    principios: [
      'Economia de esforço: simplificar ao máximo',
      'Funcionalidade: entregar valor sem "enfeites"',
      'Respeito ao tempo: comunicação direta e concisa'
    ]
  },
  'Crítico em Ajuste': {
    estilo_mental: 'Estado de tensão e necessidade de retomada de controle. Sensação de perda ou frustração presente. Necessita de clareza e definição de limites.',
    gatilhos_negativos: [
      'Evitar ou minimizar problemas existentes',
      'Falta de escuta ativa das reclamações',
      'Propostas que ignoram contexto crítico atual',
      'Sensação de imposição unilateral de condições'
    ],
    abordagem_recomendada: 'Direta, empática e estruturada. Reconhecer dificuldades abertamente. Co-criar plano de ajuste com limites claros. Estabelecer checkpoints frequentes de acompanhamento.',
    principios: [
      'Escuta ativa: validar preocupações antes de propor soluções',
      'Locus de controle: devolver sensação de agência ao cliente',
      'Justiça percebida: equilíbrio entre exigências e apoio',
      'Pequenas vitórias: criar marcos de progresso rápidos'
    ]
  }
};

export default function NeurocienciaInsight({ cedenteId }) {
  const { data: cedente, isLoading } = useQuery({
    queryKey: ['cedente', cedenteId],
    queryFn: async () => {
      const cedentes = await base44.entities.Cedente.list();
      return cedentes.find(c => c.id === cedenteId);
    },
    enabled: !!cedenteId,
  });

  if (isLoading) {
    return (
      <Card className="p-4 bg-purple-50 border-purple-200">
        <Skeleton className="h-6 w-48 mb-4" />
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-3/4" />
      </Card>
    );
  }

  if (!cedente || !cedente.arquetipo_sugerido) return null;

  const insight = arquetipoNeurociencia[cedente.arquetipo_sugerido];
  if (!insight) return null;

  return (
    <Card className="p-5 bg-gradient-to-br from-purple-50 to-indigo-50 border-purple-200">
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 bg-purple-100 rounded-lg">
          <Brain className="w-5 h-5 text-purple-700" />
        </div>
        <div>
          <h3 className="font-bold text-purple-900 text-sm">Insight Comportamental</h3>
          <p className="text-xs text-purple-700 mt-0.5">Arquétipo: {cedente.arquetipo_sugerido}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <p className="text-sm text-purple-900 leading-relaxed">
            <span className="font-semibold">Perfil mental:</span> {insight.estilo_mental}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <p className="text-xs font-semibold text-slate-700">Gatilhos a Evitar:</p>
          </div>
          <ul className="space-y-1 ml-6">
            {insight.gatilhos_negativos.map((gatilho, idx) => (
              <li key={idx} className="text-xs text-slate-700 list-disc">{gatilho}</li>
            ))}
          </ul>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <p className="text-xs font-semibold text-slate-700">Abordagem Ideal:</p>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed ml-6">
            {insight.abordagem_recomendada}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-blue-600" />
            <p className="text-xs font-semibold text-slate-700">Princípios de Influência:</p>
          </div>
          <ul className="space-y-1 ml-6">
            {insight.principios.map((principio, idx) => (
              <li key={idx} className="text-xs text-slate-700 list-disc">{principio}</li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}