import React from 'react';
import { Card } from "@/components/ui/card";
import { DollarSign, Users, AlertTriangle, TrendingUp } from 'lucide-react';

export default function KPIsCedente({ cedente, sacadosCriticosCalculado }) {
  const kpis = [
    {
      label: 'Faturamento Mensal',
      value: `R$ ${((cedente.faturamento_mensal || 0) / 1000).toFixed(0)}k`,
      icon: TrendingUp,
      color: 'purple',
    },
    {
      label: 'Limite de Crédito',
      value: `R$ ${((cedente.limite_credito || 0) / 1000).toFixed(0)}k`,
      icon: DollarSign,
      color: 'blue',
    },
    {
      label: 'Valor em Aberto',
      value: `R$ ${((cedente.valor_em_aberto || 0) / 1000).toFixed(0)}k`,
      subtitle: `${(cedente.percentual_limite_utilizado || 0).toFixed(0)}% utilizado`,
      icon: DollarSign,
      color: 'amber',
    },
    {
      label: 'Total de Sacados',
      value: cedente.quantidade_sacados || 0,
      icon: Users,
      color: 'slate',
    },
    {
      label: 'Sacados Críticos',
      value: sacadosCriticosCalculado 
        ? `${sacadosCriticosCalculado.percentual.toFixed(0)}%`
        : `${(cedente.percentual_sacados_criticos || 0).toFixed(0)}%`,
      subtitle: sacadosCriticosCalculado
        ? `${sacadosCriticosCalculado.total} de ${sacadosCriticosCalculado.totalSacados}`
        : `${cedente.sacados_criticos || 0} de ${cedente.quantidade_sacados || 0}`,
      icon: AlertTriangle,
      color: 'red',
    },
  ];

  const colorClasses = {
    purple: 'bg-purple-500',
    blue: 'bg-blue-500',
    slate: 'bg-slate-700',
    red: 'bg-red-500',
    amber: 'bg-amber-500',
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      {kpis.map((kpi, idx) => (
        <Card key={idx} className="p-5 bg-white border-slate-200">
          <div className="flex justify-between items-start">
            <div className="space-y-1 flex-1">
              <p className="text-sm font-medium text-slate-600">{kpi.label}</p>
              <p className="text-2xl font-bold text-slate-900">{kpi.value}</p>
              {kpi.subtitle && (
                <p className="text-xs text-slate-500">{kpi.subtitle}</p>
              )}
            </div>
            <div className={`p-2.5 rounded-lg ${colorClasses[kpi.color]} bg-opacity-10`}>
              <kpi.icon className={`w-5 h-5 ${colorClasses[kpi.color].replace('bg-', 'text-')}`} />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}