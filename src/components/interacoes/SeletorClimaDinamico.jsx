import React from "react";
import { Smile, Meh, Frown, AlertTriangle } from "lucide-react";

// Climas por área
const CLIMAS_POR_AREA = {
  'CS': [
    { nome: 'Suave', icon: Smile, color: 'green', descricao: 'Relacionamento positivo e construtivo' },
    { nome: 'Neutro', icon: Meh, color: 'slate', descricao: 'Interação profissional padrão' },
    { nome: 'Tenso', icon: Frown, color: 'amber', descricao: 'Cliente demonstrou insatisfação ou preocupação' },
    { nome: 'Crítico', icon: AlertTriangle, color: 'red', descricao: 'Reclamação grave ou risco de churn' },
  ],
  'Cobrança': [
    { nome: 'Suave', icon: Smile, color: 'green', descricao: 'Cliente receptivo à cobrança' },
    { nome: 'Neutro', icon: Meh, color: 'slate', descricao: 'Cobrança de rotina' },
    { nome: 'Tenso', icon: Frown, color: 'amber', descricao: 'Resistência ou negociação difícil' },
    { nome: 'Crítico', icon: AlertTriangle, color: 'red', descricao: 'Cliente hostil ou ameaçando' },
  ],
  'Operacional': [
    { nome: 'Suave', icon: Smile, color: 'green', descricao: 'Ajuste resolvido facilmente' },
    { nome: 'Neutro', icon: Meh, color: 'slate', descricao: 'Decisão interna de rotina' },
    { nome: 'Tenso', icon: Frown, color: 'amber', descricao: 'Problema operacional complexo' },
    { nome: 'Crítico', icon: AlertTriangle, color: 'red', descricao: 'Erro grave que impacta cliente' },
  ],
  'Crédito': [
    { nome: 'Suave', icon: Smile, color: 'green', descricao: 'Análise favorável' },
    { nome: 'Neutro', icon: Meh, color: 'slate', descricao: 'Análise técnica padrão' },
    { nome: 'Tenso', icon: Frown, color: 'amber', descricao: 'Situação de risco identificada' },
    { nome: 'Crítico', icon: AlertTriangle, color: 'red', descricao: 'Bloqueio ou exposição alta' },
  ],
};

const colorClasses = {
  green: { base: 'border-green-300 hover:border-green-400', selected: 'bg-green-100 border-green-500', icon: 'text-green-600' },
  slate: { base: 'border-slate-300 hover:border-slate-400', selected: 'bg-slate-100 border-slate-500', icon: 'text-slate-600' },
  amber: { base: 'border-amber-300 hover:border-amber-400', selected: 'bg-amber-100 border-amber-500', icon: 'text-amber-600' },
  red: { base: 'border-red-300 hover:border-red-400', selected: 'bg-red-100 border-red-500', icon: 'text-red-600' },
};

export default function SeletorClimaDinamico({ area, clima, setClima }) {
  const climas = CLIMAS_POR_AREA[area] || [];

  if (!area) {
    return (
      <div className="text-center py-8 text-slate-500">
        Selecione uma área primeiro
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 gap-3">
      {climas.map((c) => {
        const Icon = c.icon;
        const isSelected = clima === c.nome;
        const colors = colorClasses[c.color];

        return (
          <button
            key={c.nome}
            type="button"
            onClick={() => setClima(c.nome)}
            className={`
              p-4 rounded-lg border-2 text-left transition-all duration-200
              ${isSelected ? colors.selected : `bg-white ${colors.base}`}
            `}
          >
            <div className="flex items-start gap-3">
              <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${colors.icon}`} />
              <div>
                <p className={`font-semibold ${isSelected ? 'text-slate-900' : 'text-slate-700'}`}>
                  {c.nome}
                </p>
                <p className="text-xs text-slate-600 mt-1">{c.descricao}</p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}