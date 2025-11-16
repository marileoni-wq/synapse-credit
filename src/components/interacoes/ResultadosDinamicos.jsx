import React from 'react';

const RESULTADOS_POR_AREA = {
  'CS': [
    "Resolvido no primeiro contato",
    "Visita agendada",
    "Follow-up agendado",
    "Em acompanhamento",
    "Cliente satisfeito com solução",
    "Reclamação registrada - em tratativa",
    "Oportunidade comercial identificada",
    "Cliente solicitou proposta de expansão",
    "Mapeamento de necessidades concluído",
    "Gerou ajuste em processo/atendimento",
    "Escalado para gestão",
    "Cliente ameaçou encerrar relação",
    "Relacionamento fortalecido",
  ],
  'Cobrança': [
    "Pagamento confirmado",
    "Acordo de parcelamento firmado",
    "Cliente solicitou prorrogação",
    "Negociação em andamento",
    "Cliente contestou cobrança",
    "Escalado para jurídico",
    "Protesto autorizado",
    "Cliente ameaçou encerrar relação",
  ],
  'Operacional': [
    "Erro corrigido imediatamente",
    "Ajuste realizado com sucesso",
    "Em análise técnica",
    "Escalado para TI",
    "Processo melhorado",
    "Documentação atualizada",
    "Requer follow-up",
    "Impacto ao cliente minimizado",
  ],
  'Crédito': [
    "Limite aprovado",
    "Limite negado",
    "Análise em andamento",
    "Garantias solicitadas",
    "Exposição reduzida",
    "Bloqueio aplicado",
    "Condições renegociadas",
    "Monitoramento intensificado",
  ],
};

export default function ResultadosDinamicos({ area, selected, onChange }) {
  const opcoes = RESULTADOS_POR_AREA[area] || [];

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
        Selecione uma área primeiro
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
              onChange={() => handleToggle(option)}
              className="mt-1"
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