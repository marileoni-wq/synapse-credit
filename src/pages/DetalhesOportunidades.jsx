import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createPageUrl } from "@/utils";
import { ArrowLeft, TrendingUp, Calendar, DollarSign, User, Building2, CheckCircle, Eye, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { formatarValor } from "@/components/utils/formatters";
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

const prioridadeColors = {
  'Alta': 'bg-red-500 text-white shadow-red-500/20',
  'Média': 'bg-amber-500 text-white shadow-amber-500/20',
  'Baixa': 'bg-blue-500 text-white shadow-blue-500/20',
};

const statusColors = {
  'Nova': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Em análise': 'bg-blue-100 text-blue-800 border-blue-200',
  'Proposta enviada': 'bg-purple-100 text-purple-800 border-purple-200',
  'Contato realizado': 'bg-cyan-100 text-cyan-800 border-cyan-200',
  'Convertida': 'bg-green-100 text-green-800 border-green-200',
  'Arquivada': 'bg-slate-100 text-slate-800 border-slate-200',
};

export default function DetalhesOportunidades() {
  const urlParams = new URLSearchParams(window.location.search);
  const cedenteId = urlParams.get('cedente_id');
  const queryClient = useQueryClient();

  const [expandedId, setExpandedId] = useState(null);
  const [oportunidadeExcluindo, setOportunidadeExcluindo] = useState(null);

  const { data: oportunidades = [], isLoading } = useQuery({
    queryKey: ['oportunidades', cedenteId],
    queryFn: () => base44.entities.Oportunidade.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId,
  });

  const { data: cedente } = useQuery({
    queryKey: ['cedente', cedenteId],
    queryFn: async () => {
      const cedentes = await base44.entities.Cedente.list();
      return cedentes.find(c => c.id === cedenteId);
    },
    enabled: !!cedenteId,
  });

  const atualizarOportunidadeMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Oportunidade.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['oportunidades', cedenteId] });
      toast.success('Oportunidade atualizada!');
    },
    onError: () => {
      toast.error('Erro ao atualizar oportunidade');
    },
  });

  const excluirOportunidadeMutation = useMutation({
    mutationFn: (id) => base44.entities.Oportunidade.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['oportunidades', cedenteId] });
      queryClient.invalidateQueries({ queryKey: ['oportunidades'] });
      toast.success('Oportunidade excluída com sucesso!');
      setOportunidadeExcluindo(null);
    },
    onError: () => {
      toast.error('Erro ao excluir oportunidade');
      setOportunidadeExcluindo(null);
    },
  });

  const handleStatusChange = (oportunidadeId, novoStatus) => {
    atualizarOportunidadeMutation.mutate({
      id: oportunidadeId,
      data: { status: novoStatus, data_ultima_atualizacao: new Date().toISOString().split('T')[0] },
    });
  };

  const handleObservacoesChange = (oportunidadeId, observacoes) => {
    atualizarOportunidadeMutation.mutate({
      id: oportunidadeId,
      data: { observacoes_usuario: observacoes },
    });
  };

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  if (isLoading) {
    return (
      <div className="p-8 bg-slate-50 min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Carregando oportunidades...</p>
      </div>
    );
  }

  if (!cedente) {
    return (
      <div className="p-8 bg-slate-50 min-h-screen">
        <p className="text-slate-400">Cedente não encontrado</p>
      </div>
    );
  }

  const valorTotalPotencial = oportunidades.reduce((sum, o) => sum + (o.valor_potencial || 0), 0);
  const oportunidadesAlta = oportunidades.filter(o => o.prioridade === 'Alta').length;
  const oportunidadesNovas = oportunidades.filter(o => o.status === 'Nova').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center gap-4">
            <Link to={createPageUrl('OportunidadesOP')}>
              <Button variant="outline" size="icon">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{cedente.nome}</h1>
              <p className="text-slate-600 mt-1">Oportunidades comerciais da carteira</p>
            </div>
          </div>

          {/* Info do Cedente */}
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">Resumo do Cedente</CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="grid md:grid-cols-4 gap-4">
                <div className="flex items-center gap-3">
                  <Building2 className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500">Segmento</p>
                    <p className="font-medium text-slate-900">{cedente.segmento_cedente || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500">Limite</p>
                    <p className="font-medium text-slate-900">{formatarValor(cedente.limite_credito || 0)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500">Em Aberto</p>
                    <p className="font-medium text-slate-900">{formatarValor(cedente.valor_em_aberto || 0)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500">% Utilizado</p>
                    <p className="font-medium text-slate-900">{(cedente.percentual_limite_utilizado || 0).toFixed(0)}%</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* KPIs das Oportunidades */}
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-medium">Total de Oportunidades</p>
                    <p className="text-4xl font-bold mt-1">{oportunidades.length}</p>
                  </div>
                  <TrendingUp className="w-12 h-12 text-white opacity-30" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-emerald-100 text-sm font-medium">Valor Potencial</p>
                    <p className="text-3xl font-bold mt-1">{formatarValor(valorTotalPotencial)}</p>
                  </div>
                  <DollarSign className="w-12 h-12 text-white opacity-30" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100 text-sm font-medium">Alta Prioridade</p>
                    <p className="text-4xl font-bold mt-1">{oportunidadesAlta}</p>
                  </div>
                  <CheckCircle className="w-12 h-12 text-white opacity-30" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Lista de Oportunidades */}
          <div className="space-y-5">
            {oportunidades.length > 0 ? (
              oportunidades.map((oportunidade) => (
                <Card key={oportunidade.id} className="bg-white border-slate-200 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-bold text-slate-900 text-lg">{oportunidade.titulo_curto}</h3>
                          <Badge className={`${prioridadeColors[oportunidade.prioridade]} border-0 shadow-lg px-3 py-1`}>
                            {oportunidade.prioridade}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 flex-wrap text-sm text-slate-600">
                          {oportunidade.sacado_nome && (
                            <div className="flex items-center gap-1">
                              <User className="w-4 h-4" />
                              {oportunidade.sacado_nome}
                            </div>
                          )}
                          {oportunidade.periodo_relevante && (
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {oportunidade.periodo_relevante}
                            </div>
                          )}
                          {oportunidade.data_vencimento_mais_proxima && (
                            <div className="flex items-center gap-1 font-semibold text-blue-700">
                              <Calendar className="w-4 h-4" />
                              Vencimento: {new Date(oportunidade.data_vencimento_mais_proxima + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <DollarSign className="w-4 h-4" />
                            {formatarValor(oportunidade.valor_potencial || 0)}
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {oportunidade.tipo_operacao}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Select
                          value={oportunidade.status}
                          onValueChange={(valor) => handleStatusChange(oportunidade.id, valor)}
                        >
                          <SelectTrigger className="w-48">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Nova">Nova</SelectItem>
                            <SelectItem value="Em análise">Em análise</SelectItem>
                            <SelectItem value="Proposta enviada">Proposta enviada</SelectItem>
                            <SelectItem value="Contato realizado">Contato realizado</SelectItem>
                            <SelectItem value="Convertida">Convertida</SelectItem>
                            <SelectItem value="Arquivada">Arquivada</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setOportunidadeExcluindo(oportunidade)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => toggleExpand(oportunidade.id)}
                        >
                          {expandedId === oportunidade.id ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {expandedId === oportunidade.id && (
                      <div className="mt-6 pt-6 border-t border-slate-200 space-y-4">
                        {oportunidade.insight_ia && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                              <Eye className="w-4 h-4" />
                              Insight da IA
                            </h4>
                            <p className="text-blue-800 text-sm whitespace-pre-line">{oportunidade.insight_ia}</p>
                          </div>
                        )}

                        {oportunidade.timing_abordagem && (
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                            <h4 className="font-semibold text-amber-900 mb-2">Timing de Abordagem</h4>
                            <p className="text-amber-800 text-sm">{oportunidade.timing_abordagem}</p>
                          </div>
                        )}

                        {oportunidade.justificativa && (
                          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                            <h4 className="font-semibold text-slate-900 mb-2">Justificativa</h4>
                            <p className="text-slate-700 text-sm whitespace-pre-line">{oportunidade.justificativa}</p>
                          </div>
                        )}

                        <div>
                          <h4 className="font-semibold text-slate-900 mb-2">Observações do Usuário</h4>
                          <Textarea
                            value={oportunidade.observacoes_usuario || ''}
                            onChange={(e) => handleObservacoesChange(oportunidade.id, e.target.value)}
                            placeholder="Adicione observações sobre esta oportunidade..."
                            className="min-h-24"
                          />
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="bg-white border-slate-200">
                <CardContent className="py-20">
                  <div className="text-center">
                    <TrendingUp className="w-20 h-20 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-400 text-lg">
                      Nenhuma oportunidade registrada para este cedente
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={!!oportunidadeExcluindo} onOpenChange={() => setOportunidadeExcluindo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir a oportunidade <strong>{oportunidadeExcluindo?.titulo_curto}</strong>?
              <br /><br />
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => excluirOportunidadeMutation.mutate(oportunidadeExcluindo.id)}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirOportunidadeMutation.isPending}
            >
              {excluirOportunidadeMutation.isPending ? 'Excluindo...' : 'Excluir Oportunidade'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}