import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Lightbulb, Target, TrendingUp } from 'lucide-react';

const arquetipoInsights = {
  'Expansão Estruturada': {
    descricao: 'Cedente com histórico sólido e boa capacidade de absorver volume. Demonstra interesse em expandir relacionamento de forma planejada.',
    recomendacao: 'Priorizar reuniões executivas trimestrais. Oferecer condições especiais para aumento de volume. Cadência: contato mensal proativo.',
    estilo: 'Comunicação diretiva e focada em oportunidades de crescimento.',
  },
  'Conservador Consistente': {
    descricao: 'Perfil estável com baixa volatilidade. Prioriza segurança e previsibilidade nas operações.',
    recomendacao: 'Manter cadência trimestral. Reuniões operacionais focadas em estabilidade. Evitar mudanças bruscas de condições.',
    estilo: 'Comunicação consultiva, educativa e com foco em segurança.',
  },
  'Sensível a Condições': {
    descricao: 'Cedente responsivo a incentivos e condições de mercado. Comportamento varia conforme contexto econômico.',
    recomendacao: 'Monitorar trimestralmente. Ajustar condições conforme desempenho. Reuniões comerciais focadas em flexibilidade.',
    estilo: 'Comunicação comercial, com apresentação clara de benefícios.',
  },
  'Transacional de Baixo Engajamento': {
    descricao: 'Relacionamento pontual e operacional. Baixo engajamento em interações além do necessário.',
    recomendacao: 'Automação de processos. Contato apenas quando necessário. Avaliar potencial de reativação a longo prazo.',
    estilo: 'Comunicação objetiva e transacional.',
  },
  'Crítico em Ajuste': {
    descricao: 'Situação de atenção com indicadores de crédito ou relacionamento comprometidos. Requer intervenção estruturada.',
    recomendacao: 'Reunião de renegociação urgente. Revisar limites e garantias. Contato semanal até normalização.',
    estilo: 'Comunicação direta, com clareza sobre expectativas e ajustes necessários.',
  },
};

export default function InsightCedente({ cedente }) {
  const insight = arquetipoInsights[cedente.arquetipo_sugerido] || {};

  const getAcaoRecomendada = () => {
    if (cedente.health_cedente === 'Crítico') {
      return 'Reduzir exposição e ajustar condições';
    }
    if (cedente.health_cedente === 'Atenção') {
      return 'Monitorar de perto e avaliar ajustes';
    }
    if (cedente.media_indice_atrito < 30 && cedente.health_cedente === 'Saudável') {
      return 'Expandir relacionamento';
    }
    if (cedente.status_atividade === 'Inativo') {
      return 'Avaliar viabilidade de reativação';
    }
    return 'Manter relacionamento estável';
  };

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-amber-500" />
          <CardTitle className="text-lg font-bold text-slate-900">
            Insight de Relacionamento
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="pt-5 space-y-5">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-1.5 h-6 bg-blue-500 rounded-full" />
            <h3 className="font-semibold text-slate-900">Perfil do Cedente</h3>
          </div>
          <p className="text-slate-700 leading-relaxed ml-4">{insight.descricao}</p>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-5 h-5 text-green-600" />
            <h3 className="font-semibold text-slate-900">Recomendações de Atuação</h3>
          </div>
          <p className="text-slate-700 leading-relaxed ml-7">{insight.recomendacao}</p>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-purple-600" />
            <h3 className="font-semibold text-slate-900">Ação Prioritária</h3>
          </div>
          <p className="text-slate-700 font-medium ml-7">{getAcaoRecomendada()}</p>
        </div>

        <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
          <p className="text-sm text-slate-600">
            <span className="font-semibold text-slate-700">Estilo de comunicação:</span>{' '}
            {insight.estilo}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}