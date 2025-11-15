import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart,
  TrendingUp,
  Users,
  AlertCircle,
  Target,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { calcularMetricasEficiencia } from "@/components/utils/processarResultadosInteracao";

import VisaoMacroCarteira from "../components/relacionamento/VisaoMacroCarteira";
import VisaoPorCedente from "../components/relacionamento/VisaoPorCedente";
import VisaoPorSacado from "../components/relacionamento/VisaoPorSacado";
import EvolucaoInteracoes from "../components/relacionamento/EvolucaoInteracoes";

export default function DashboardRelacionamento() {
  const [arquetipoFilter, setArquetipoFilter] = useState("todos");
  const [setorFilter, setSetorFilter] = useState("todos");
  const [periodoFilter, setPeriodoFilter] = useState("30");

  const { data: cedentes = [] } = useQuery({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ["sacados"],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ["interacoes"],
    queryFn: () => base44.entities.Interacao.list("-created_date"),
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ["alertas"],
    queryFn: () => base44.entities.Alerta.list("-created_date"),
  });

  const hoje = new Date();
  const periodoMs = parseInt(periodoFilter) * 24 * 60 * 60 * 1000;
  const dataInicio = new Date(hoje.getTime() - periodoMs);

  const interacoesFiltradas = interacoes.filter((i: any) => {
    const dataInteracao = new Date(i.created_date);
    const matchPeriodo = dataInteracao >= dataInicio;
    const matchSetor =
      setorFilter === "todos" || i.area_responsavel === setorFilter;
    return matchPeriodo && matchSetor;
  });

  const cedentesFiltrados = cedentes.filter((c: any) => {
    return (
      arquetipoFilter === "todos" || c.arquetipo_sugerido === arquetipoFilter
    );
  });

  const interacoesCriticasPeriodo = interacoesFiltradas.filter(
    (i: any) => i.e_critica
  ).length;
  const interacoesPositivasPeriodo = interacoesFiltradas.filter(
    (i: any) => i.e_positiva
  ).length;
  const taxaPositividade =
    interacoesFiltradas.length > 0
      ? ((interacoesPositivasPeriodo / interacoesFiltradas.length) * 100).toFixed(1)
      : 0;

  const cedentesComAlertasAtivos = alertas
    .filter(
      (a: any) => a.status === "Novo" || a.status === "Em Andamento"
    )
    .map((a: any) => a.cedente_id)
    .filter((v: any, i: number, a: any[]) => a.indexOf(v) === i).length;

  const metricasEficiencia = useMemo(
    () => calcularMetricasEficiencia(interacoesFiltradas),
    [interacoesFiltradas]
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-700 flex items-center justify-center shadow-xl shadow-purple-500/20">
              <BarChart className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900 tracking-tight">
                Dashboard de Relacionamento
              </h1>
              <p className="text-slate-600 mt-1">
                Análise 360° de crédito, relacionamento e comportamento
              </p>
            </div>
          </div>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardContent className="p-5">
              <div className="grid md:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-2 block">
                    Período
                  </label>
                  <Select
                    value={periodoFilter}
                    onValueChange={setPeriodoFilter}
                  >
                    <SelectTrigger className="h-11 border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7">Últimos 7 dias</SelectItem>
                      <SelectItem value="30">Últimos 30 dias</SelectItem>
                      <SelectItem value="90">Últimos 90 dias</SelectItem>
                      <SelectItem value="180">Últimos 6 meses</SelectItem>
                      <SelectItem value="365">Último ano</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-2 block">
                    Arquétipo
                  </label>
                  <Select
                    value={arquetipoFilter}
                    onValueChange={setArquetipoFilter}
                  >
                    <SelectTrigger className="h-11 border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      <SelectItem value="Expansão Estruturada">
                        Expansão Estruturada
                      </SelectItem>
                      <SelectItem value="Conservador Consistente">
                        Conservador Consistente
                      </SelectItem>
                      <SelectItem value="Sensível a Condições">
                        Sensível a Condições
                      </SelectItem>
                      <SelectItem value="Transacional de Baixo Engajamento">
                        Transacional
                      </SelectItem>
                      <SelectItem value="Crítico em Ajuste">
                        Crítico em Ajuste
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-2 block">
                    Setor
                  </label>
                  <Select value={setorFilter} onValueChange={setSetorFilter}>
                    <SelectTrigger className="h-11 border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      <SelectItem value="CS">CS</SelectItem>
                      <SelectItem value="Cobrança">Cobrança</SelectItem>
                      <SelectItem value="Operacional">Operacional</SelectItem>
                      <SelectItem value="Crédito">Crédito</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-end">
                  <div className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200 rounded-xl p-3 w-full shadow-sm">
                    <p className="text-xs text-purple-700 font-medium">
                      {interacoesFiltradas.length} interações no período
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <BarChart className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-blue-100 text-sm font-medium mb-2">
                  Interações Totais
                </p>
                <p className="text-4xl font-bold">
                  {interacoesFiltradas.length}
                </p>
                <p className="text-blue-100 text-sm">No período selecionado</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-emerald-100 text-sm font-medium mb-2">
                  Taxa Positividade
                </p>
                <p className="text-4xl font-bold">{taxaPositividade}%</p>
                <p className="text-emerald-100 text-sm">
                  {interacoesPositivasPeriodo} positivas
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <AlertCircle className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-red-100 text-sm font-medium mb-2">
                  Críticas
                </p>
                <p className="text-4xl font-bold">{interacoesCriticasPeriodo}</p>
                <p className="text-red-100 text-sm">Requerem atenção</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justifycenter">
                    <Target className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-orange-100 text-sm font-medium mb-2">
                  C/ Alertas Ativos
                </p>
                <p className="text-4xl font-bold">{cedentesComAlertasAtivos}</p>
                <p className="text-orange-100 text-sm">Cedentes em foco</p>
              </CardContent>
            </Card>
          </div>

          {metricasEficiencia && (
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-transparent">
                <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-3">
                  <Target className="w-6 h-6 text-indigo-600" />
                  Eficiência por Resultados de Interação
                </CardTitle>
                <p className="text-sm text-slate-600 mt-2">
                  Métricas calculadas em tempo real com base nos resultados
                  registrados
                </p>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-xl p-4 border border-emerald-200">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs text-emerald-700 font-medium">
                        1º Contato
                      </span>
                    </div>
                    <p className="text-2xl font-bold text-emerald-900">
                      {metricasEficiencia.percResolvidoPrimeiroContato}%
                    </p>
                    <p className="text-xs text-emerald-700 mt-1">
                      {metricasEficiencia.resolvidoPrimeiroContato} casos
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4 border border-blue-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="w-4 h-4 text-blue-600" />
                      <span className="text-xs text-blue-700 font-medium">
                        Acompanhamento
                      </span>
                    </div>
                    <p className="text-2xl font-bold text-blue-900">
                      {metricasEficiencia.percEmAcompanhamento}%
                    </p>
                    <p className="text-xs text-blue-700 mt-1">
                      {metricasEficiencia.emAcompanhamento} casos
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 rounded-xl p-4 border border-amber-200">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-amber-600" />
                      <span className="text-xs text-amber-700 font-medium">
                        Escalados
                      </span>
                    </div>
                    <p className="text-2xl font-bold text-amber-900">
                      {metricasEficiencia.percEscalado}%
                    </p>
                    <p className="text-xs text-amber-700 mt-1">
                      {metricasEficiencia.escalado} casos
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-xl p-4 border border-purple-200">
                    <div className="flex items-center gap-2 mb-2">
                      <BarChart className="w-4 h-4 text-purple-600" />
                      <span className="text-xs text-purple-700 font-medium">
                        Revisão Crédito
                      </span>
                    </div>
                    <p className="text-2xl font-bold text-purple-900">
                      {metricasEficiencia.gerouRevisaoCredito}
                    </p>
                    <p className="text-xs text-purple-700 mt-1">casos</p>
                  </div>

                  <div className="bg-gradient-to-br from-rose-50 to-rose-100/50 rounded-xl p-4 border border-rose-200">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                      <span className="text-xs text-rose-700 font-medium">
                        Ameaças
                      </span>
                    </div>
                    <p className="text-2xl font-bold text-rose-900">
                      {metricasEficiencia.ameacaEncerramento}
                    </p>
                    <p className="text-xs text-rose-700 mt-1">ameaças</p>
                  </div>

                  <div className="bg-gradient-to-br from-red-50 to-red-100/50 rounded-xl p-4 border border-red-200">
                    <div className="flex items-center gap-2 mb-2">
                      <XCircle className="w-4 h-4 text-red-600" />
                      <span className="text-xs text-red-700 font-medium">
                        Encerramentos
                      </span>
                    </div>
                    <p className="text-2xl font-bold text-red-900">
                      {metricasEficiencia.encerramentoEfetivo}
                    </p>
                    <p className="text-xs text-red-700 mt-1">perdidos</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Tabs defaultValue="macro" className="space-y-6">
            <TabsList className="bg-white/80 backdrop-blur-sm border-0 shadow-lg h-12">
              <TabsTrigger
                value="macro"
                className="flex items-center gap-2 data-[state=active]:bg-purple-600 data-[state=active]:text-white"
              >
                <BarChart className="w-4 h-4" />
                Visão Macro
              </TabsTrigger>
              <TabsTrigger
                value="cedente"
                className="flex items-center gap-2 data-[state=active]:bg-purple-600 data-[state=active]:text-white"
              >
                <Users className="w-4 h-4" />
                Por Cedente
              </TabsTrigger>
              <TabsTrigger
                value="sacado"
                className="flex items-center gap-2 data-[state=active]:bg-purple-600 data-[state=active]:text-white"
              >
                <AlertCircle className="w-4 h-4" />
                Por Sacado
              </TabsTrigger>
              <TabsTrigger
                value="evolucao"
                className="flex items-center gap-2 data-[state=active]:bg-purple-600 data-[state=active]:text-white"
              >
                <TrendingUp className="w-4 h-4" />
                Evolução Temporal
              </TabsTrigger>
            </TabsList>

            <TabsContent value="macro" className="space-y-6">
              <VisaoMacroCarteira
                cedentes={cedentesFiltrados}
                sacados={sacados}
                interacoes={interacoesFiltradas}
                alertas={alertas}
                periodo={periodoFilter}
              />
            </TabsContent>

            <TabsContent value="cedente" className="space-y-6">
              <VisaoPorCedente
                cedentes={cedentesFiltrados}
                interacoes={interacoesFiltradas}
                sacados={sacados}
              />
            </TabsContent>

            <TabsContent value="sacado" className="space-y-6">
              <VisaoPorSacado
                sacados={sacados}
                interacoes={interacoesFiltradas}
              />
            </TabsContent>

            <TabsContent value="evolucao" className="space-y-6">
              <EvolucaoInteracoes
                interacoes={interacoes}
                periodoFilter={periodoFilter}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
