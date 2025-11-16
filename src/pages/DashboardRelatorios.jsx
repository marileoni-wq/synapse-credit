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
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center shadow-xl shadow-indigo-500/20">
              <BarChart3 className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Relatórios & Dashboards</h1>
              <p className="text-slate-600 mt-1">Análise completa e customizável da operação</p>
            </div>
          </div>

          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-lg">Filtros Globais</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid md:grid-cols-4 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Data Início</Label>
                  <Input
                    type="date"
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                    className="border-slate-200"
                  />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Data Fim</Label>
                  <Input
                    type="date"
                    value={dataFim}
                    onChange={(e) => setDataFim(e.target.value)}
                    className="border-slate-200"
                  />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Cedente</Label>
                  <Select value={cedenteFilter} onValueChange={setCedenteFilter}>
                    <SelectTrigger className="border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos os Cedentes</SelectItem>
                      {cedentes.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDataInicio('');
                      setDataFim('');
                      setCedenteFilter('todos');
                    }}
                    className="w-full"
                  >
                    Limpar Filtros
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Tabs value={tipoRelatorio} onValueChange={setTipoRelatorio} className="space-y-6">
            <TabsList className="bg-white/80 backdrop-blur-sm border-0 shadow-lg h-auto p-2 grid grid-cols-5 gap-2">
              <TabsTrigger 
                value="consolidado" 
                className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white flex flex-col items-center gap-1 py-3"
              >
                <BarChart3 className="w-5 h-5" />
                <span className="text-xs">Consolidado</span>
              </TabsTrigger>
              <TabsTrigger 
                value="performance"
                className="data-[state=active]:bg-blue-600 data-[state=active]:text-white flex flex-col items-center gap-1 py-3"
              >
                <TrendingUp className="w-5 h-5" />
                <span className="text-xs">Performance</span>
              </TabsTrigger>
              <TabsTrigger 
                value="saude"
                className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white flex flex-col items-center gap-1 py-3"
              >
                <Users className="w-5 h-5" />
                <span className="text-xs">Saúde Carteira</span>
              </TabsTrigger>
              <TabsTrigger 
                value="credito"
                className="data-[state=active]:bg-amber-600 data-[state=active]:text-white flex flex-col items-center gap-1 py-3"
              >
                <Building2 className="w-5 h-5" />
                <span className="text-xs">Tendências</span>
              </TabsTrigger>
              <TabsTrigger 
                value="comunicacao"
                className="data-[state=active]:bg-purple-600 data-[state=active]:text-white flex flex-col items-center gap-1 py-3"
              >
                <MessageSquare className="w-5 h-5" />
                <span className="text-xs">Comunicação</span>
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