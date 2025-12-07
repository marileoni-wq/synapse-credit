import React, { useState } from 'react';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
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
import InputCNPJ from "@/components/ui/InputCNPJ";
import InputValor from "@/components/ui/InputValor";
import { formatarTelefone } from "@/components/utils/formatters";

export default function EditarCedenteModal({ cedente, onClose, onSuccess }) {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState(cedente?.nome || '');
  const [documento, setDocumento] = useState(cedente?.documento || '');
  const [limiteCredito, setLimiteCredito] = useState(cedente?.limite_credito || 0);
  const [faturamentoMensal, setFaturamentoMensal] = useState(cedente?.faturamento_mensal || 0);
  const [emailContato, setEmailContato] = useState(cedente?.email_contato || '');
  const [telefoneContato, setTelefoneContato] = useState(cedente?.telefone_contato || '');
  const [telefoneContato2, setTelefoneContato2] = useState(cedente?.telefone_contato_2 || '');
  const [gestorResponsavel, setGestorResponsavel] = useState(cedente?.gestor_responsavel || '');
  const [arquetipo, setArquetipo] = useState(cedente?.arquetipo_sugerido || '');
  const [status, setStatus] = useState(cedente?.status_atividade || '');

  const atualizarMutation = useMutation({
    mutationFn: async (data) => {
      await base44.entities.Cedente.update(cedente.id, data);
      
      // Se limite mudou, recalcular health via engines
      if (data.limite_credito !== cedente.limite_credito) {
        await base44.functions.invoke('metricsEngine', {
          evento: 'recalcular_manual',
          entidade_tipo: 'cedente',
          entidade_id: cedente.id
        });
        await base44.functions.invoke('healthEngine', {
          tipo: 'cedente',
          entidade_id: cedente.id
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['cedente', cedente.id] });
      toast.success('Cedente atualizado com sucesso!');
      if (onSuccess) onSuccess();
      onClose();
    },
    onError: () => {
      toast.error('Erro ao atualizar cedente');
    },
  });

  const handleSalvar = () => {
    if (!nome) {
      toast.error('Nome é obrigatório');
      return;
    }

    // Recalcular percentual de limite utilizado
    const novoPercUtilizado = limiteCredito > 0 
      ? ((cedente.valor_em_aberto || 0) / limiteCredito) * 100 
      : 0;

    atualizarMutation.mutate({
      nome,
      documento,
      limite_credito: limiteCredito,
      faturamento_mensal: faturamentoMensal,
      percentual_limite_utilizado: novoPercUtilizado,
      email_contato: emailContato || null,
      telefone_contato: telefoneContato.replace(/\D/g, '') || null,
      telefone_contato_2: telefoneContato2.replace(/\D/g, '') || null,
      gestor_responsavel: gestorResponsavel || null,
      arquetipo_sugerido: arquetipo,
      status_atividade: status,
    });
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Cedente: {cedente?.nome}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2">
              Nome
            </Label>
            <Input value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>

          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2">
              CNPJ / CPF
            </Label>
            <InputCNPJ value={documento} onChange={setDocumento} />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2">
                Limite de Crédito
              </Label>
              <InputValor value={limiteCredito} onChange={setLimiteCredito} />
              <p className="text-xs text-slate-500 mt-1">
                Valor em aberto: R$ {((cedente?.valor_em_aberto || 0) / 1000).toFixed(1)}k
                {limiteCredito > 0 && ` • Utilizado: ${(((cedente?.valor_em_aberto || 0) / limiteCredito) * 100).toFixed(1)}%`}
              </p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2">
                Faturamento Mensal
              </Label>
              <InputValor value={faturamentoMensal} onChange={setFaturamentoMensal} />
              <p className="text-xs text-slate-500 mt-1">
                Faturamento médio mensal do cedente
              </p>
            </div>
          </div>

          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2">
              E-mail de Contato
            </Label>
            <Input 
              type="email" 
              value={emailContato} 
              onChange={(e) => setEmailContato(e.target.value)} 
              placeholder="contato@empresa.com"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2">
                Telefone Principal
              </Label>
              <Input 
                value={telefoneContato} 
                onChange={(e) => setTelefoneContato(formatarTelefone(e.target.value))} 
                placeholder="(00) 00000-0000"
                maxLength={15}
              />
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2">
                Telefone Alternativo
              </Label>
              <Input 
                value={telefoneContato2} 
                onChange={(e) => setTelefoneContato2(formatarTelefone(e.target.value))} 
                placeholder="(00) 00000-0000"
                maxLength={15}
              />
            </div>
          </div>

          <div>
            <Label className="text-sm font-semibold text-slate-700 mb-2">
              Gestor Responsável
            </Label>
            <Input 
              value={gestorResponsavel} 
              onChange={(e) => setGestorResponsavel(e.target.value)} 
              placeholder="Nome do gerente comercial"
            />
          </div>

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