import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { CheckSquare, Calendar, Flag, User, Building2, Users, Filter } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const prioridadeColors = {
  'Baixa': 'bg-slate-100 text-slate-700',
  'Média': 'bg-blue-100 text-blue-700',
  'Alta': 'bg-amber-100 text-amber-700',
  'Urgente': 'bg-red-100 text-red-700',
};

const statusColors = {
  'Pendente': 'bg-slate-100 text-slate-700',
  'Em Andamento': 'bg-blue-100 text-blue-700',
  'Concluída': 'bg-green-100 text-green-700',
  'Cancelada': 'bg-red-100 text-red-700',
};

export default function MinhasTarefas() {
  const queryClient = useQueryClient();
  const [filtroStatus, setFiltroStatus] = useState('todas');
  const [filtroPrioridade, setFiltroPrioridade] = useState('todas');

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: tarefas = [] } = useQuery({
    queryKey: ['tarefas'],
    queryFn: () => base44.entities.Tarefa.list('-created_date'),
  });

  const atualizarTarefaMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Tarefa.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tarefas'] });
      toast.success('Tarefa atualizada!');
    },
  });

  const minhasTarefas = tarefas.filter(t => t.responsavel_id === user?.id);

  const tarefasFiltradas = minhasTarefas.filter(t => {
    const matchStatus = filtroStatus === 'todas' || t.status === filtroStatus;
    const matchPrioridade = filtroPrioridade === 'todas' || t.prioridade === filtroPrioridade;
    return matchStatus && matchPrioridade;
  });

  const tarefasPendentes = tarefasFiltradas.filter(t => t.status === 'Pendente');
  const tarefasAndamento = tarefasFiltradas.filter(t => t.status === 'Em Andamento');
  const tarefasConcluidas = tarefasFiltradas.filter(t => t.status === 'Concluída');

  const marcarConcluida = (tarefa) => {
    atualizarTarefaMutation.mutate({
      id: tarefa.id,
      data: {
        status: tarefa.status === 'Concluída' ? 'Pendente' : 'Concluída',
        data_conclusao: tarefa.status === 'Concluída' ? null : new Date().toISOString().split('T')[0],
      },
    });
  };

  const iniciarTarefa = (tarefa) => {
    atualizarTarefaMutation.mutate({
      id: tarefa.id,
      data: { status: 'Em Andamento' },
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-600 to-green-700 flex items-center justify-center shadow-xl shadow-green-500/20">
              <CheckSquare className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Minhas Tarefas</h1>
              <p className="text-slate-600 mt-1">Gerencie suas tarefas e responsabilidades</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <p className="text-sm text-slate-600 font-medium">Total</p>
                <p className="text-4xl font-bold text-slate-900 mt-1">{minhasTarefas.length}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
              <CardContent className="p-6">
                <p className="text-orange-100 text-sm font-medium">Pendentes</p>
                <p className="text-4xl font-bold mt-1">{tarefasPendentes.length}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white">
              <CardContent className="p-6">
                <p className="text-blue-100 text-sm font-medium">Em Andamento</p>
                <p className="text-4xl font-bold mt-1">{tarefasAndamento.length}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-xl bg-gradient-to-br from-green-500 to-green-600 text-white">
              <CardContent className="p-6">
                <p className="text-green-100 text-sm font-medium">Concluídas</p>
                <p className="text-4xl font-bold mt-1">{tarefasConcluidas.length}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="p-5 bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <div className="flex items-center gap-3">
              <Filter className="w-5 h-5 text-slate-400" />
              <div className="grid md:grid-cols-2 gap-4 flex-1">
                <Select value={filtroStatus} onValueChange={setFiltroStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todos os Status</SelectItem>
                    <SelectItem value="Pendente">Pendente</SelectItem>
                    <SelectItem value="Em Andamento">Em Andamento</SelectItem>
                    <SelectItem value="Concluída">Concluída</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filtroPrioridade} onValueChange={setFiltroPrioridade}>
                  <SelectTrigger>
                    <SelectValue placeholder="Prioridade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas as Prioridades</SelectItem>
                    <SelectItem value="Urgente">Urgente</SelectItem>
                    <SelectItem value="Alta">Alta</SelectItem>
                    <SelectItem value="Média">Média</SelectItem>
                    <SelectItem value="Baixa">Baixa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          <div className="space-y-6">
            {tarefasPendentes.length > 0 && (
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    Pendentes
                    <Badge className="bg-amber-100 text-amber-700">{tarefasPendentes.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    {tarefasPendentes.map((tarefa) => (
                      <Card key={tarefa.id} className="p-5 bg-slate-50 border-slate-200 hover:bg-white hover:shadow-md transition-all">
                        <div className="flex items-start gap-4">
                          <Checkbox
                            checked={false}
                            onCheckedChange={() => marcarConcluida(tarefa)}
                            className="mt-1"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <h5 className="font-bold text-slate-900 text-lg">{tarefa.titulo}</h5>
                              <Badge className={prioridadeColors[tarefa.prioridade]}>
                                <Flag className="w-3 h-3 mr-1" />
                                {tarefa.prioridade}
                              </Badge>
                            </div>
                            {tarefa.descricao && (
                              <p className="text-sm text-slate-600 mb-3">{tarefa.descricao}</p>
                            )}
                            <div className="flex items-center gap-4 flex-wrap text-sm">
                              {tarefa.tipo_entidade !== 'Geral' && tarefa.entidade_nome && (
                                <Link
                                  to={`${createPageUrl(tarefa.tipo_entidade === 'Cedente' ? 'DetalhesCedente' : 'DetalhesSacado')}?id=${tarefa.entidade_id}`}
                                  className="flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium"
                                >
                                  {tarefa.tipo_entidade === 'Cedente' ? <Building2 className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                                  {tarefa.entidade_nome}
                                </Link>
                              )}
                              {tarefa.data_vencimento && (
                                <div className="flex items-center gap-1 text-slate-600">
                                  <Calendar className="w-4 h-4" />
                                  {format(new Date(tarefa.data_vencimento), 'dd/MM/yyyy', { locale: ptBR })}
                                </div>
                              )}
                              {tarefa.setor && (
                                <Badge variant="outline">{tarefa.setor}</Badge>
                              )}
                              <Button
                                size="sm"
                                onClick={() => iniciarTarefa(tarefa)}
                                className="ml-auto bg-blue-600 hover:bg-blue-700"
                              >
                                Iniciar
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {tarefasAndamento.length > 0 && (
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    Em Andamento
                    <Badge className="bg-blue-100 text-blue-700">{tarefasAndamento.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    {tarefasAndamento.map((tarefa) => (
                      <Card key={tarefa.id} className="p-5 bg-blue-50 border-blue-200 hover:shadow-md transition-all">
                        <div className="flex items-start gap-4">
                          <Checkbox
                            checked={false}
                            onCheckedChange={() => marcarConcluida(tarefa)}
                            className="mt-1"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <h5 className="font-bold text-slate-900 text-lg">{tarefa.titulo}</h5>
                              <Badge className={prioridadeColors[tarefa.prioridade]}>
                                <Flag className="w-3 h-3 mr-1" />
                                {tarefa.prioridade}
                              </Badge>
                            </div>
                            {tarefa.descricao && (
                              <p className="text-sm text-slate-600 mb-3">{tarefa.descricao}</p>
                            )}
                            <div className="flex items-center gap-4 flex-wrap text-sm">
                              {tarefa.tipo_entidade !== 'Geral' && tarefa.entidade_nome && (
                                <Link
                                  to={`${createPageUrl(tarefa.tipo_entidade === 'Cedente' ? 'DetalhesCedente' : 'DetalhesSacado')}?id=${tarefa.entidade_id}`}
                                  className="flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium"
                                >
                                  {tarefa.tipo_entidade === 'Cedente' ? <Building2 className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                                  {tarefa.entidade_nome}
                                </Link>
                              )}
                              {tarefa.data_vencimento && (
                                <div className="flex items-center gap-1 text-slate-600">
                                  <Calendar className="w-4 h-4" />
                                  {format(new Date(tarefa.data_vencimento), 'dd/MM/yyyy', { locale: ptBR })}
                                </div>
                              )}
                              {tarefa.setor && (
                                <Badge variant="outline">{tarefa.setor}</Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {tarefasConcluidas.length > 0 && (
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    Concluídas
                    <Badge className="bg-green-100 text-green-700">{tarefasConcluidas.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    {tarefasConcluidas.map((tarefa) => (
                      <Card key={tarefa.id} className="p-5 bg-green-50 border-green-200 opacity-70">
                        <div className="flex items-start gap-4">
                          <Checkbox
                            checked={true}
                            onCheckedChange={() => marcarConcluida(tarefa)}
                            className="mt-1"
                          />
                          <div className="flex-1 min-w-0">
                            <h5 className="font-bold text-slate-900 line-through">{tarefa.titulo}</h5>
                            <div className="flex items-center gap-4 text-xs text-slate-500 mt-2">
                              {tarefa.tipo_entidade !== 'Geral' && tarefa.entidade_nome && (
                                <span>{tarefa.entidade_nome}</span>
                              )}
                              {tarefa.data_conclusao && (
                                <span>Concluída em {format(new Date(tarefa.data_conclusao), 'dd/MM/yyyy', { locale: ptBR })}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {tarefasFiltradas.length === 0 && (
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <CardContent className="py-20">
                  <div className="text-center">
                    <CheckSquare className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-400 text-lg">Nenhuma tarefa encontrada</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}