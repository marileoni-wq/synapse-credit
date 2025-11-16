import React from 'react';
import { Users, AlertCircle, Settings, FileCheck } from 'lucide-react';

const areas = [
  { nome: 'CS', icon: Users, color: 'blue' },
  { nome: 'Cobrança', icon: AlertCircle, color: 'red' },
  { nome: 'Operacional', icon: Settings, color: 'slate' },
  { nome: 'Crédito', icon: FileCheck, color: 'purple' },
];

const colorClasses = {
  blue: 'border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100',
  red: 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100',
  slate: 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100',
  purple: 'border-purple-300 bg-purple-50 text-purple-700 hover:bg-purple-100',
};

const selectedColorClasses = {
  blue: 'border-blue-500 bg-blue-100 text-blue-900 ring-2 ring-blue-500',
  red: 'border-red-500 bg-red-100 text-red-900 ring-2 ring-red-500',
  slate: 'border-slate-500 bg-slate-100 text-slate-900 ring-2 ring-slate-500',
  purple: 'border-purple-500 bg-purple-100 text-purple-900 ring-2 ring-purple-500',
};

export default function SeletorArea({ areaResponsavel, setAreaResponsavel }) {
  return (
    <div>
      <label className="text-sm font-semibold text-slate-700 mb-3 block">
        Área Responsável * <span className="text-red-500">obrigatório</span>
      </label>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {areas.map((a) => {
          const Icon = a.icon;
          const isSelected = areaResponsavel === a.nome;
          const baseClass = colorClasses[a.color];
          const selectedClass = selectedColorClasses[a.color];

          return (
            <button
              key={a.nome}
              type="button"
              onClick={() => setAreaResponsavel(a.nome)}
              className={`
                p-4 rounded-lg border-2 transition-all duration-200 flex flex-col items-center gap-2
                ${isSelected ? selectedClass : baseClass}
              `}
            >
              <Icon className="w-6 h-6" />
              <span className="font-semibold text-sm">{a.nome}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}