import React from 'react';

const TIPOS_POR_AREA = {
  'CS': [
    "Dúvida operacional",
    "Solicitação de ajuste",
    "Reclamação / Insatisfação",
    "Feedback positivo",
    "Solicitação de expansão de limite",
    "Reunião comercial",
    "Visita in Loco Agendada",
    "Apresentação de novos produtos",
    "Onboarding de novo cedente",
    "Treinamento operacional",
  ],
  'Cobrança': [
    "Cobrança de rotina",
    "Dúvida sobre título vencido",
    "Negociação de acordo",
    "Solicitação de prorrogação",
    "Contestação de cobrança",
    "Conflito / Discussão tensa",
    "Notificação de protesto",
    "Cliente ameaçou inadimplência",
  ],
  'Operacional': [
    "Recebimento de operação",
    "Consulta de limite disponível",
    "Análise de histórico do cedente",
    "Análise de histórico do sacado",
    "Ajuste cadastral",
    "Correção de dados",
    "Suporte técnico",
    "Atualização de documentação",
    "Solicitação de relatório",
    "Atrito com cedente",
    "Atrito com sacado",
  ],
  'Crédito': [
    "Análise de crédito inicial",
    "Revisão de limite",
    "Bloqueio de limite por risco",
    "Solicitação de garantias",
    "Análise de concentração",
    "Monitoramento de exposição",
    "Reavaliação de sacado",
    "Ajuste de condições comerciais",
    "Aprovação de operação estruturada",
  ],
};

export default function CheckboxGroupDinamico({ area, selected, onChange }) {
  const tiposInteracao = TIPOS_POR_AREA[area] || [];

  const handleToggle = (tipo) => {
    if (selected.includes(tipo)) {
      onChange(selected.filter(item => item !== tipo));
    } else {
      onChange([...selected, tipo]);
    }
  };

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
        Tipo(s) de Interação * <span className="text-red-500">obrigatório</span>
        <span className="text-xs font-normal text-slate-500 ml-2">(selecione uma ou mais)</span>
      </label>
      <div className="grid md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2">
        {tiposInteracao.map((tipo) => {
          const isSelected = selected.includes(tipo);
          return (
            <label
              key={tipo}
              className={`
                flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all duration-200
                ${isSelected 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }
              `}
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => handleToggle(tipo)}
                className="mt-1 w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className={`text-sm leading-relaxed ${isSelected ? 'font-semibold text-blue-900' : 'text-slate-700'}`}>
                {tipo}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}