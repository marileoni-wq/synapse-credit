import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import InputCNPJ from "@/components/ui/InputCNPJ";
import { formatarTelefone } from "@/components/utils/formatters";

export default function CadastrarSacadoModal({ open, onClose, cedenteId, cedente Nome, onSacadoCreated }) {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState('');
  const [documento, setDocumento] = useState('');
  const [emailContato, setEmailContato] = useState('');
  const [telefoneContato, setTelefoneContato] = useState('');

  const criarSacadoMutation = useMutation({
    mutationFn: (data) => base44.entities.Sacado.create(data),
    onSuccess: (novosacado) => {
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      toast.success('Sacado cadastrado com sucesso!');
      if (onSacadoCreated) {
        onSacadoCreated(novosacado);
      }
      handleClose();
    },
    onError: () => {
      toast.error('Erro ao cadastrar sacado');
    },
  });

  const handleClose = () => {
    setNome('');
    setDocumento('');
    setEmailContato('');
    setTelefoneContato('');
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!nome) {
      toast.error('Nome do sacado é obrigatório');
      return;
    }

    criarSacadoMutation.mutate({
      nome,
      documento: documento || null,
      cedente_id: cedenteId,
      cedente_nome: cedenteNome,
      email_contato: emailContato || null,
      telefone_contato: telefoneContato.replace(/\D/g, '') || null,
      quantidade_titulos_total: 0,
      quantidade_titulos_periodo: 0,
      titulos_aberto_atrasados: 0,
      titulos_pagos_com_atraso: 0,
      soma_duvidas: 0,
      soma_conflitos: 0,
      soma_interacoes: 0,
      percentual_titulos_duvida: 0,
      percentual_conflituosos: 0,
      percentual_problematicos: 0,
      interacoes_por_titulo: 0,
      percentual_titulos_digitais: 0,
      score_digital: 0,
      flag_digital_suave_ok: false,
      indice_atrito: 0,
      score_interacoes: 0,
      engajamento: 'Baixo',
      categoria_relacionamento: null,
      flag_critico: false,
      flag_atencao: true,
      flag_saudavel: false,
      valor_em_aberto: 0,
      media_interacao_ponderada: 0
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            Cadastrar Novo Sacado
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              <strong>Cedente:</strong> {cedenteNome}
            </p>
          </div>

          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
              Nome do Sacado
              <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
            </Label>
            <Input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nome ou razão social"
              required
            />
          </div>

          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2">CNPJ / CPF</Label>
            <InputCNPJ value={documento} onChange={setDocumento} />
          </div>

          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2">E-mail de Contato</Label>
            <Input
              type="email"
              value={emailContato}
              onChange={(e) => setEmailContato(e.target.value)}
              placeholder="contato@empresa.com"
            />
          </div>

          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2">Telefone</Label>
            <Input
              value={telefoneContato}
              onChange={(e) => setTelefoneContato(formatarTelefone(e.target.value))}
              placeholder="(00) 00000-0000"
              maxLength={15}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleClose} className="flex-1">
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={criarSacadoMutation.isPending}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              {criarSacadoMutation.isPending ? 'Salvando...' : 'Cadastrar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}