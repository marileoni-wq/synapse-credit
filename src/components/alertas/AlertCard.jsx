import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertTriangle, TrendingUp, Eye, AlertCircle, RotateCcw, Bell } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const tipoConfig = {
  'Risco de Churn': {
    icon: AlertTriangle,
    color: 'red',
    bgClass: 'bg-red-50',
    textClass: 'text-red-700',
    borderClass: 'border-red-200',
  },
  'Oportunidade de Expansão': {
    icon: TrendingUp,
    color: 'green',
    bgClass: 'bg-green-50',
    textClass: 'text-green-700',
    borderClass: 'border-green-200',
  },
  'Atenção Operacional': {
    icon: Eye,
    color: 'amber',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200',
  },
  'Crítico Crédito': {
    icon: AlertCircle,
    color: 'red',
    bgClass: 'bg-red-50',
    textClass: 'text-red-700',
    borderClass: 'border-red-200',
  },
  'Reativação': {
    icon: RotateCcw,
    color: 'blue',
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-700',
    borderClass: 'border-blue-200',
  },
};

const prioridadeColors = {
  'Alta': 'bg-red-100 text-red-800 border-red-200',
  'Média': 'bg-amber-100 text-amber-800 border-amber-200',
  'Baixa': 'bg-blue-100 text-blue-800 border-blue-200',
};

const statusColors = {
  'Novo': 'bg-purple-100 text-purple-800 border-purple-200',
  'Em Andamento': 'bg-blue-100 text-blue-800 border-blue-200',
  'Resolvido': 'bg-green-100 text-green-800 border-green-200',
  'Arquivado': 'bg-slate-100 text-slate-800 border-slate-200',
};

export default function AlertCard({ alerta, onClick, isSelected, onSelect, showCheckbox }) {
  const config = tipoConfig[alerta.tipo] || tipoConfig['Atenção Operacional'];
  const Icon = config.icon;

  return (
    <Card
      className={`p-5 bg-white border-slate-200 hover:shadow-lg hover:border-slate-300 transition-all duration-200 ${
        isSelected ? 'ring-2 ring-blue-500 border-blue-500' : ''
      }`}
    >
      <div className="flex items-start gap-4">
        {showCheckbox && (
          <Checkbox
            checked={isSelected}
            onCheckedChange={(checked) => onSelect(alerta.id, checked)}
            className="mt-1"
            onClick={(e) => e.stopPropagation()}
          />
        )}

        <div 
          className="flex items-start gap-4 flex-1 cursor-pointer"
          onClick={onClick}
        >
          <div className={`p-3 rounded-xl ${config.bgClass} border ${config.borderClass} flex-shrink-0`}>
            <Icon className={`w-5 h-5 ${config.textClass}`} />
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <Badge className={`${prioridadeColors[alerta.prioridade]} border text-xs`}>
                    {alerta.prioridade}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {alerta.tipo}
                  </Badge>
                  <Badge className={`${statusColors[alerta.status]} border text-xs`}>
                    {alerta.status}
                  </Badge>
                </div>
                <h3 className="font-bold text-slate-900 text-lg truncate">{alerta.cedente_nome}</h3>
                {alerta.sacado_nome && (
                  <p className="text-sm text-slate-500 truncate">Sacado: {alerta.sacado_nome}</p>
                )}
              </div>
              <p className="text-xs text-slate-400 flex-shrink-0">
                {format(new Date(alerta.created_date), "dd/MM/yyyy", { locale: ptBR })}
              </p>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed line-clamp-2">
              {alerta.descricao}
            </p>

            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <p className="text-xs text-slate-500 mb-1 font-medium">Ação Recomendada:</p>
              <p className="text-sm text-slate-700 font-medium">{alerta.acao_sugerida}</p>
              {alerta.tipo_contato_sugerido && (
                <Badge variant="outline" className="mt-2 text-xs">
                  {alerta.tipo_contato_sugerido}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}