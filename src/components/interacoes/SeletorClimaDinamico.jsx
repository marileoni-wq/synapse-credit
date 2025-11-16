import React from "react";
import { Smile, Meh, Frown, AlertTriangle } from "lucide-react";

// Climas por área - adaptados para securitizadoras e FIDCs
const CLIMAS_POR_AREA = {
  'CS': [
    { nome: 'Suave', icon: Smile, color: 'green', descricao: 'Relacionamento positivo, cedente colaborativo' },
    { nome: 'Neutro', icon: Meh, color: 'slate', descricao: 'Interação profissional padrão' },
    { nome: 'Tenso', icon: Frown, color: 'amber', descricao: 'Cedente demonstrou insatisfação ou preocupação' },
    { nome: 'Crítico', icon: AlertTriangle, color: 'red', descricao: 'Reclamação grave ou risco de perder cedente' },
  ],
  'Cobrança': [
    { nome: 'Suave', icon: Smile, color: 'green', descricao: 'Sacado receptivo e colaborativo' },
    { nome: 'Neutro', icon: Meh, color: 'slate', descricao: 'Cobrança de rotina, resposta padrão' },
    { nome: 'Tenso', icon: Frown, color: 'amber', descricao: 'Resistência ou negociação difícil' },
    { nome: 'Crítico', icon: AlertTriangle, color: 'red', descricao: 'Sacado hostil ou contestação agressiva' },
  ],
  'Operacional': [
    { nome: 'Suave', icon: Smile, color: 'green', descricao: 'Processo resolvido sem complicações' },
    { nome: 'Neutro', icon: Meh, color: 'slate', descricao: 'Ajuste técnico de rotina' },
    { nome: 'Tenso', icon: Frown, color: 'amber', descricao: 'Problema operacional que exigiu esforço extra' },
    { nome: 'Crítico', icon: AlertTriangle, color: 'red', descricao: 'Erro grave que impactou operações ou cedente' },
  ],
  'Crédito': [
    { nome: 'Suave', icon: Smile, color: 'green', descricao: 'Análise favorável, baixo risco identificado' },
    { nome: 'Neutro', icon: Meh, color: 'slate', descricao: 'Análise técnica padrão, risco dentro do esperado' },
    { nome: 'Tenso', icon: Frown, color: 'amber', descricao: 'Indicadores de risco preocupantes' },
    { nome: 'Crítico', icon: AlertTriangle, color: 'red', descricao: 'Alto risco, bloqueio ou exposição crítica' },
  ],
};

const colorClasses = {
  green: { base: 'border-green-300 hover:border-green-400', selected: 'bg-green-100 border-green-500 ring-2 ring-green-500', icon: 'text-green-600' },
  slate: { base: 'border-slate-300 hover:border-slate-400', selected: 'bg-slate-100 border-slate-500 ring-2 ring-slate-500', icon: 'text-slate-600' },
  amber: { base: 'border-amber-300 hover:border-amber-400', selected: 'bg-amber-100 border-amber-500 ring-2 ring-amber-500', icon: 'text-amber-600' },
  red: { base: 'border-red-300 hover:border-red-400', selected: 'bg-red-100 border-red-500 ring-2 ring-red-500', icon: 'text-red-600' },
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
    <div>
      <label className="text-sm font-semibold text-slate-700 mb-3 block">
        Clima da Interação * <span className="text-red-500">obrigatório</span>
      </label>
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
    </div>
  );
}