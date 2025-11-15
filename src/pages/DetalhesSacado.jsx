import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Users, Building2, TrendingDown, AlertTriangle, FileText, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { recalcularValoresAberto } from "@/components/utils/recalcularValorAberto";

const healthColors = {
  'Saudável': 'bg-emerald-100 text-emerald-800 border-emerald-300',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-300',
  'Crítico': 'bg-rose-100 text-rose-800 border-rose-300',
};

const statusColors = {
  'Pago': 'bg-green-100 text-green-800 border-green-200',
  'Aberto': 'bg-blue-100 text-blue-800 border-blue-200',
  'Em Atraso': 'bg-red-100 text-red-800 border-red-200',
};

export default function DetalhesSacado() {
  const urlParams = new URLSearchParams(window.location.search);
  const sacadoId = urlParams.get('id');

  const { data: sacadoRaw, isLoading } = useQuery({
    queryKey: ['sacado', sacadoId],
    queryFn: async () => {
      const sacados = await base44.entities.Sacado.list();
      return sacados.find(s => s.id === sacadoId);
    },
    enabled: !!sacadoId,
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos', sacadoId],
    queryFn: () => base44.entities.Titulo.filter({ sacado_id: sacadoId }),
    enabled: !!sacadoId,
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const sacado = React.useMemo(() => {
    if (!sacadoRaw) return null;
    const recalculado = recalcularValoresAberto([sacadoRaw], titulos, 'sacado');
    return recalculado[0];
  }, [sacadoRaw, titulos]);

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

  const titulosEmAberto = titulos.filter(t => ['Aberto', 'Em Atraso'].includes(t.status));
  const valorTotalEmAberto = titulosEmAberto.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

  const kpis = [
    {
      label: 'Valor em Aberto',
      value: `R$ ${((sacado.valor_em_aberto || 0) / 1000).toFixed(0)}k`,
      icon: TrendingDown,
      color: 'blue',
      tooltip: 'Soma dos valores em aberto dos títulos deste sacado'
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
      subtitle: `${titulosEmAberto.length} em aberto`,
      icon: FileText,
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
    <div className="p-6 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link to={createPageUrl('Sacados')}>
            <Button variant="outline" size="icon" className="hover:bg-slate-100">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-4xl font-bold text-slate-900 tracking-tight">{sacado.nome}</h1>
            <p className="text-slate-600 mt-2 text-lg">{sacado.documento}</p>
          </div>
          <Badge className={`${healthColors[health]} border-2 text-base px-4 py-2 shadow-sm`}>
            {health}
          </Badge>
        </div>

        <Link to={`${createPageUrl('DetalhesCedente')}?id=${sacado.cedente_id}`}>
          <Card className="p-5 bg-white border-0 shadow-md hover:shadow-xl transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium">Cedente vinculado</p>
                <p className="text-xl font-bold text-slate-900">{sacado.cedente_nome}</p>
              </div>
            </div>
          </Card>
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi, idx) => (
            <Card key={idx} className="p-5 bg-white border-0 shadow-md hover:shadow-lg transition-all">
              <div className="flex justify-between items-start">
                <div className="space-y-1 flex-1">
                  <p className="text-sm font-medium text-slate-600">{kpi.label}</p>
                  <p className="text-2xl font-bold text-slate-900">{kpi.value}</p>
                  {kpi.subtitle && (
                    <p className="text-xs text-slate-500">{kpi.subtitle}</p>
                  )}
                  {kpi.tooltip && (
                    <p className="text-xs text-blue-600 italic">{kpi.tooltip}</p>
                  )}
                </div>
                <div className={`p-2.5 rounded-lg ${colorClasses[kpi.color]} bg-opacity-10`}>
                  <kpi.icon className={`w-5 h-5 ${colorClasses[kpi.color].replace('bg-', 'text-')}`} />
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="bg-white border-0 shadow-md">
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Títulos em Aberto deste Sacado
              </CardTitle>
              <Badge className="bg-blue-100 text-blue-800 text-base px-3 py-1">
                {titulosEmAberto.length} título{titulosEmAberto.length !== 1 ? 's' : ''}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            {titulosEmAberto.length > 0 ? (
              <>
                <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-300 rounded-xl p-4 mb-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-blue-800">Total em Aberto deste Sacado:</p>
                    <p className="text-2xl font-bold text-blue-900">
                      R$ {valorTotalEmAberto.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {titulosEmAberto.map((titulo) => {
                    const cedente = cedentes.find(c => c.id === titulo.cedente_id);
                    const valorEmAberto = titulo.valor_nominal || 0;
                    return (
                      <Card key={titulo.id} className="p-4 bg-slate-50 border-slate-200 hover:bg-white hover:shadow-md transition-all">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <p className="font-bold text-slate-900">{titulo.numero_titulo}</p>
                              <Badge className={`${statusColors[titulo.status]} border`}>
                                {titulo.status}
                              </Badge>
                            </div>
                            <div className="grid md:grid-cols-3 gap-4 text-sm">
                              <div className="flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-slate-400" />
                                <div>
                                  <p className="text-slate-500 text-xs">Cedente</p>
                                  <p className="font-medium text-slate-900">{cedente?.nome || 'N/A'}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-slate-400" />
                                <div>
                                  <p className="text-slate-500 text-xs">Vencimento</p>
                                  <p className="font-medium text-slate-900">
                                    {format(new Date(titulo.data_vencimento), 'dd/MM/yyyy', { locale: ptBR })}
                                  </p>
                                </div>
                              </div>
                              <div>
                                <p className="text-slate-500 text-xs">Valor em Aberto</p>
                                <p className="font-bold text-lg text-slate-900">
                                  R$ {valorEmAberto.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-400">Nenhum título em aberto para este sacado</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white border-0 shadow-md">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold text-slate-900">Métricas de Relacionamento</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-500 mb-1 font-medium">Interações Totais</p>
                <p className="text-3xl font-bold text-slate-900">{sacado.soma_interacoes || 0}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {(sacado.interacoes_por_titulo || 0).toFixed(1)} por título
                </p>
              </div>
              <div className="bg-red-50 rounded-lg p-4">
                <p className="text-sm text-red-600 mb-1 font-medium">Conflitos</p>
                <p className="text-3xl font-bold text-red-700">{sacado.soma_conflitos || 0}</p>
                <p className="text-xs text-red-600 mt-2">
                  {(sacado.percentual_conflituosos || 0).toFixed(0)}% dos títulos
                </p>
              </div>
              <div className="bg-amber-50 rounded-lg p-4">
                <p className="text-sm text-amber-600 mb-1 font-medium">Dúvidas</p>
                <p className="text-3xl font-bold text-amber-700">{sacado.soma_duvidas || 0}</p>
                <p className="text-xs text-amber-600 mt-2">
                  {(sacado.percentual_titulos_duvida || 0).toFixed(0)}% dos títulos
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-0 shadow-md">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold text-slate-900">Comportamento Digital</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-500 mb-2 font-medium">% Títulos Digitais</p>
                <p className="text-3xl font-bold text-slate-900">
                  {(sacado.percentual_titulos_digitais || 0).toFixed(0)}%
                </p>
              </div>
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-500 mb-2 font-medium">Score Digital</p>
                <div className="flex items-center gap-3">
                  <p className="text-3xl font-bold text-slate-900">{(sacado.score_digital || 0).toFixed(0)}</p>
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