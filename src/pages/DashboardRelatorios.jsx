import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, TrendingUp, Users, Building2, MessageSquare, CheckSquare, Download } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import RelatorioPerformance from "../components/relatorios/RelatorioPerformance";
import RelatorioSaudeCarteira from "../components/relatorios/RelatorioSaudeCarteira";
import RelatorioTendenciasCredito from "../components/relatorios/RelatorioTendenciasCredito";
import RelatorioComunicacaoInterna from "../components/relatorios/RelatorioComunicacaoInterna";
import DashboardConsolidado from "../components/relatorios/DashboardConsolidado";

export default function DashboardRelatorios() {
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [cedenteFilter, setCedenteFilter] = useState('todos');
  const [tipoRelatorio, setTipoRelatorio] = useState('consolidado');

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list('-created_date'),
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ['alertas'],
    queryFn: () => base44.entities.Alerta.list('-created_date'),
  });

  const { data: notas = [] } = useQuery({
    queryKey: ['notas'],
    queryFn: () => base44.entities.Nota.list('-created_date'),
  });

  const { data: tarefas = [] } = useQuery({
    queryKey: ['tarefas'],
    queryFn: () => base44.entities.Tarefa.list('-created_date'),
  });

  const filtros = { dataInicio, dataFim, cedenteFilter };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-xl shadow-cyan-500/20">
              <BarChart3 className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Dashboard Principal</h1>
              <p className="text-slate-600 mt-1">Resumo operacional e analítico da carteira, com foco em ação e acompanhamento contínuo</p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-1">
            <div className="flex items-center gap-3 flex-1">
              <div className="flex items-center gap-2">
                <Label className="text-xs font-medium text-slate-600 whitespace-nowrap">Período</Label>
                <Input
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  className="border-slate-200 h-9 text-sm w-40"
                />
                <span className="text-slate-400">—</span>
                <Input
                  type="date"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                  className="border-slate-200 h-9 text-sm w-40"
                />
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-xs font-medium text-slate-600 whitespace-nowrap">Cedente</Label>
                <Select value={cedenteFilter} onValueChange={setCedenteFilter}>
                  <SelectTrigger className="border-slate-200 h-9 w-48 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    {cedentes.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {(dataInicio || dataFim || cedenteFilter !== 'todos') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDataInicio('');
                  setDataFim('');
                  setCedenteFilter('todos');
                }}
                className="h-9 text-xs text-slate-600 hover:text-slate-900"
              >
                Limpar
              </Button>
            )}
          </div>

          <Tabs value={tipoRelatorio} onValueChange={setTipoRelatorio} className="space-y-6">
            <TabsList className="bg-white/90 backdrop-blur-sm border-0 shadow-lg h-auto p-1.5 grid grid-cols-5 gap-1.5 rounded-xl">
              <TabsTrigger 
                value="consolidado" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-cyan-500 data-[state=active]:to-blue-600 data-[state=active]:text-white data-[state=active]:shadow-lg flex flex-col items-center gap-1.5 py-3 rounded-lg transition-all"
              >
                <BarChart3 className="w-4 h-4" />
                <span className="text-xs font-medium">Agora</span>
              </TabsTrigger>
              <TabsTrigger 
                value="performance"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500 data-[state=active]:to-green-600 data-[state=active]:text-white data-[state=active]:shadow-lg flex flex-col items-center gap-1.5 py-3 rounded-lg transition-all"
              >
                <TrendingUp className="w-4 h-4" />
                <span className="text-xs font-medium">Performance</span>
              </TabsTrigger>
              <TabsTrigger 
                value="saude"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-blue-600 data-[state=active]:text-white data-[state=active]:shadow-lg flex flex-col items-center gap-1.5 py-3 rounded-lg transition-all"
              >
                <Users className="w-4 h-4" />
                <span className="text-xs font-medium">Saúde</span>
              </TabsTrigger>
              <TabsTrigger 
                value="credito"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-500 data-[state=active]:to-orange-600 data-[state=active]:text-white data-[state=active]:shadow-lg flex flex-col items-center gap-1.5 py-3 rounded-lg transition-all"
              >
                <Building2 className="w-4 h-4" />
                <span className="text-xs font-medium">Tendências</span>
              </TabsTrigger>
              <TabsTrigger 
                value="comunicacao"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-lg flex flex-col items-center gap-1.5 py-3 rounded-lg transition-all"
              >
                <MessageSquare className="w-4 h-4" />
                <span className="text-xs font-medium">Comunicação</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="consolidado">
              <DashboardConsolidado
                cedentes={cedentes}
                sacados={sacados}
                titulos={titulos}
                interacoes={interacoes}
                alertas={alertas}
                notas={notas}
                tarefas={tarefas}
                filtros={filtros}
              />
            </TabsContent>

            <TabsContent value="performance">
              <RelatorioPerformance
                cedentes={cedentes}
                sacados={sacados}
                titulos={titulos}
                interacoes={interacoes}
                filtros={filtros}
              />
            </TabsContent>

            <TabsContent value="saude">
              <RelatorioSaudeCarteira
                cedentes={cedentes}
                sacados={sacados}
                interacoes={interacoes}
                filtros={filtros}
              />
            </TabsContent>

            <TabsContent value="credito">
              <RelatorioTendenciasCredito
                cedentes={cedentes}
                sacados={sacados}
                titulos={titulos}
                interacoes={interacoes}
                alertas={alertas}
                filtros={filtros}
              />
            </TabsContent>

            <TabsContent value="comunicacao">
              <RelatorioComunicacaoInterna
                notas={notas}
                tarefas={tarefas}
                cedentes={cedentes}
                sacados={sacados}
                filtros={filtros}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}