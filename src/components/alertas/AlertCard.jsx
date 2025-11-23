import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, Eye, AlertCircle, RotateCcw, Bell, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useNavigationContext } from "../navigation/useNavigationContext";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";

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

export default function AlertCard({ alerta, onClick }) {
  const { navigateWithContext } = useNavigationContext();
  const config = tipoConfig[alerta.tipo] || tipoConfig['Atenção Operacional'];
  const Icon = config.icon;

  const handleCedenteClick = (e) => {
    e.stopPropagation();
    if (alerta.cedente_id) {
      navigateWithContext(`${createPageUrl('DetalhesCedente')}?id=${alerta.cedente_id}`);
    }
  };

  const handleSacadoClick = (e) => {
    e.stopPropagation();
    if (alerta.sacado_id) {
      navigateWithContext(`${createPageUrl('DetalhesSacado')}?id=${alerta.sacado_id}`);
    }
  };

  return (
    <Card
      onClick={onClick}
      className="p-5 bg-white border-slate-200 hover:shadow-lg hover:border-slate-300 transition-all duration-200 cursor-pointer"
    >
      <div className="flex items-start gap-4">
        {/* Ícone */}
        <div className={`p-3 rounded-xl ${config.bgClass} border ${config.borderClass} flex-shrink-0`}>
          <Icon className={`w-5 h-5 ${config.textClass}`} />
        </div>

        {/* Conteúdo */}
        <div className="flex-1 min-w-0 space-y-3">
          {/* Header */}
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
              <button 
                onClick={handleCedenteClick}
                className="font-bold text-slate-900 text-lg truncate hover:text-blue-600 transition-colors text-left"
              >
                {alerta.cedente_nome}
              </button>
              {alerta.sacado_nome && (
                <button 
                  onClick={handleSacadoClick}
                  className="text-sm text-slate-500 truncate hover:text-blue-600 transition-colors text-left"
                >
                  Sacado: {alerta.sacado_nome}
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400 flex-shrink-0">
              {format(new Date(alerta.created_date), "dd/MM/yyyy", { locale: ptBR })}
            </p>
          </div>

          {/* Descrição */}
          <p className="text-sm text-slate-700 leading-relaxed line-clamp-2">
            {alerta.descricao}
          </p>

          {/* Ação sugerida */}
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
    </Card>
  );
}