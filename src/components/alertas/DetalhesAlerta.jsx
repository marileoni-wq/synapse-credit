import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Building2, User, Target, MessageSquare, CheckCircle, XCircle, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";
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

import NeurocienciaInsight from "./NeurocienciaInsight";

const prioridadeColors = {
  'Alta': 'bg-red-100 text-red-800 border-red-200',
  'Média': 'bg-amber-100 text-amber-800 border-amber-200',
  'Baixa': 'bg-blue-100 text-blue-800 border-blue-200',
};

export default function DetalhesAlerta({ alerta, onClose, onUpdate }) {
  const [observacoes, setObservacoes] = useState(alerta.observacoes || '');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const queryClient = useQueryClient();

  const atualizarAlertaMutation = useMutation({
    mutationFn: ({ status, obs }) => 
      base44.entities.Alerta.update(alerta.id, {
        status,
        observacoes: obs || observacoes,
        data_resolucao: status === 'Resolvido' ? new Date().toISOString() : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
      onUpdate();
      onClose();
      toast.success('Alerta atualizado com sucesso!');
    },
  });

  const excluirAlertaMutation = useMutation({
    mutationFn: () => base44.entities.Alerta.delete(alerta.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
      onUpdate();
      onClose();
      toast.success('Alerta excluído com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao excluir alerta');
    },
  });

  const handleIniciar = () => {
    atualizarAlertaMutation.mutate({ status: 'Em Andamento' });
  };

  const handleResolver = () => {
    if (!observacoes.trim()) {
      toast.error('Adicione observações sobre as ações tomadas antes de resolver o alerta');
      return;
    }
    atualizarAlertaMutation.mutate({ status: 'Resolvido', obs: observacoes });
  };

  const handleArquivar = () => {
    atualizarAlertaMutation.mutate({ status: 'Arquivado' });
  };

  const handleExcluir = () => {
    excluirAlertaMutation.mutate();
  };

  return (
    <>
      <Sheet open={true} onOpenChange={onClose}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader className="space-y-4 pb-6 border-b border-slate-200">
            <div className="flex items-start justify-between gap-3">
              <SheetTitle className="text-2xl font-bold text-slate-900">
                Detalhes do Alerta
              </SheetTitle>
              <div className="flex items-center gap-2">
                <Badge className={`${prioridadeColors[alerta.prioridade]} border`}>
                  {alerta.prioridade}
                </Badge>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowDeleteDialog(true)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline">{alerta.tipo}</Badge>
              <Badge variant="outline" className="text-xs text-slate-500">
                Criado em {format(new Date(alerta.created_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
              </Badge>
            </div>
          </SheetHeader>

          <div className="space-y-6 py-6">
            <div className="space-y-3">
              <Link
                to={`${createPageUrl('DetalhesCedente')}?id=${alerta.cedente_id}`}
                className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors border border-slate-200"
              >
                <Building2 className="w-5 h-5 text-slate-600" />
                <div>
                  <p className="text-xs text-slate-500">Cedente</p>
                  <p className="font-semibold text-slate-900">{alerta.cedente_nome}</p>
                </div>
              </Link>
              {alerta.sacado_id && (
                <Link
                  to={`${createPageUrl('DetalhesSacado')}?id=${alerta.sacado_id}`}
                  className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors border border-slate-200"
                >
                  <User className="w-5 h-5 text-slate-600" />
                  <div>
                    <p className="text-xs text-slate-500">Sacado</p>
                    <p className="font-semibold text-slate-900">{alerta.sacado_nome}</p>
                  </div>
                </Link>
              )}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-2 mb-2">
                <MessageSquare className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <h3 className="font-semibold text-blue-900 text-sm">Contexto</h3>
              </div>
              <p className="text-sm text-blue-800 leading-relaxed">{alerta.descricao}</p>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-2 mb-2">
                <Target className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                <h3 className="font-semibold text-green-900 text-sm">Ação Recomendada</h3>
              </div>
              <p className="text-sm text-green-800 leading-relaxed font-medium mb-2">
                {alerta.acao_sugerida}
              </p>
              {alerta.tipo_contato_sugerido && (
                <Badge className="bg-green-100 text-green-800 border-green-300 mt-2">
                  Tipo de contato: {alerta.tipo_contato_sugerido}
                </Badge>
              )}
            </div>

            <NeurocienciaInsight alertaId={alerta.id} cedenteId={alerta.cedente_id} />

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Observações / Ações Tomadas
              </label>
              <Textarea
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Registre aqui o que foi feito, conversas realizadas, decisões tomadas..."
                className="min-h-32"
              />
            </div>

            {alerta.data_resolucao && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <p className="text-xs text-slate-500">
                  Resolvido em {format(new Date(alerta.data_resolucao), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                </p>
              </div>
            )}
          </div>

          <SheetFooter className="border-t border-slate-200 pt-4 flex gap-2">
            {alerta.status === 'Novo' && (
              <Button
                onClick={handleIniciar}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
                disabled={atualizarAlertaMutation.isPending}
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Iniciar Tratamento
              </Button>
            )}
            {alerta.status === 'Em Andamento' && (
              <>
                <Button
                  onClick={handleResolver}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  disabled={atualizarAlertaMutation.isPending}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Resolver
                </Button>
                <Button
                  onClick={handleArquivar}
                  variant="outline"
                  disabled={atualizarAlertaMutation.isPending}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Arquivar
                </Button>
              </>
            )}
            {(alerta.status === 'Resolvido' || alerta.status === 'Arquivado') && (
              <Button onClick={onClose} variant="outline" className="flex-1">
                Fechar
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão do alerta</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este alerta? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleExcluir}
              className="bg-red-600 hover:bg-red-700"
            >
              Excluir Alerta
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}