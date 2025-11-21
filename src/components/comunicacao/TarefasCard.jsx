import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  CheckSquare, 
  Plus, 
  Calendar,
  User,
  Flag,
  Clock
} from "lucide-react";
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
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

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

const formatarDataSegura = (data) => {
  if (!data) return '';
  try {
    const dataObj = new Date(data + 'T00:00:00');
    if (isNaN(dataObj.getTime())) return '';
    return format(dataObj, 'dd/MM/yyyy', { locale: ptBR });
  } catch {
    return '';
  }
};

export default function TarefasCard({ tipoEntidade, entidadeId, entidadeNome }) {
  const queryClient = useQueryClient();
  const [showDialog, setShowDialog] = useState(false);
  const [novaTarefa, setNovaTarefa] = useState({
    titulo: '',
    descricao: '',
    prioridade: 'Média',
    data_vencimento: '',
    responsavel_id: '',
    setor: '',
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: async () => await base44.auth.me(),
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ['usuarios'],
    queryFn: async () => await base44.entities.User.list(),
  });

  const { data: tarefas = [], isLoading } = useQuery({
    queryKey: ['tarefas', tipoEntidade, entidadeId],
    queryFn: async () => {
      const result = await base44.entities.Tarefa.filter(
        { tipo_entidade: tipoEntidade, entidade_id: entidadeId },
        '-created_date'
      );
      return result || [];
    },
    enabled: !!entidadeId,
  });

  const criarTarefaMutation = useMutation({
    mutationFn: async (data) => await base44.entities.Tarefa.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tarefas'] });
      toast.success('Tarefa criada com sucesso!');
      setNovaTarefa({
        titulo: '',
        descricao: '',
        prioridade: 'Média',
        data_vencimento: '',
        responsavel_id: '',
        setor: '',
      });
      setShowDialog(false);
    },
    onError: () => toast.error('Erro ao criar tarefa'),
  });

  const atualizarTarefaMutation = useMutation({
    mutationFn: async ({ id, data }) => await base44.entities.Tarefa.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tarefas'] });
      toast.success('Tarefa atualizada!');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!novaTarefa.titulo.trim() || !novaTarefa.responsavel_id) {
      toast.error('Preencha título e responsável');
      return;
    }

    const responsavel = usuarios.find(u => u.id === novaTarefa.responsavel_id);
    criarTarefaMutation.mutate({
      ...novaTarefa,
      tipo_entidade: tipoEntidade || 'Geral',
      entidade_id: entidadeId,
      entidade_nome: entidadeNome,
      responsavel_nome: responsavel?.full_name || '',
      status: 'Pendente',
    });
  };

  const marcarConcluida = (tarefa) => {
    atualizarTarefaMutation.mutate({
      id: tarefa.id,
      data: {
        status: tarefa.status === 'Concluída' ? 'Pendente' : 'Concluída',
        data_conclusao: tarefa.status === 'Concluída' ? null : new Date().toISOString().split('T')[0],
      },
    });
  };

  const tarefasPendentes = tarefas.filter(t => t.status !== 'Concluída' && t.status !== 'Cancelada');
  const tarefasConcluidas = tarefas.filter(t => t.status === 'Concluída');

  if (isLoading) {
    return (
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
        <CardContent className="p-6">
          <p className="text-slate-400 text-center">Carregando tarefas...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
      <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-green-600" />
            Tarefas
            <Badge className="bg-blue-100 text-blue-700 ml-2">
              {tarefasPendentes.length} pendente{tarefasPendentes.length !== 1 ? 's' : ''}
            </Badge>
          </CardTitle>
          <Button
            onClick={() => setShowDialog(true)}
            size="sm"
            className="bg-green-600 hover:bg-green-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Tarefa
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-6">
          {tarefasPendentes.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3">Pendentes</h4>
              <div className="space-y-3">
                {tarefasPendentes.map((tarefa) => (
                  <div
                    key={tarefa.id}
                    className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:bg-white transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={tarefa.status === 'Concluída'}
                        onCheckedChange={() => marcarConcluida(tarefa)}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h5 className="font-bold text-slate-900">{tarefa.titulo}</h5>
                          <Badge className={prioridadeColors[tarefa.prioridade]}>
                            <Flag className="w-3 h-3 mr-1" />
                            {tarefa.prioridade}
                          </Badge>
                        </div>
                        {tarefa.descricao && (
                          <p className="text-sm text-slate-600 mb-2">{tarefa.descricao}</p>
                        )}
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          <div className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {tarefa.responsavel_nome}
                          </div>
                          {tarefa.data_vencimento && (
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatarDataSegura(tarefa.data_vencimento)}
                            </div>
                          )}
                          {tarefa.setor && (
                            <Badge variant="outline" className="text-xs">
                              {tarefa.setor}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tarefasConcluidas.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3">Concluídas</h4>
              <div className="space-y-3">
                {tarefasConcluidas.map((tarefa) => (
                  <div
                    key={tarefa.id}
                    className="p-4 bg-green-50 rounded-xl border border-green-200 opacity-70"
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={true}
                        onCheckedChange={() => marcarConcluida(tarefa)}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <h5 className="font-bold text-slate-900 line-through">{tarefa.titulo}</h5>
                        <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
                          <div className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {tarefa.responsavel_nome}
                          </div>
                          {tarefa.data_conclusao && (
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Concluída em {formatarDataSegura(tarefa.data_conclusao)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tarefas.length === 0 && (
            <div className="text-center py-12">
              <CheckSquare className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-400">Nenhuma tarefa criada ainda</p>
            </div>
          )}
        </div>
      </CardContent>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Nova Tarefa</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">
                Título da Tarefa
              </label>
              <Input
                value={novaTarefa.titulo}
                onChange={(e) => setNovaTarefa({ ...novaTarefa, titulo: e.target.value })}
                placeholder="Ex: Revisar contrato"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">
                Descrição
              </label>
              <Textarea
                value={novaTarefa.descricao}
                onChange={(e) => setNovaTarefa({ ...novaTarefa, descricao: e.target.value })}
                placeholder="Detalhes da tarefa..."
                className="min-h-20"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">
                  Responsável
                </label>
                <Select
                  value={novaTarefa.responsavel_id}
                  onValueChange={(value) => setNovaTarefa({ ...novaTarefa, responsavel_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {usuarios.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">
                  Prioridade
                </label>
                <Select
                  value={novaTarefa.prioridade}
                  onValueChange={(value) => setNovaTarefa({ ...novaTarefa, prioridade: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Baixa">Baixa</SelectItem>
                    <SelectItem value="Média">Média</SelectItem>
                    <SelectItem value="Alta">Alta</SelectItem>
                    <SelectItem value="Urgente">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">
                  Data de Vencimento
                </label>
                <Input
                  type="date"
                  value={novaTarefa.data_vencimento}
                  onChange={(e) => setNovaTarefa({ ...novaTarefa, data_vencimento: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">
                  Setor
                </label>
                <Select
                  value={novaTarefa.setor}
                  onValueChange={(value) => setNovaTarefa({ ...novaTarefa, setor: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CS">CS</SelectItem>
                    <SelectItem value="Cobrança">Cobrança</SelectItem>
                    <SelectItem value="Operacional">Operacional</SelectItem>
                    <SelectItem value="Crédito">Crédito</SelectItem>
                    <SelectItem value="Gestão">Gestão</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDialog(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={criarTarefaMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                {criarTarefaMutation.isPending ? 'Criando...' : 'Criar Tarefa'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}