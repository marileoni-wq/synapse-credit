
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Building2, Search, Plus, Upload, TrendingUp, AlertTriangle, Edit, Trash2 } from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import UploadCedentes from "../components/upload/UploadCedentes";
import EditarCedenteModal from "../components/cedentes/EditarCedenteModal";
import { toast } from "sonner";

const healthColors = {
  'Saudável': 'bg-emerald-100 text-emerald-800 border-emerald-300',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-300',
  'Crítico': 'bg-rose-100 text-rose-800 border-rose-300',
};

export default function Cedentes() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [healthFilter, setHealthFilter] = useState('todos');
  const [arquetipoFilter, setArquetipoFilter] = useState('todos');
  const [showUpload, setShowUpload] = useState(false);
  const [cedenteEditando, setCedenteEditando] = useState(null);
  const [cedenteExcluindo, setCedenteExcluindo] = useState(null);

  const { data: cedentes = [], isLoading } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list('-valor_em_aberto'),
  });

  const excluirMutation = useMutation({
    mutationFn: (id) => base44.entities.Cedente.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      toast.success('Cedente excluído com sucesso!');
      setCedenteExcluindo(null);
    },
    onError: () => {
      toast.error('Erro ao excluir cedente');
    },
  });

  const cedentesFiltrados = cedentes.filter(c => {
    const matchSearch = c.nome?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchHealth = healthFilter === 'todos' || c.health_cedente === healthFilter;
    const matchArquetipo = arquetipoFilter === 'todos' || c.arquetipo_sugerido === arquetipoFilter;
    return matchSearch && matchHealth && matchArquetipo;
  });

  return (
    <div className="p-6 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900">Cedentes</h1>
            <p className="text-slate-600 mt-2 text-lg">Gestão inteligente da carteira de cedentes</p>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={() => setShowUpload(true)}
              variant="outline"
              className="border-blue-300 hover:bg-blue-50"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload em Massa
            </Button>
            <Link to={createPageUrl('CadastrarCedente')}>
              <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-md">
                <Plus className="w-4 h-4 mr-2" />
                Novo Cedente
              </Button>
            </Link>
          </div>
        </div>

        {/* Estatísticas rápidas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-0 shadow-md bg-gradient-to-br from-white to-slate-50">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 font-medium">Total</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1">{cedentes.length}</p>
                </div>
                <Building2 className="w-10 h-10 text-blue-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md bg-gradient-to-br from-emerald-50 to-emerald-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-emerald-700 font-medium">Saudáveis</p>
                  <p className="text-3xl font-bold text-emerald-900 mt-1">
                    {cedentes.filter(c => c.health_cedente === 'Saudável').length}
                  </p>
                </div>
                <TrendingUp className="w-10 h-10 text-emerald-600 opacity-30" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md bg-gradient-to-br from-amber-50 to-amber-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-amber-700 font-medium">Atenção</p>
                  <p className="text-3xl font-bold text-amber-900 mt-1">
                    {cedentes.filter(c => c.health_cedente === 'Atenção').length}
                  </p>
                </div>
                <AlertTriangle className="w-10 h-10 text-amber-600 opacity-30" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md bg-gradient-to-br from-rose-50 to-rose-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-rose-700 font-medium">Críticos</p>
                  <p className="text-3xl font-bold text-rose-900 mt-1">
                    {cedentes.filter(c => c.health_cedente === 'Crítico').length}
                  </p>
                </div>
                <AlertTriangle className="w-10 h-10 text-rose-600 opacity-30" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <Card className="border-0 shadow-md">
          <CardContent className="p-5">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  placeholder="Buscar cedente..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 h-11 border-slate-300"
                />
              </div>
              <Select value={healthFilter} onValueChange={setHealthFilter}>
                <SelectTrigger className="h-11 border-slate-300">
                  <SelectValue placeholder="Health Score" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="Saudável">Saudável</SelectItem>
                  <SelectItem value="Atenção">Atenção</SelectItem>
                  <SelectItem value="Crítico">Crítico</SelectItem>
                </SelectContent>
              </Select>
              <Select value={arquetipoFilter} onValueChange={setArquetipoFilter}>
                <SelectTrigger className="h-11 border-slate-300">
                  <SelectValue placeholder="Arquétipo" />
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
          </CardContent>
        </Card>

        {/* Lista */}
        <div className="grid gap-4">
          {isLoading ? (
            <div className="text-center py-12 text-slate-400">Carregando cedentes...</div>
          ) : cedentesFiltrados.length > 0 ? (
            cedentesFiltrados.map((cedente) => (
              <Card key={cedente.id} className="border-0 shadow-md hover:shadow-xl transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-start gap-5">
                    <Link to={`${createPageUrl('DetalhesCedente')}?id=${cedente.id}`} className="contents">
                      <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                        <Building2 className="w-8 h-8 text-white" />
                      </div>
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link to={`${createPageUrl('DetalhesCedente')}?id=${cedente.id}`}>
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-slate-900 text-xl mb-2 truncate">{cedente.nome}</h3>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge className={`${healthColors[cedente.health_cedente]} border-2 px-3 py-1`}>
                                {cedente.health_cedente}
                              </Badge>
                              <Badge variant="outline" className="border-2 border-slate-300 text-slate-700 px-3 py-1">
                                {cedente.arquetipo_sugerido}
                              </Badge>
                              {cedente.status_atividade !== 'Ativo' && (
                                <Badge variant="outline" className="border-2 border-amber-300 text-amber-700 px-3 py-1">
                                  {cedente.status_atividade}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </Link>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
                        <div className="bg-slate-50 rounded-lg p-3">
                          <p className="text-xs text-slate-600 font-medium">Limite</p>
                          <p className="font-bold text-slate-900 text-lg mt-1">
                            R$ {((cedente.limite_credito || 0) / 1000).toFixed(0)}k
                          </p>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-3">
                          <p className="text-xs text-slate-600 font-medium">Em Aberto</p>
                          <p className="font-bold text-slate-900 text-lg mt-1">
                            R$ {((cedente.valor_em_aberto || 0) / 1000).toFixed(0)}k
                          </p>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-3">
                          <p className="text-xs text-slate-600 font-medium">% Utilizado</p>
                          <p className="font-bold text-slate-900 text-lg mt-1">
                            {(cedente.percentual_limite_utilizado || 0).toFixed(0)}%
                          </p>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-3">
                          <p className="text-xs text-slate-600 font-medium">Sacados</p>
                          <p className="font-bold text-slate-900 text-lg mt-1">
                            {cedente.quantidade_sacados || 0}
                          </p>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-3">
                          <p className="text-xs text-slate-600 font-medium">Críticos</p>
                          <p className="font-bold text-slate-900 text-lg mt-1">
                            {(cedente.percentual_sacados_criticos || 0).toFixed(0)}%
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCedenteEditando(cedente);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCedenteExcluindo(cedente);
                        }}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-12 text-slate-400">
              Nenhum cedente encontrado com os filtros aplicados
            </div>
          )}
        </div>
      </div>

      {/* Dialog Upload */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload em Massa de Cedentes</DialogTitle>
          </DialogHeader>
          <UploadCedentes onClose={() => setShowUpload(false)} />
        </DialogContent>
      </Dialog>

      {/* Editar Cedente Modal */}
      {cedenteEditando && (
        <EditarCedenteModal
          cedente={cedenteEditando}
          open={!!cedenteEditando}
          onClose={() => setCedenteEditando(null)}
        />
      )}

      {/* Confirmar Exclusão AlertDialog */}
      <AlertDialog open={!!cedenteExcluindo} onOpenChange={() => setCedenteExcluindo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o cedente <strong>{cedenteExcluindo?.nome}</strong>?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => excluirMutation.mutate(cedenteExcluindo.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
