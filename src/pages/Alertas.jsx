import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Search, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";

import AlertCard from "../components/alertas/AlertCard";
import DetalhesAlerta from "../components/alertas/DetalhesAlerta";
import GerarAlertas from "../components/alertas/GerarAlertas";

export default function Alertas() {
  const [searchTerm, setSearchTerm] = useState('');
  const [tipoFilter, setTipoFilter] = useState('todos');
  const [prioridadeFilter, setPrioridadeFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('Novo');
  const [alertaSelecionado, setAlertaSelecionado] = useState(null);
  const [alertasSelecionados, setAlertasSelecionados] = useState([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const queryClient = useQueryClient();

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

  const excluirEmMassaMutation = useMutation({
    mutationFn: async (ids) => {
      for (const id of ids) {
        await base44.entities.Alerta.delete(id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
      toast.success(`${alertasSelecionados.length} alerta(s) excluído(s) com sucesso!`);
      setAlertasSelecionados([]);
      setShowDeleteDialog(false);
      refetch();
    },
    onError: () => {
      toast.error('Erro ao excluir alertas');
    },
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

  const handleSelectAlerta = (id, checked) => {
    if (checked) {
      setAlertasSelecionados([...alertasSelecionados, id]);
    } else {
      setAlertasSelecionados(alertasSelecionados.filter(alertaId => alertaId !== id));
    }
  };

  const handleSelectAll = (alertas, checked) => {
    if (checked) {
      const ids = alertas.map(a => a.id);
      setAlertasSelecionados([...new Set([...alertasSelecionados, ...ids])]);
    } else {
      const ids = alertas.map(a => a.id);
      setAlertasSelecionados(alertasSelecionados.filter(id => !ids.includes(id)));
    }
  };

  const handleExcluirSelecionados = () => {
    excluirEmMassaMutation.mutate(alertasSelecionados);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50/20 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center shadow-xl shadow-red-500/20">
                <AlertTriangle className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Central de Alertas</h1>
                <p className="text-slate-600 mt-1">Inteligência acionável • Atualização em tempo real</p>
              </div>
            </div>
            <div className="flex gap-2">
              {alertasSelecionados.length > 0 && (
                <Button
                  onClick={() => setShowDeleteDialog(true)}
                  variant="destructive"
                  className="bg-red-600 hover:bg-red-700"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir {alertasSelecionados.length} selecionado(s)
                </Button>
              )}
              <GerarAlertas cedentes={cedentes} onGenerated={refetch} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <p className="text-blue-100 text-sm font-medium mb-2">Novos</p>
                <p className="text-4xl font-bold">{contadores.novos}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <p className="text-orange-100 text-sm font-medium mb-2">Em Andamento</p>
                <p className="text-4xl font-bold">{contadores.emAndamento}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <p className="text-emerald-100 text-sm font-medium mb-2">Resolvidos</p>
                <p className="text-4xl font-bold">{contadores.resolvidos}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardContent className="p-5">
              <div className="grid md:grid-cols-4 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <Input
                    placeholder="Buscar alerta..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-11 h-12 border-slate-200 focus:border-red-500 focus:ring-red-500"
                  />
                </div>
                <Select value={tipoFilter} onValueChange={setTipoFilter}>
                  <SelectTrigger className="h-12 border-slate-200">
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
                  <SelectTrigger className="h-12 border-slate-200">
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
                  <SelectTrigger className="h-12 border-slate-200">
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
            </CardContent>
          </Card>

          <Tabs defaultValue="Alta" className="space-y-4">
            <TabsList className="bg-white/80 backdrop-blur-sm border-0 shadow-lg h-12">
              <TabsTrigger value="Alta" className="data-[state=active]:bg-red-600 data-[state=active]:text-white">
                Alta ({alertasPorPrioridade['Alta'].length})
              </TabsTrigger>
              <TabsTrigger value="Média" className="data-[state=active]:bg-amber-500 data-[state=active]:text-white">
                Média ({alertasPorPrioridade['Média'].length})
              </TabsTrigger>
              <TabsTrigger value="Baixa" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">
                Baixa ({alertasPorPrioridade['Baixa'].length})
              </TabsTrigger>
            </TabsList>

            {['Alta', 'Média', 'Baixa'].map(prioridade => {
              const alertasPrioridade = alertasPorPrioridade[prioridade];
              const todosNestaPrioridade = alertasPrioridade.every(a => alertasSelecionados.includes(a.id));
              
              return (
                <TabsContent key={prioridade} value={prioridade} className="space-y-4">
                  {isLoading ? (
                    <div className="text-center py-20 text-slate-400">Carregando alertas...</div>
                  ) : alertasPrioridade.length > 0 ? (
                    <>
                      <div className="flex items-center justify-between bg-white/80 backdrop-blur-sm border-0 shadow-md rounded-lg p-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={todosNestaPrioridade && alertasPrioridade.length > 0}
                            onChange={(e) => handleSelectAll(alertasPrioridade, e.target.checked)}
                            className="w-4 h-4"
                          />
                          <span className="text-sm font-medium text-slate-700">
                            Selecionar todos ({alertasPrioridade.length})
                          </span>
                        </label>
                        {alertasPrioridade.some(a => alertasSelecionados.includes(a.id)) && (
                          <Badge className="bg-blue-100 text-blue-800">
                            {alertasPrioridade.filter(a => alertasSelecionados.includes(a.id)).length} selecionado(s)
                          </Badge>
                        )}
                      </div>
                      {alertasPrioridade.map((alerta) => (
                        <AlertCard
                          key={alerta.id}
                          alerta={alerta}
                          onClick={() => setAlertaSelecionado(alerta)}
                          isSelected={alertasSelecionados.includes(alerta.id)}
                          onSelect={handleSelectAlerta}
                          showCheckbox={true}
                        />
                      ))}
                    </>
                  ) : (
                    <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                      <CardContent className="py-16 text-center">
                        <p className="text-slate-400 text-lg">Nenhum alerta de prioridade {prioridade.toLowerCase()}</p>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      </div>

      {alertaSelecionado && (
        <DetalhesAlerta
          alerta={alertaSelecionado}
          onClose={() => setAlertaSelecionado(null)}
          onUpdate={refetch}
        />
      )}

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão em massa</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir <strong>{alertasSelecionados.length} alerta(s)</strong>?
              <br /><br />
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleExcluirSelecionados}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirEmMassaMutation.isPending}
            >
              Excluir Alertas
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}