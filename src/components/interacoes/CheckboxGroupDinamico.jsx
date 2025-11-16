import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

const tiposInteracaoPorArea = {
  'CS': [
    'Dúvida de cobrança',
    'Reclamação / Insatisfação',
    'Conflito / Discussão tensa',
    'Pedido de renegociação',
    'Reajuste de condição',
    'Ajuste operacional',
    'Elogio / Feedback positivo',
    'Reunião realizada',
    'Reunião cancelada',
    'Visita in Loco Agendada'
  ],
  'Cobrança': [
    'Dúvida de cobrança',
    'Reclamação / Insatisfação',
    'Conflito / Discussão tensa',
    'Pedido de protesto',
    'Pedido de renegociação',
    'Elogio / Feedback positivo'
  ],
  'Operacional': [
    'Dúvida de cobrança',
    'Reclamação / Insatisfação',
    'Ajuste operacional',
    'Elogio / Feedback positivo'
  ],
  'Crédito': [
    'Pedido de renegociação',
    'Reajuste de condição',
    'Elogio / Feedback positivo',
    'Reunião realizada',
    'Reunião cancelada',
    'Visita in Loco Agendada'
  ]
};

export default function CheckboxGroupDinamico({ area, selected, onChange }) {
  const opcoes = tiposInteracaoPorArea[area] || [];

  if (!area) {
    return (
      <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
        <p className="text-sm text-slate-600">
          Selecione uma área responsável para ver os tipos de interação disponíveis
        </p>
      </div>
    );
  }

  const handleToggle = (item) => {
    if (selected.includes(item)) {
      onChange(selected.filter(i => i !== item));
    } else {
      onChange([...selected, item]);
    }
  };

  return (
    <div>
      <Label className="text-sm font-semibold text-slate-700 mb-3 block">
        Tipos de Interação * <span className="text-red-500">obrigatório</span>
      </Label>
      <div className="space-y-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
        {opcoes.map((item) => (
          <label 
            key={item}
            className="flex items-center gap-3 cursor-pointer hover:bg-white p-2 rounded transition-colors"
          >
            <Checkbox
              checked={selected.includes(item)}
              onCheckedChange={() => handleToggle(item)}
            />
            <span className="text-sm text-slate-900">{item}</span>
          </label>
        ))}
      </div>
    </div>
  );
}