import React, { useState } from "react";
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
import { Badge } from "@/components/ui/badge";
import { BarChart, LineChart, TrendingUp, Users, AlertCircle, Target, Zap } from "lucide-react";

import VisaoMacroCarteira from "../components/relacionamento/VisaoMacroCarteira";
import VisaoPorCedente from "../components/relacionamento/VisaoPorCedente";
import VisaoPorSacado from "../components/relacionamento/VisaoPorSacado";
import EvolucaoInteracoes from "../components/relacionamento/EvolucaoInteracoes";

export default function DashboardRelacionamento() {
  const [arquetipoFilter, setArquetipoFilter] = useState('todos');
  const [setorFilter, setSetorFilter] = useState('todos');
  const [periodoFilter, setPeriodoFilter] = useState('30');

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list('-created_date'),
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ['alertas'],
    queryFn: () => base44.entities.Alerta.list('-created_date'),
  });

  // Filtrar por período
  const hoje = new Date();
  const periodoMs = parseInt(periodoFilter) * 24 * 60 * 60 * 1000;
  const dataInicio = new Date(hoje.getTime() - periodoMs);

  const interacoesFiltradas = interacoes.filter(i => {
    const dataInteracao = new Date(i.created_date);
    const matchPeriodo = dataInteracao >= dataInicio;
    const matchSetor = setorFilter === 'todos' || i.area_responsavel === setorFilter;
    return matchPeriodo && matchSetor;
  });

  const cedentesFiltrados = cedentes.filter(c => {
    return arquetipoFilter === 'todos' || c.arquetipo_sugerido === arquetipoFilter;
  });

  // Métricas expandidas
  const interacoesCriticasPeriodo = interacoesFiltradas.filter(i => i.e_critica).length;
  const interacoesPositivasPeriodo = interacoesFiltradas.filter(i => i.e_positiva).length;
  const taxaPositividade = interacoesFiltradas.length > 0 
    ? ((interacoesPositivasPeriodo / interacoesFiltradas.length) * 100).toFixed(1)
    : 0;

  const cedentesComAlertasAtivos = alertas
    .filter(a => a.status === 'Novo' || a.status === 'Em Andamento')
    .map(a => a.cedente_id)
    .filter((v, i, a) => a.indexOf(v) === i).length;

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            Dashboard de Relacionamento
          </h1>
          <p className="text-slate-600 mt-1">
            Análise 360° de crédito, relacionamento e comportamento
          </p>
        </div>

        {/* Filtros globais */}
        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-2 block">
                  Período
                </label>
                <Select value={periodoFilter} onValueChange={setPeriodoFilter}>
                  <SelectTrigger>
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
                <Select value={arquetipoFilter} onValueChange={setArquetipoFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="Expansão Estruturada">Expansão Estruturada</SelectItem>
                    <SelectItem value="Conservador Consistente">Conservador Consistente</SelectItem>
                    <SelectItem value="Sensível a Condições">Sensível a Condições</SelectItem>
                    <SelectItem value="Transacional de Baixo Engajamento">Transacional</SelectItem>
                    <SelectItem value="Crítico em Ajuste">Crítico em Ajuste</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 mb-2 block">
                  Setor
                </label>
                <Select value={setorFilter} onValueChange={setSetorFilter}>
                  <SelectTrigger>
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
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 w-full">
                  <p className="text-xs text-blue-700 font-medium">
                    {interacoesFiltradas.length} interações no período
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPIs expandidos */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-blue-900">Interações Totais</p>
                <BarChart className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-3xl font-bold text-blue-900">{interacoesFiltradas.length}</p>
              <p className="text-xs text-blue-700 mt-1">No período selecionado</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-green-900">Taxa Positividade</p>
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-3xl font-bold text-green-900">{taxaPositividade}%</p>
              <p className="text-xs text-green-700 mt-1">{interacoesPositivasPeriodo} positivas</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-red-900">Críticas</p>
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>
              <p className="text-3xl font-bold text-red-900">{interacoesCriticasPeriodo}</p>
              <p className="text-xs text-red-700 mt-1">Requerem atenção</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-amber-900">C/ Alertas Ativos</p>
                <Target className="w-5 h-5 text-amber-600" />
              </div>
              <p className="text-3xl font-bold text-amber-900">{cedentesComAlertasAtivos}</p>
              <p className="text-xs text-amber-700 mt-1">Cedentes em foco</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="macro" className="space-y-6">
          <TabsList className="bg-white border border-slate-200">
            <TabsTrigger value="macro" className="flex items-center gap-2">
              <BarChart className="w-4 h-4" />
              Visão Macro
            </TabsTrigger>
            <TabsTrigger value="cedente" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Por Cedente
            </TabsTrigger>
            <TabsTrigger value="sacado" className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              Por Sacado
            </TabsTrigger>
            <TabsTrigger value="evolucao" className="flex items-center gap-2">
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
  );
}