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
import { BarChart, LineChart, TrendingUp, Users, AlertCircle } from "lucide-react";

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

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            Dashboard de Relacionamento
          </h1>
          <p className="text-slate-600 mt-1">
            Análise integrada de crédito, relacionamento e comportamento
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

        {/* Tabs de visualização */}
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