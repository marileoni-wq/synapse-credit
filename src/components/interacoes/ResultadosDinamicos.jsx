import React from 'react';

// Resultados adaptados para securitizadoras e FIDCs
const RESULTADOS_POR_AREA = {
  'CS': [
    "Resolvido no primeiro contato",
    "Visita agendada",
    "Follow-up agendado",
    "Em acompanhamento",
    "Cedente satisfeito com solução",
    "Reclamação registrada - em tratativa",
    "Oportunidade de expansão identificada",
    "Cedente solicitou aumento de limite",
    "Mapeamento de volume futuro realizado",
    "Gerou ajuste em atendimento",
    "Escalado para gestão comercial",
    "Cedente ameaçou encerrar relação",
    "Relacionamento fortalecido",
    "Novo produto apresentado",
  ],
  'Cobrança': [
    "Pagamento confirmado pelo sacado",
    "Acordo de parcelamento firmado",
    "Sacado solicitou prorrogação",
    "Negociação em andamento",
    "Sacado contestou a cobrança",
    "Contestação analisada - procedente",
    "Contestação analisada - improcedente",
    "Escalado para jurídico",
    "Protesto em análise",
    "Protesto realizado",
    "Sacado comprometeu-se com pagamento",
    "Risco de inadimplência identificado",
  ],
  'Operacional': [
    "Fomento concedido",
    "Aumento de limite liberado",
    "Cedente sem limite para operar",
    "Pedido de limite extra em andamento",
    "Operação em análise",
    "NF com erro",
    "Ajuste realizado com sucesso",
    "Em análise técnica",
    "Escalado para equipe especializada",
    "Processo melhorado",
    "Documentação atualizada",
    "Requer follow-up",
    "Impacto ao cedente minimizado",
    "Sistema estabilizado",
  ],
  'Crédito': [
    "Limite aprovado",
    "Limite ampliado",
    "Limite reduzido",
    "Limite mantido",
    "Limite negado",
    "Análise em andamento",
    "Garantias adicionais solicitadas",
    "Garantias aprovadas",
    "Exposição reduzida",
    "Bloqueio aplicado temporariamente",
    "Bloqueio permanente aplicado",
    "Bloqueio removido",
    "Condições comerciais renegociadas",
    "Monitoramento intensificado",
    "Risco de sacado identificado",
    "Risco de cedente identificado",
    "Protestos recentes identificados",
    "Processos relevantes recentes",
    "Entrou em recuperação judicial",
    "Cedente em deterioração",
    "Aprovação com restrições",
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
    <div>
      <label className="text-sm font-semibold text-slate-700 mb-3 block">
        Resultado(s) da Interação <span className="text-xs font-normal text-slate-500">(opcional, selecione uma ou mais)</span>
      </label>
      <div className="grid md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2">
        {opcoes.map((option) => {
          const isSelected = selected.includes(option);
          return (
            <label
              key={option}
              className={`
                flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all duration-200
                ${isSelected 
                  ? 'border-emerald-500 bg-emerald-50' 
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }
              `}
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => handleToggle(option)}
                className="mt-1 w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
              />
              <span className={`text-sm leading-relaxed ${isSelected ? 'font-semibold text-emerald-900' : 'text-slate-700'}`}>
                {option}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}