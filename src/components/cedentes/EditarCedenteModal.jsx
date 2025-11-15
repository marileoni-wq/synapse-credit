import React, { useState } from 'react';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export default function EditarCedenteModal({ cedente, open, onClose }) {
  const queryClient = useQueryClient();
  const [arquetipo, setArquetipo] = useState(cedente?.arquetipo_sugerido || '');
  const [status, setStatus] = useState(cedente?.status_atividade || '');

  const atualizarMutation = useMutation({
    mutationFn: (data) => base44.entities.Cedente.update(cedente.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      toast.success('Cedente atualizado com sucesso!');
      onClose();
    },
    onError: () => {
      toast.error('Erro ao atualizar cedente');
    },
  });

  const handleSalvar = () => {
    atualizarMutation.mutate({
      arquetipo_sugerido: arquetipo,
      status_atividade: status,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar {cedente?.nome}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2">
              Arquétipo de Relacionamento
            </Label>
            <Select value={arquetipo} onValueChange={setArquetipo}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Expansão Estruturada">Expansão Estruturada</SelectItem>
                <SelectItem value="Conservador Consistente">Conservador Consistente</SelectItem>
                <SelectItem value="Sensível a Condições">Sensível a Condições</SelectItem>
                <SelectItem value="Transacional de Baixo Engajamento">Transacional de Baixo Engajamento</SelectItem>
                <SelectItem value="Crítico em Ajuste">Crítico em Ajuste</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2">
              Status de Atividade
            </Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Ativo">Ativo</SelectItem>
                <SelectItem value="Inativo">Inativo</SelectItem>
                <SelectItem value="Em Reativação">Em Reativação</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSalvar}
            disabled={atualizarMutation.isPending}
          >
            {atualizarMutation.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}