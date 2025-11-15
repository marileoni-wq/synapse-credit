import React from 'react';
import { Smile, Meh, Frown, AlertTriangle } from 'lucide-react';

const climas = [
  { nome: 'Suave', icon: Smile, color: 'green', description: 'Interação tranquila e positiva' },
  { nome: 'Neutro', icon: Meh, color: 'slate', description: 'Interação padrão, sem tensão' },
  { nome: 'Tenso', icon: Frown, color: 'amber', description: 'Algum desconforto ou insatisfação' },
  { nome: 'Crítico', icon: AlertTriangle, color: 'red', description: 'Conflito sério ou ameaça' },
];

const colorClasses = {
  green: 'border-green-300 bg-green-50 hover:bg-green-100',
  slate: 'border-slate-300 bg-slate-50 hover:bg-slate-100',
  amber: 'border-amber-300 bg-amber-50 hover:bg-amber-100',
  red: 'border-red-300 bg-red-50 hover:bg-red-100',
};

const selectedColorClasses = {
  green: 'border-green-500 bg-green-100 ring-2 ring-green-500',
  slate: 'border-slate-500 bg-slate-100 ring-2 ring-slate-500',
  amber: 'border-amber-500 bg-amber-100 ring-2 ring-amber-500',
  red: 'border-red-500 bg-red-100 ring-2 ring-red-500',
};

const iconColorClasses = {
  green: 'text-green-700',
  slate: 'text-slate-700',
  amber: 'text-amber-700',
  red: 'text-red-700',
};

export default function SeletorClima({ clima, setClima }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {climas.map((c) => {
        const Icon = c.icon;
        const isSelected = clima === c.nome;
        const baseClass = colorClasses[c.color];
        const selectedClass = selectedColorClasses[c.color];
        const iconClass = iconColorClasses[c.color];

        return (
          <button
            key={c.nome}
            type="button"
            onClick={() => setClima(c.nome)}
            className={`
              p-4 rounded-lg border-2 transition-all duration-200 flex flex-col items-center gap-2 text-center
              ${isSelected ? selectedClass : baseClass}
            `}
          >
            <Icon className={`w-7 h-7 ${iconClass}`} />
            <div>
              <p className={`font-semibold text-sm ${iconClass}`}>{c.nome}</p>
              <p className="text-xs text-slate-600 mt-1">{c.description}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}