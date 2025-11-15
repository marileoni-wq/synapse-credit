import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, TrendingUp, Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import AlertCard from "../components/alertas/AlertCard";
import DetalhesAlerta from "../components/alertas/DetalhesAlerta";
import GerarAlertas from "../components/alertas/GerarAlertas";

export default function Alertas() {
  const [searchTerm, setSearchTerm] = useState('');
  const [tipoFilter, setTipoFilter] = useState('todos');
  const [prioridadeFilter, setPrioridadeFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('Novo');
  const [alertaSelecionado, setAlertaSelecionado] = useState(null);

  const { data: alertas = [], isLoading, refetch } = useQuery({
    queryKey: ['alertas', statusFilter],
    queryFn: () => {
      if (statusFilter === 'todos') {
        return base44.entities.Alerta.list('-created_date');
      }
      return base44.entities.Alerta.filter({ status: statusFilter }, '-created_date');
    },
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const alertasFiltrados = alertas.filter(a => {
    const matchSearch = a.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       a.descricao?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchTipo = tipoFilter === 'todos' || a.tipo === tipoFilter;
    const matchPrioridade = prioridadeFilter === 'todos' || a.prioridade === prioridadeFilter;
    return matchSearch && matchTipo && matchPrioridade;
  });

  const alertasPorPrioridade = {
    'Alta': alertasFiltrados.filter(a => a.prioridade === 'Alta'),
    'Média': alertasFiltrados.filter(a => a.prioridade === 'Média'),
    'Baixa': alertasFiltrados.filter(a => a.prioridade === 'Baixa'),
  };

  const contadores = {
    novos: alertas.filter(a => a.status === 'Novo').length,
    emAndamento: alertas.filter(a => a.status === 'Em Andamento').length,
    resolvidos: alertas.filter(a => a.status === 'Resolvido').length,
  };

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Central de Alertas</h1>
            <p className="text-slate-600 mt-1">Inteligência acionável para gestão de carteira</p>
          </div>
          <GerarAlertas cedentes={cedentes} onGenerated={refetch} />
        </div>

        {/* Contadores */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <p className="text-sm text-slate-600 mb-1">Novos</p>
            <p className="text-2xl font-bold text-slate-900">{contadores.novos}</p>
          </div>
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <p className="text-sm text-slate-600 mb-1">Em Andamento</p>
            <p className="text-2xl font-bold text-blue-600">{contadores.emAndamento}</p>
          </div>
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <p className="text-sm text-slate-600 mb-1">Resolvidos</p>
            <p className="text-2xl font-bold text-green-600">{contadores.resolvidos}</p>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <div className="grid md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar alerta..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={tipoFilter} onValueChange={setTipoFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Tipo de alerta" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                <SelectItem value="Risco de Churn">Risco de Churn</SelectItem>
                <SelectItem value="Oportunidade de Expansão">Oportunidade</SelectItem>
                <SelectItem value="Atenção Operacional">Atenção Operacional</SelectItem>
                <SelectItem value="Crítico Crédito">Crítico Crédito</SelectItem>
                <SelectItem value="Reativação">Reativação</SelectItem>
              </SelectContent>
            </Select>
            <Select value={prioridadeFilter} onValueChange={setPrioridadeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Prioridade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas</SelectItem>
                <SelectItem value="Alta">Alta</SelectItem>
                <SelectItem value="Média">Média</SelectItem>
                <SelectItem value="Baixa">Baixa</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Novo">Novos</SelectItem>
                <SelectItem value="Em Andamento">Em Andamento</SelectItem>
                <SelectItem value="Resolvido">Resolvidos</SelectItem>
                <SelectItem value="Arquivado">Arquivados</SelectItem>
                <SelectItem value="todos">Todos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Lista de alertas por prioridade */}
        <Tabs defaultValue="Alta" className="space-y-4">
          <TabsList className="bg-white border border-slate-200">
            <TabsTrigger value="Alta" className="data-[state=active]:bg-red-50 data-[state=active]:text-red-700">
              Alta ({alertasPorPrioridade['Alta'].length})
            </TabsTrigger>
            <TabsTrigger value="Média" className="data-[state=active]:bg-amber-50 data-[state=active]:text-amber-700">
              Média ({alertasPorPrioridade['Média'].length})
            </TabsTrigger>
            <TabsTrigger value="Baixa" className="data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              Baixa ({alertasPorPrioridade['Baixa'].length})
            </TabsTrigger>
          </TabsList>

          {['Alta', 'Média', 'Baixa'].map(prioridade => (
            <TabsContent key={prioridade} value={prioridade} className="space-y-3">
              {isLoading ? (
                <div className="text-center py-12 text-slate-400">Carregando alertas...</div>
              ) : alertasPorPrioridade[prioridade].length > 0 ? (
                alertasPorPrioridade[prioridade].map((alerta) => (
                  <AlertCard
                    key={alerta.id}
                    alerta={alerta}
                    onClick={() => setAlertaSelecionado(alerta)}
                  />
                ))
              ) : (
                <div className="bg-white rounded-lg border border-slate-200 p-12 text-center">
                  <p className="text-slate-400">Nenhum alerta de prioridade {prioridade.toLowerCase()}</p>
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* Modal de detalhes */}
      {alertaSelecionado && (
        <DetalhesAlerta
          alerta={alertaSelecionado}
          onClose={() => setAlertaSelecionado(null)}
          onUpdate={refetch}
        />
      )}
    </div>
  );
}