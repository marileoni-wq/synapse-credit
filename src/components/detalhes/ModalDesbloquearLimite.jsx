import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertTriangle, Unlock } from "lucide-react";
import { toast } from "sonner";

export default function ModalDesbloquearLimite({ cedente, open, onClose, onSuccess }) {
  const queryClient = useQueryClient();
  const [observacao, setObservacao] = useState("");

  const desbloquearMutation = useMutation({
    mutationFn: async () => {
      // Atualizar cedente
      await base44.entities.Cedente.update(cedente.id, {
        limite_bloqueado: false,
        data_desbloqueio: new Date().toISOString(),
      });

      // Registrar interação de desbloqueio
      await base44.entities.Interacao.create({
        cedente_id: cedente.id,
        cedente_nome: cedente.nome,
        area_responsavel: "Crédito",
        tipos_interacao: ["Ajuste operacional", "Reajuste de condição"],
        clima: "Neutro",
        resultados: ["Resolvido no primeiro contato"],
        observacao: `Limite desbloqueado manualmente. Motivo: ${observacao || "Análise de crédito aprovada"}`,
        peso_atrito: 0,
        e_critica: false,
        e_positiva: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cedente"] });
      queryClient.invalidateQueries({ queryKey: ["cedentes"] });
      toast.success("Limite desbloqueado com sucesso!");
      if (onSuccess) onSuccess();
      onClose();
    },
    onError: (error) => {
      toast.error("Erro ao desbloquear limite: " + error.message);
    },
  });

  const handleDesbloquear = () => {
    if (!observacao.trim()) {
      toast.error("Por favor, informe o motivo do desbloqueio");
      return;
    }
    desbloquearMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Unlock className="w-5 h-5 text-orange-600" />
            Desbloquear Limite de Crédito
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-orange-900 mb-1">
                  Cedente: {cedente.nome}
                </p>
                <p className="text-sm text-orange-800">
                  Limite atual: R$ {(cedente.limite_credito / 1000).toFixed(0)}k
                </p>
                <p className="text-sm text-orange-800">
                  Valor em aberto: R$ {((cedente.valor_em_aberto || 0) / 1000).toFixed(0)}k
                </p>
                <p className="text-sm text-orange-800">
                  Utilização: {(cedente.percentual_limite_utilizado || 0).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2">
              Motivo do Desbloqueio *
            </Label>
            <Textarea
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Descreva a análise realizada e o motivo da aprovação do desbloqueio..."
              rows={4}
              className="resize-none"
            />
            <p className="text-xs text-slate-500 mt-2">
              Esta ação será registrada como interação na timeline do cedente
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={handleDesbloquear}
            disabled={desbloquearMutation.isPending}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {desbloquearMutation.isPending ? "Desbloqueando..." : "Confirmar Desbloqueio"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}