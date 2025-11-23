import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function EditarInteracaoModal({ interacao, open, onClose }) {
  const queryClient = useQueryClient();
  const [observacao, setObservacao] = useState(interacao?.observacao || "");
  const [clima, setClima] = useState(interacao?.clima || "Suave");
  const [area, setArea] = useState(interacao?.area_responsavel || "CS");

  useEffect(() => {
    if (interacao) {
      setObservacao(interacao.observacao || "");
      setClima(interacao.clima || "Suave");
      setArea(interacao.area_responsavel || "CS");
    }
  }, [interacao]);

  const atualizarInteracaoMutation = useMutation({
    mutationFn: async (dados) => {
      return await base44.entities.Interacao.update(interacao.id, dados);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["interacoes"] });
      queryClient.invalidateQueries({ queryKey: ["cedentes"] });
      queryClient.invalidateQueries({ queryKey: ["sacados"] });
      toast.success("Interação atualizada com sucesso!");
      onClose();
    },
    onError: (error) => {
      toast.error("Erro ao atualizar interação");
    },
  });

  const handleSalvar = () => {
    if (!observacao.trim()) {
      toast.error("A observação não pode estar vazia");
      return;
    }

    // Recalcular peso_atrito baseado no clima
    let peso_atrito = interacao.peso_atrito || 0;
    if (clima === "Crítico") peso_atrito = Math.max(peso_atrito, 8);
    else if (clima === "Tenso") peso_atrito = Math.max(peso_atrito, 5);
    else if (clima === "Neutro") peso_atrito = Math.max(peso_atrito, 2);
    else peso_atrito = 0;

    atualizarInteracaoMutation.mutate({
      observacao,
      clima,
      area_responsavel: area,
      peso_atrito,
      e_critica: clima === "Crítico",
      e_positiva: clima === "Suave",
    });
  };

  if (!interacao) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar Interação</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label className="text-sm font-medium text-slate-700 mb-2">
              Cedente
            </Label>
            <p className="text-slate-900 font-semibold">{interacao.cedente_nome}</p>
          </div>

          {interacao.sacado_nome && (
            <div>
              <Label className="text-sm font-medium text-slate-700 mb-2">
                Sacado
              </Label>
              <p className="text-slate-900 font-semibold">{interacao.sacado_nome}</p>
            </div>
          )}

          <div>
            <Label className="text-sm font-medium text-slate-700 mb-2">
              Área Responsável
            </Label>
            <Select value={area} onValueChange={setArea}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CS">CS</SelectItem>
                <SelectItem value="Cobrança">Cobrança</SelectItem>
                <SelectItem value="Operacional">Operacional</SelectItem>
                <SelectItem value="Crédito">Crédito</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-sm font-medium text-slate-700 mb-2">
              Clima da Interação
            </Label>
            <Select value={clima} onValueChange={setClima}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Suave">Suave</SelectItem>
                <SelectItem value="Neutro">Neutro</SelectItem>
                <SelectItem value="Tenso">Tenso</SelectItem>
                <SelectItem value="Crítico">Crítico</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-sm font-medium text-slate-700 mb-2">
              Observações
            </Label>
            <Textarea
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              className="min-h-32"
              placeholder="Descreva os detalhes da interação..."
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={handleSalvar}
            disabled={atualizarInteracaoMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {atualizarInteracaoMutation.isPending ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}