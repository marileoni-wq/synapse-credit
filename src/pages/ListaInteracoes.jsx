import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Search, Trash2, Filter, AlertCircle, Edit } from "lucide-react";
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
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { excluirInteracaoComConsistencia } from "@/components/utils/consistenciaDados";
import { toast } from "sonner";
import EditarInteracaoModal from "../components/interacoes/EditarInteracaoModal";

const climaColors = {
  'Suave': 'bg-green-100 text-green-800',
  'Neutro': 'bg-blue-100 text-blue-800',
  'Tenso': 'bg-amber-100 text-amber-800',
  'Crítico': 'bg-red-100 text-red-800',
};

const areaColors = {
  'CS': 'bg-blue-100 text-blue-800',
  'Cobrança': 'bg-amber-100 text-amber-800',
  'Operacional': 'bg-purple-100 text-purple-800',
  'Crédito': 'bg-green-100 text-green-800',
};

export default function ListaInteracoes() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [areaFilter, setAreaFilter] = useState('todas');
  const [climaFilter, setClimaFilter] = useState('todos');
  const [interacaoExcluindo, setInteracaoExcluindo] = useState(null);
  const [interacaoEditando, setInteracaoEditando] = useState(null);

  const { data: interacoes = [], isLoading } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list('-created_date'),
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const excluirInteracaoMutation = useMutation({
    mutationFn: async (interacao) => {
      await excluirInteracaoComConsistencia(interacao, cedentes, sacados, interacoes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      toast.success('Interação excluída e métricas atualizadas!');
      setInteracaoExcluindo(null);
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao excluir interação');
      setInteracaoExcluindo(null);
    },
  });

  const interacoesFiltradas = interacoes.filter(i => {
    const matchSearch = i.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       i.sacado_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       i.observacao?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchArea = areaFilter === 'todas' || i.area_responsavel === areaFilter;
    const matchClima = climaFilter === 'todos' || i.clima === climaFilter;
    return matchSearch && matchArea && matchClima;
  });

  const getTipoPrincipal = (tipos) => {
    if (!tipos || tipos.length === 0) return 'Interação geral';
    return tipos[0];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-700 flex items-center justify-center shadow-xl shadow-indigo-500/20">
              <MessageSquare className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Histórico de Interações</h1>
              <p className="text-slate-600 mt-1">Registro completo de comunicações e eventos</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm overflow-hidden relative">
              <CardContent className="p-6 relative z-10">
                <p className="text-sm text-slate-600 font-medium mb-2">Total</p>
                <p className="text-4xl font-bold text-slate-900">{interacoes.length}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-green-500 to-green-600 text-white overflow-hidden relative">
              <CardContent className="p-6 relative z-10">
                <p className="text-green-100 text-sm font-medium mb-2">Suaves</p>
                <p className="text-4xl font-bold">{interacoes.filter(i => i.clima === 'Suave').length}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative">
              <CardContent className="p-6 relative z-10">
                <p className="text-orange-100 text-sm font-medium mb-2">Tensas</p>
                <p className="text-4xl font-bold">{interacoes.filter(i => i.clima === 'Tenso').length}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-red-500 to-red-600 text-white overflow-hidden relative">
              <CardContent className="p-6 relative z-10">
                <p className="text-red-100 text-sm font-medium mb-2">Críticas</p>
                <p className="text-4xl font-bold">{interacoes.filter(i => i.clima === 'Crítico').length}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="p-5 bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  placeholder="Buscar interação..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 h-12 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>
              <Select value={areaFilter} onValueChange={setAreaFilter}>
                <SelectTrigger className="h-12 border-slate-200">
                  <SelectValue placeholder="Área" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas</SelectItem>
                  <SelectItem value="CS">CS</SelectItem>
                  <SelectItem value="Cobrança">Cobrança</SelectItem>
                  <SelectItem value="Operacional">Operacional</SelectItem>
                  <SelectItem value="Crédito">Crédito</SelectItem>
                </SelectContent>
              </Select>
              <Select value={climaFilter} onValueChange={setClimaFilter}>
                <SelectTrigger className="h-12 border-slate-200">
                  <SelectValue placeholder="Clima" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="Suave">Suave</SelectItem>
                  <SelectItem value="Neutro">Neutro</SelectItem>
                  <SelectItem value="Tenso">Tenso</SelectItem>
                  <SelectItem value="Crítico">Crítico</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>

          <div className="space-y-4">
            {isLoading ? (
              <div className="text-center py-20 text-slate-400">Carregando interações...</div>
            ) : interacoesFiltradas.length > 0 ? (
              interacoesFiltradas.map((interacao) => (
                <Card key={interacao.id} className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-5">
                      <div className="w-14 h-14 bg-gradient-to-br from-indigo-100 to-indigo-200 rounded-2xl flex items-center justify-center flex-shrink-0">
                        <MessageSquare className="w-7 h-7 text-indigo-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-slate-900 text-lg mb-1">{interacao.cedente_nome}</h3>
                            {interacao.sacado_nome && (
                              <p className="text-sm text-slate-600">Sacado: {interacao.sacado_nome}</p>
                            )}
                            <div className="flex items-center gap-2 flex-wrap mt-2">
                              <Badge className={`${areaColors[interacao.area_responsavel]} px-3 py-1`}>
                                {interacao.area_responsavel}
                              </Badge>
                              <Badge className={`${climaColors[interacao.clima]} px-3 py-1`}>
                                {interacao.clima}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {getTipoPrincipal(interacao.tipos_interacao)}
                              </Badge>
                              <Badge variant="outline" className="text-xs text-slate-500">
                                {format(new Date(interacao.created_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setInteracaoEditando(interacao)}
                              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setInteracaoExcluindo(interacao)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        {interacao.observacao && (
                          <p className="text-sm text-slate-700 mt-2 line-clamp-2">{interacao.observacao}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <CardContent className="py-20">
                  <div className="text-center">
                    <AlertCircle className="w-20 h-20 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-400 text-lg">Nenhuma interação encontrada</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={!!interacaoExcluindo} onOpenChange={() => setInteracaoExcluindo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão de interação</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta interação?
              <br /><br />
              Esta ação irá atualizar automaticamente:
              <ul className="list-disc list-inside mt-2 text-sm space-y-1">
                <li>Contadores de interações do cedente/sacado</li>
                <li>Índice de atrito recalculado</li>
                <li>Métricas de conflito atualizadas</li>
                <li>Health score do cedente (se aplicável)</li>
              </ul>
              <br />
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => excluirInteracaoMutation.mutate(interacaoExcluindo)}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirInteracaoMutation.isPending}
            >
              {excluirInteracaoMutation.isPending ? 'Excluindo...' : 'Excluir Interação'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <EditarInteracaoModal
        interacao={interacaoEditando}
        open={!!interacaoEditando}
        onClose={() => setInteracaoEditando(null)}
      />
    </div>
  );
}