import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  MessageSquare, 
  Plus, 
  FileText, 
  Clock, 
  Eye,
  AlertCircle,
  Phone,
  Mail,
  Handshake
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

const tipoIcons = {
  'Nota Geral': MessageSquare,
  'Observação Importante': AlertCircle,
  'Reunião': Clock,
  'Ligação': Phone,
  'Email': Mail,
  'Acordo': Handshake,
  'Alerta': AlertCircle,
};

const tipoColors = {
  'Nota Geral': 'bg-slate-100 text-slate-700',
  'Observação Importante': 'bg-amber-100 text-amber-700',
  'Reunião': 'bg-blue-100 text-blue-700',
  'Ligação': 'bg-purple-100 text-purple-700',
  'Email': 'bg-cyan-100 text-cyan-700',
  'Acordo': 'bg-green-100 text-green-700',
  'Alerta': 'bg-red-100 text-red-700',
};

const formatarDataSegura = (data) => {
  if (!data) return 'Data não disponível';
  try {
    const dataObj = new Date(data);
    if (isNaN(dataObj.getTime())) return 'Data inválida';
    return format(dataObj, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  } catch {
    return 'Data inválida';
  }
};

export default function NotasTimeline({ tipoEntidade, entidadeId, entidadeNome }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [novaNota, setNovaNota] = useState({
    conteudo: '',
    tipo_nota: 'Nota Geral',
    visibilidade: 'Todos',
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: async () => await base44.auth.me(),
  });

  const { data: notas = [], isLoading } = useQuery({
    queryKey: ['notas', tipoEntidade, entidadeId],
    queryFn: async () => {
      const result = await base44.entities.Nota.filter(
        { tipo_entidade: tipoEntidade, entidade_id: entidadeId },
        '-created_date'
      );
      return result || [];
    },
    enabled: !!entidadeId,
  });

  const criarNotaMutation = useMutation({
    mutationFn: async (data) => await base44.entities.Nota.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notas'] });
      toast.success('Nota adicionada com sucesso!');
      setNovaNota({ conteudo: '', tipo_nota: 'Nota Geral', visibilidade: 'Todos' });
      setShowForm(false);
    },
    onError: () => toast.error('Erro ao adicionar nota'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!novaNota.conteudo.trim()) {
      toast.error('Digite o conteúdo da nota');
      return;
    }

    criarNotaMutation.mutate({
      ...novaNota,
      tipo_entidade: tipoEntidade,
      entidade_id: entidadeId,
      entidade_nome: entidadeNome,
    });
  };

  const podeVer = (nota) => {
    if (!user) return false;
    if (nota.visibilidade === 'Todos') return true;
    if (nota.visibilidade === 'Apenas Admin' && user.is_admin) return true;
    if (nota.visibilidade === user.setor) return true;
    return nota.created_by === user.email;
  };

  const notasVisiveis = notas.filter(podeVer);

  if (isLoading) {
    return (
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
        <CardContent className="p-6">
          <p className="text-slate-400 text-center">Carregando notas...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
      <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-600" />
            Notas e Comentários
          </CardTitle>
          <Button
            onClick={() => setShowForm(!showForm)}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Nota
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        {showForm && (
          <form onSubmit={handleSubmit} className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div className="space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                <Select
                  value={novaNota.tipo_nota}
                  onValueChange={(value) => setNovaNota({ ...novaNota, tipo_nota: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Tipo de nota" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Nota Geral">Nota Geral</SelectItem>
                    <SelectItem value="Observação Importante">Observação Importante</SelectItem>
                    <SelectItem value="Reunião">Reunião</SelectItem>
                    <SelectItem value="Ligação">Ligação</SelectItem>
                    <SelectItem value="Email">Email</SelectItem>
                    <SelectItem value="Acordo">Acordo</SelectItem>
                    <SelectItem value="Alerta">Alerta</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={novaNota.visibilidade}
                  onValueChange={(value) => setNovaNota({ ...novaNota, visibilidade: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Visibilidade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Todos">Todos</SelectItem>
                    <SelectItem value="Apenas Admin">Apenas Admin</SelectItem>
                    <SelectItem value="CS">Apenas CS</SelectItem>
                    <SelectItem value="Cobrança">Apenas Cobrança</SelectItem>
                    <SelectItem value="Operacional">Apenas Operacional</SelectItem>
                    <SelectItem value="Crédito">Apenas Crédito</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Textarea
                placeholder="Digite sua nota ou comentário..."
                value={novaNota.conteudo}
                onChange={(e) => setNovaNota({ ...novaNota, conteudo: e.target.value })}
                className="min-h-24"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowForm(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={criarNotaMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {criarNotaMutation.isPending ? 'Salvando...' : 'Salvar Nota'}
                </Button>
              </div>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {notasVisiveis.length > 0 ? (
            notasVisiveis.map((nota) => {
              const Icon = tipoIcons[nota.tipo_nota] || MessageSquare;
              return (
                <div
                  key={nota.id}
                  className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:bg-white transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-lg ${tipoColors[nota.tipo_nota]} flex items-center justify-center flex-shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={tipoColors[nota.tipo_nota]}>
                            {nota.tipo_nota}
                          </Badge>
                          {nota.visibilidade !== 'Todos' && (
                            <Badge variant="outline" className="text-xs">
                              <Eye className="w-3 h-3 mr-1" />
                              {nota.visibilidade}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 flex-shrink-0">
                          {formatarDataSegura(nota.created_date)}
                        </p>
                      </div>
                      <p className="text-slate-700 whitespace-pre-wrap">{nota.conteudo}</p>
                      <p className="text-xs text-slate-500 mt-2">
                        Por: {nota.created_by}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-400">Nenhuma nota registrada ainda</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}