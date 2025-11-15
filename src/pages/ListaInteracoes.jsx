import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, MessageSquare, Building2, User, Calendar, Trash2 } from "lucide-react";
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
import { toast } from "sonner";

import AnalisePorCedente from "../components/interacoes/AnalisePorCedente";

const climaColors = {
  'Suave': 'bg-emerald-500 text-white shadow-emerald-500/20',
  'Neutro': 'bg-slate-400 text-white shadow-slate-400/20',
  'Tenso': 'bg-amber-500 text-white shadow-amber-500/20',
  'Crítico': 'bg-rose-500 text-white shadow-rose-500/20',
};

const areaColors = {
  'CS': 'bg-blue-500 text-white',
  'Cobrança': 'bg-red-500 text-white',
  'Operacional': 'bg-slate-500 text-white',
  'Crédito': 'bg-purple-500 text-white',
};

export default function ListaInteracoes() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [areaFilter, setAreaFilter] = useState('todos');
  const [climaFilter, setClimaFilter] = useState('todos');
  const [mostrarAnalise, setMostrarAnalise] = useState(false);
  const [interacaoExcluindo, setInteracaoExcluindo] = useState(null);

  const { data: interacoes = [], isLoading } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list('-created_date'),
  });

  const excluirInteracaoMutation = useMutation({
    mutationFn: async (interacao) => {
      await base44.entities.Interacao.delete(interacao.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      toast.success('Interação excluída com sucesso!');
      setInteracaoExcluindo(null);
    },
    onError: () => {
      toast.error('Erro ao excluir interação');
      setInteracaoExcluindo(null);
    },
  });

  const interacoesFiltradas = interacoes.filter(i => {
    const matchSearch = i.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       i.sacado_nome?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchArea = areaFilter === 'todos' || i.area_responsavel === areaFilter;
    const matchClima = climaFilter === 'todos' || i.clima === climaFilter;
    return matchSearch && matchArea && matchClima;
  });

  const getTipoPrincipal = (tipos) => {
    if (!tipos || tipos.length === 0) return 'N/A';
    const ordem = [
      'Cliente efetivamente encerrou relação',
      'Conflito / Discussão tensa',
      'Pedido de protesto',
      'Reclamação / Insatisfação',
      'Pedido de renegociação',
      'Reajuste de condição',
      'Ajuste operacional',
      'Dúvida de cobrança',
      'Reunião cancelada',
      'Reunião realizada',
      'Elogio / Feedback positivo',
    ];
    for (const tipo of ordem) {
      if (tipos.includes(tipo)) return tipo;
    }
    return tipos[0];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-600 to-green-700 flex items-center justify-center shadow-xl shadow-green-500/20">
                <MessageSquare className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Histórico de Interações</h1>
                <p className="text-slate-600 mt-1">Registro de todos os contatos com cedentes e sacados</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setMostrarAnalise(!mostrarAnalise)}
                className="hover:bg-green-50 border-green-200"
              >
                {mostrarAnalise ? 'Ocultar' : 'Ver'} Análise
              </Button>
              <Link to={createPageUrl('NovaInteracao')}>
                <Button className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 shadow-lg shadow-green-500/30">
                  <Plus className="w-4 h-4 mr-2" />
                  Nova Interação
                </Button>
              </Link>
            </div>
          </div>

          {mostrarAnalise && <AnalisePorCedente interacoes={interacoes} />}

          <Card className="p-5 bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  placeholder="Buscar cedente ou sacado..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 border-slate-200 focus:border-green-500 focus:ring-green-500 h-12"
                />
              </div>
              <Select value={areaFilter} onValueChange={setAreaFilter}>
                <SelectTrigger className="border-slate-200 h-12">
                  <SelectValue placeholder="Área" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todas as áreas</SelectItem>
                  <SelectItem value="CS">CS</SelectItem>
                  <SelectItem value="Cobrança">Cobrança</SelectItem>
                  <SelectItem value="Operacional">Operacional</SelectItem>
                  <SelectItem value="Crédito">Crédito</SelectItem>
                </SelectContent>
              </Select>
              <Select value={climaFilter} onValueChange={setClimaFilter}>
                <SelectTrigger className="border-slate-200 h-12">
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
                <Card key={interacao.id} className="group bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-2xl transition-all duration-300">
                  <div className="p-6">
                    <div className="flex items-start gap-5">
                      <div className={`p-4 rounded-2xl flex-shrink-0 shadow-lg ${climaColors[interacao.clima] || 'bg-slate-400 text-white'}`}>
                        <MessageSquare className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-3 flex-wrap">
                              <Badge className={`${climaColors[interacao.clima]} border-0 shadow-md px-3 py-1`}>
                                {interacao.clima}
                              </Badge>
                              <Badge className={`${areaColors[interacao.area_responsavel]} border-0 shadow-md px-3 py-1`}>
                                {interacao.area_responsavel}
                              </Badge>
                              {interacao.e_positiva && (
                                <Badge className="bg-emerald-500 text-white border-0 shadow-md px-3 py-1">✓ Positiva</Badge>
                              )}
                              {interacao.e_critica && (
                                <Badge className="bg-rose-500 text-white border-0 shadow-md px-3 py-1">! Crítica</Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-sm">
                              <div className="flex items-center gap-2 text-slate-700 font-medium">
                                <Building2 className="w-5 h-5 text-slate-500" />
                                <span>{interacao.cedente_nome}</span>
                              </div>
                              {interacao.sacado_nome && (
                                <div className="flex items-center gap-2 text-slate-600">
                                  <User className="w-5 h-5 text-slate-400" />
                                  <span>{interacao.sacado_nome}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <div className="flex items-center gap-2 text-sm text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg">
                              <Calendar className="w-4 h-4" />
                              {format(new Date(interacao.created_date), "dd/MM/yy 'às' HH:mm", { locale: ptBR })}
                            </div>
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

                        <div className="bg-gradient-to-r from-slate-50 to-slate-100/50 rounded-xl p-4 border border-slate-200">
                          <p className="text-sm font-bold text-slate-900">
                            {getTipoPrincipal(interacao.tipos_interacao)}
                          </p>
                          {interacao.tipos_interacao?.length > 1 && (
                            <p className="text-xs text-slate-500 mt-1">
                              + {interacao.tipos_interacao.length - 1} outro(s) tipo(s) marcado(s)
                            </p>
                          )}
                        </div>

                        {(interacao.resultados?.length > 0 || interacao.impactos?.length > 0) && (
                          <div className="flex gap-6 text-sm">
                            {interacao.resultados?.length > 0 && (
                              <div className="flex items-start gap-2">
                                <span className="text-slate-500 font-medium">Resultado:</span>
                                <span className="text-slate-800 font-semibold">
                                  {interacao.resultados[0]}
                                  {interacao.resultados.length > 1 && ` +${interacao.resultados.length - 1}`}
                                </span>
                              </div>
                            )}
                            {interacao.impactos?.length > 0 && (
                              <div className="flex items-start gap-2">
                                <span className="text-slate-500 font-medium">Impacto:</span>
                                <span className="text-slate-800 font-semibold">
                                  {interacao.impactos[0]}
                                  {interacao.impactos.length > 1 && ` +${interacao.impactos.length - 1}`}
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        {interacao.observacao && (
                          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                            <p className="text-sm text-blue-900 italic">"{interacao.observacao}"</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <div className="py-20 text-center">
                  <MessageSquare className="w-20 h-20 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-400 text-lg">Nenhuma interação encontrada</p>
                </div>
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
              Tem certeza que deseja excluir esta interação com <strong>{interacaoExcluindo?.cedente_nome}</strong>?
              <br /><br />
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => excluirInteracaoMutation.mutate(interacaoExcluindo)}
              className="bg-red-600 hover:bg-red-700"
            >
              Excluir Interação
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}