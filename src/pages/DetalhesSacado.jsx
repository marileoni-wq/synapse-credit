import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Users, Building2, TrendingDown, AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

const healthColors = {
  'Saudável': 'bg-green-100 text-green-800 border-green-200',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-red-100 text-red-800 border-red-200',
};

export default function DetalhesSacado() {
  const urlParams = new URLSearchParams(window.location.search);
  const sacadoId = urlParams.get('id');

  const { data: sacado, isLoading } = useQuery({
    queryKey: ['sacado', sacadoId],
    queryFn: async () => {
      const sacados = await base44.entities.Sacado.list();
      return sacados.find(s => s.id === sacadoId);
    },
    enabled: !!sacadoId,
  });

  if (isLoading) {
    return (
      <div className="p-8 bg-slate-50 min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Carregando dados do sacado...</p>
      </div>
    );
  }

  if (!sacado) {
    return (
      <div className="p-8 bg-slate-50 min-h-screen">
        <p className="text-slate-400">Sacado não encontrado</p>
      </div>
    );
  }

  const health = sacado.flag_critico ? 'Crítico' : 
                sacado.flag_atencao ? 'Atenção' : 'Saudável';

  const kpis = [
    {
      label: 'Valor em Aberto',
      value: `R$ ${((sacado.valor_em_aberto || 0) / 1000).toFixed(0)}k`,
      icon: TrendingDown,
      color: 'blue',
    },
    {
      label: 'Índice de Atrito',
      value: (sacado.indice_atrito || 0).toFixed(0),
      subtitle: 'Escala 0-100',
      icon: AlertTriangle,
      color: sacado.indice_atrito > 60 ? 'red' : 'amber',
    },
    {
      label: 'Títulos Problemáticos',
      value: `${(sacado.percentual_problematicos || 0).toFixed(0)}%`,
      subtitle: `${sacado.titulos_aberto_atrasados || 0} atrasados`,
      icon: AlertTriangle,
      color: 'red',
    },
    {
      label: 'Total de Títulos',
      value: sacado.quantidade_titulos_total || 0,
      subtitle: `${sacado.quantidade_titulos_periodo || 0} no período`,
      icon: Users,
      color: 'slate',
    },
  ];

  const colorClasses = {
    blue: 'bg-blue-500',
    slate: 'bg-slate-700',
    red: 'bg-red-500',
    amber: 'bg-amber-500',
  };

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to={createPageUrl('Sacados')}>
            <Button variant="outline" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{sacado.nome}</h1>
            <p className="text-slate-600 mt-1">{sacado.documento}</p>
          </div>
          <Badge className={`${healthColors[health]} border text-base px-4 py-1.5`}>
            {health}
          </Badge>
        </div>

        {/* Cedente vinculado */}
        <Link to={`${createPageUrl('DetalhesCedente')}?id=${sacado.cedente_id}`}>
          <Card className="p-4 bg-white border-slate-200 hover:shadow-md transition-all">
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-slate-600" />
              <div>
                <p className="text-xs text-slate-500">Cedente vinculado</p>
                <p className="font-semibold text-slate-900">{sacado.cedente_nome}</p>
              </div>
            </div>
          </Card>
        </Link>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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

        {/* Detalhes de interação */}
        <Card className="bg-white border-slate-200">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold text-slate-900">Métricas de Relacionamento</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-slate-500 mb-1">Interações Totais</p>
                <p className="text-2xl font-bold text-slate-900">{sacado.soma_interacoes || 0}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {(sacado.interacoes_por_titulo || 0).toFixed(1)} por título
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500 mb-1">Conflitos</p>
                <p className="text-2xl font-bold text-red-600">{sacado.soma_conflitos || 0}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {(sacado.percentual_conflituosos || 0).toFixed(0)}% dos títulos
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500 mb-1">Dúvidas</p>
                <p className="text-2xl font-bold text-amber-600">{sacado.soma_duvidas || 0}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {(sacado.percentual_titulos_duvida || 0).toFixed(0)}% dos títulos
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Comportamento digital */}
        <Card className="bg-white border-slate-200">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold text-slate-900">Comportamento Digital</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-slate-500 mb-1">% Títulos Digitais</p>
                <p className="text-2xl font-bold text-slate-900">
                  {(sacado.percentual_titulos_digitais || 0).toFixed(0)}%
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500 mb-1">Score Digital</p>
                <div className="flex items-center gap-3">
                  <p className="text-2xl font-bold text-slate-900">{(sacado.score_digital || 0).toFixed(0)}</p>
                  {sacado.flag_digital_suave_ok && (
                    <Badge className="bg-green-100 text-green-800">Digital Suave OK</Badge>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}