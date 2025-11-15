import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Search, Trash2, RefreshCw } from "lucide-react";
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

type Prioridade = "Alta" | "Média" | "Baixa";
type StatusAlerta = "Novo" | "Em Andamento" | "Resolvido" | "Arquivado" | "todos";

export default function Alertas() {
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [tipoFilter, setTipoFilter] = useState<string>("todos");
  const [prioridadeFilter, setPrioridadeFilter] = useState<string>("todos");
  const [statusFilter, setStatusFilter] = useState<StatusAlerta>("Novo");
  const [alertaSelecionado, setAlertaSelecionado] = useState<any | null>(null);
  const [prioridadeExcluir, setPrioridadeExcluir] = useState<Prioridade | null>(
    null
  );
  const [atualizando, setAtualizando] = useState(false);

  const {
    data: alertas = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["alertas", statusFilter],
    queryFn: () => {
      if (statusFilter === "todos") {
        return base44.entities.Alerta.list("-created_date");
      }
      return base44.entities.Alerta.filter(
        { status: statusFilter },
        "-created_date"
      );
    },
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const alertasFiltrados = useMemo(
    () =>
      alertas.filter((a: any) => {
        const matchSearch =
          a.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          a.descricao?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchTipo = tipoFilter === "todos" || a.tipo === tipoFilter;
        const matchPrioridade =
          prioridadeFilter === "todos" || a.prioridade === prioridadeFilter;
        return matchSearch && matchTipo && matchPrioridade;
      }),
    [alertas, searchTerm, tipoFilter, prioridadeFilter]
  );

  const alertasPorPrioridade: Record<Prioridade, any[]> = useMemo(
    () => ({
      Alta: alertasFiltrados.filter((a: any) => a.prioridade === "Alta"),
      Média: alertasFiltrados.filter((a: any) => a.prioridade === "Média"),
      Baixa: alertasFiltrados.filter((a: any) => a.prioridade === "Baixa"),
    }),
    [alertasFiltrados]
  );

  const contadores = useMemo(
    () => ({
      novos: alertas.filter((a: any) => a.status === "Novo").length,
      emAndamento: alertas.filter((a: any) => a.status === "Em Andamento")
        .length,
      resolvidos: alertas.filter((a: any) => a.status === "Resolvido").length,
    }),
    [alertas]
  );

  const excluirEmMassaMutation = useMutation({
    mutationFn: async (prioridade: Prioridade | null) => {
      if (!prioridade) return;
      const alertasParaExcluir = alertasPorPrioridade[prioridade] || [];
      for (const alerta of alertasParaExcluir) {
        await base44.entities.Alerta.delete(alerta.id);
      }
    },
    onSuccess: (_data, prioridade) => {
      queryClient.invalidateQueries({ queryKey: ["alertas"] });
      toast.success(
        `Alertas de prioridade ${prioridade} excluídos com sucesso!`
      );
      setPrioridadeExcluir(null);
    },
    onError: () => {
      toast.error("Erro ao excluir alertas");
      setPrioridadeExcluir(null);
    },
  });

  const handleAtualizar = async () => {
    setAtualizando(true);
    try {
      await refetch();
      toast.success("Alertas atualizados!");
    } finally {
      setAtualizando(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50/20 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center shadow-xl shadow-red-500/20">
                <AlertTriangle className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">
                  Central de Alertas
                </h1>
                <p className="text-slate-600 mt-1">
                  Inteligência acionável • Atualização em tempo real
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleAtualizar}
                disabled={atualizando}
                variant="outline"
                className="border-slate-300 hover:bg-slate-100"
              >
                <RefreshCw
                  className={`w-4 h-4 mr-2 ${
                    atualizando ? "animate-spin" : ""
                  }`}
                />
                Atualizar
              </Button>
              <GerarAlertas cedentes={cedentes} onGenerated={refetch} />
            </div>
          </div>

          {/* KPIs de Alertas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <p className="text-blue-100 text-sm font-medium mb-2">
                  Novos
                </p>
                <p className="text-4xl font-bold">{contadores.novos}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <p className="text-orange-100 text-sm font-medium mb-2">
                  Em Andamento
                </p>
                <p className="text-4xl font-bold">
                  {contadores.emAndamento}
                </p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <p className="text-emerald-100 text-sm font-medium mb-2">
                  Resolvidos
                </p>
                <p className="text-4xl font-bold">
                  {contadores.resolvidos}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Filtros */}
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
                <Select
                  value={tipoFilter}
                  onValueChange={setTipoFilter}
                >
                  <SelectTrigger className="h-12 border-slate-200">
                    <SelectValue placeholder="Tipo de alerta" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">
                      Todos os tipos
                    </SelectItem>
                    <SelectItem value="Risco de Churn">
                      Risco de Churn
                    </SelectItem>
                    <SelectItem value="Oportunidade de Expansão">
                      Oportunidade
                    </SelectItem>
                    <SelectItem value="Atenção Operacional">
                      Atenção Operacional
                    </SelectItem>
                    <SelectItem value="Crítico Crédito">
                      Crítico Crédito
                    </SelectItem>
                    <SelectItem value="Reativação">
                      Reativação
                    </SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={prioridadeFilter}
                  onValueChange={setPrioridadeFilter}
                >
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
                <Select
                  value={statusFilter}
                  onValueChange={(v: StatusAlerta) => setStatusFilter(v)}
                >
                  <SelectTrigger className="h-12 border-slate-200">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Novo">Novos</SelectItem>
                    <SelectItem value="Em Andamento">
                      Em Andamento
                    </SelectItem>
                    <SelectItem value="Resolvido">
                      Resolvidos
                    </SelectItem>
                    <SelectItem value="Arquivado">
                      Arquivados
                    </SelectItem>
                    <SelectItem value="todos">Todos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Lista por Prioridade */}
          <Tabs defaultValue="Alta" className="space-y-4">
            <TabsList className="bg-white/80 backdrop-blur-sm border-0 shadow-lg h-12">
              <TabsTrigger
                value="Alta"
                className="data-[state=active]:bg-red-600 data-[state=active]:text-white"
              >
                Alta ({alertasPorPrioridade.Alta.length})
              </TabsTrigger>
              <TabsTrigger
                value="Média"
                className="data-[state=active]:bg-amber-500 data-[state=active]:text-white"
              >
                Média ({alertasPorPrioridade.Média.length})
              </TabsTrigger>
              <TabsTrigger
                value="Baixa"
                className="data-[state=active]:bg-blue-500 data-[state=active]:text-white"
              >
                Baixa ({alertasPorPrioridade.Baixa.length})
              </TabsTrigger>
            </TabsList>

            {(["Alta", "Média", "Baixa"] as Prioridade[]).map(
              (prioridade) => (
                <TabsContent
                  key={prioridade}
                  value={prioridade}
                  className="space-y-4"
                >
                  {alertasPorPrioridade[prioridade].length > 0 && (
                    <div className="flex justify-end">
                      <Button
                        variant="outline"
                        onClick={() => setPrioridadeExcluir(prioridade)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Excluir Todos (
                        {alertasPorPrioridade[prioridade].length})
                      </Button>
                    </div>
                  )}

                  {isLoading ? (
                    <div className="text-center py-20 text-slate-400">
                      Carregando alertas...
                    </div>
                  ) : alertasPorPrioridade[prioridade].length > 0 ? (
                    alertasPorPrioridade[prioridade].map((alerta: any) => (
                      <AlertCard
                        key={alerta.id}
                        alerta={alerta}
                        onClick={() => setAlertaSelecionado(alerta)}
                      />
                    ))
                  ) : (
                    <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                      <CardContent className="py-16 text-center">
                        <p className="text-slate-400 text-lg">
                          Nenhum alerta de prioridade{" "}
                          {prioridade.toLowerCase()}
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>
              )
            )}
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

      <AlertDialog
        open={!!prioridadeExcluir}
        onOpenChange={() => setPrioridadeExcluir(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Confirmar exclusão em massa
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir todos os{" "}
              <strong>
                {prioridadeExcluir
                  ? alertasPorPrioridade[prioridadeExcluir]?.length || 0
                  : 0}{" "}
                alertas
              </strong>{" "}
              de prioridade{" "}
              <strong>{prioridadeExcluir || ""}</strong> exibidos?
              <br />
              <br />
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                excluirEmMassaMutation.mutate(prioridadeExcluir)
              }
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirEmMassaMutation.isPending}
            >
              Excluir Todos
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
