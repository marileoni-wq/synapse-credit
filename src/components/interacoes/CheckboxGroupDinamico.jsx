import React from 'react';
import { Checkbox } from "@/components/ui/checkbox";

// Tipos de interação por área
const TIPOS_POR_AREA = {
  'CS': [
    'Reunião de acompanhamento realizada',
    'Reunião de acompanhamento cancelada pelo cliente',
    'Visita em loco agendada',
    'Visita em loco realizada',
    'Follow-up de relacionamento',
    'Feedback positivo / Elogio do cliente',
    'Reclamação sobre taxa cobrada',
    'Reclamação sobre atendimento',
    'Reclamação sobre demora no processo',
    'Apresentação de novos produtos/serviços',
    'Cliente demonstrou interesse em expandir operação',
    'Pedido de expansão de limite/volume',
    'Solicitação de revisão de condições comerciais',
    'Cliente relatou insatisfação com concorrente',
    'Identificada oportunidade de upsell',
    'Mapeamento de necessidades do cliente',
  ],
  'Cobrança': [
    'Contato de cobrança preventiva',
    'Cobrança de título em atraso',
    'Cliente solicitou prorrogação de prazo',
    'Negociação de parcelamento',
    'Acordo de pagamento firmado',
    'Cliente contestou cobrança',
    'Cliente relatou dificuldade financeira temporária',
    'Protesto em andamento',
    'Cliente ameaçou encerrar devido à cobrança',
    'Pagamento confirmado após negociação',
  ],
  'Operacional': [
    'Erro no processamento de boleto/documento',
    'Problema com repasse de valores',
    'Ajuste em dados cadastrais',
    'Falha no canal de pagamento',
    'Dúvida sobre procedimento operacional',
    'Reclamação sobre lentidão/demora',
    'Solicitação de correção em título',
    'Problema com integração de sistemas',
    'Ajuste em fluxo operacional solicitado',
    'Melhoria operacional implementada',
  ],
  'Crédito': [
    'Análise de novo limite solicitado',
    'Revisão de condições de taxa/prazo',
    'Solicitação de aumento de exposição',
    'Renegociação de garantias',
    'Bloqueio de limite por risco',
    'Liberação de limite após análise',
    'Cliente questionou critérios de crédito',
    'Revisão de política de crédito',
    'Análise de sacado crítico',
    'Ajuste preventivo de exposição',
  ],
};

export default function CheckboxGroupDinamico({ area, selected, onChange }) {
  const opcoes = TIPOS_POR_AREA[area] || [];

  const handleToggle = (option) => {
    if (selected.includes(option)) {
      onChange(selected.filter(item => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  if (!area) {
    return (
      <div className="text-center py-8 text-slate-500">
        Selecione uma área para ver os tipos de interação disponíveis
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 gap-3">
      {opcoes.map((option) => {
        const isSelected = selected.includes(option);
        return (
          <label
            key={option}
            className={`
              flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200
              ${isSelected 
                ? 'border-blue-500 bg-blue-50 shadow-md' 
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 hover:shadow-sm'
              }
            `}
          >
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => handleToggle(option)}
              className="mt-0.5"
            />
            <span className={`text-sm leading-relaxed ${isSelected ? 'font-semibold text-blue-900' : 'text-slate-700'}`}>
              {option}
            </span>
          </label>
        );
      })}
    </div>
  );
}