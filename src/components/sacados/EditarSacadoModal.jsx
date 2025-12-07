import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import InputCNPJ from "@/components/ui/InputCNPJ";

export default function EditarSacadoModal({ sacado, onClose, onSuccess }) {
  const queryClient = useQueryClient();
  
  const [nome, setNome] = useState(sacado?.nome || '');
  const [razaoSocial, setRazaoSocial] = useState(sacado?.razao_social || '');
  const [documento, setDocumento] = useState(sacado?.documento || '');
  const [emailContato, setEmailContato] = useState(sacado?.email_contato || '');
  const [telefoneContato, setTelefoneContato] = useState(sacado?.telefone_contato || '');
  const [telefoneContato2, setTelefoneContato2] = useState(sacado?.telefone_contato_2 || '');
  const [enderecoLogradouro, setEnderecoLogradouro] = useState(sacado?.endereco_logradouro || '');
  const [enderecoNumero, setEnderecoNumero] = useState(sacado?.endereco_numero || '');
  const [enderecoComplemento, setEnderecoComplemento] = useState(sacado?.endereco_complemento || '');
  const [enderecoBairro, setEnderecoBairro] = useState(sacado?.endereco_bairro || '');
  const [enderecoCidade, setEnderecoCidade] = useState(sacado?.endereco_cidade || '');
  const [enderecoUf, setEnderecoUf] = useState(sacado?.endereco_uf || '');
  const [enderecoCep, setEnderecoCep] = useState(sacado?.endereco_cep || '');

  const editarMutation = useMutation({
    mutationFn: async (data) => {
      await base44.entities.Sacado.update(sacado.id, data);
      
      // Recalcular health após edição via engines
      await base44.functions.invoke('healthEngine', {
        tipo: 'sacado',
        entidade_id: sacado.id
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sacado'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      toast.success('Sacado atualizado com sucesso!');
      if (onSuccess) onSuccess();
      onClose();
    },
    onError: () => {
      toast.error('Erro ao atualizar sacado');
    },
  });

  const handleSalvar = () => {
    if (!nome) {
      toast.error('Nome é obrigatório');
      return;
    }

    editarMutation.mutate({
      nome,
      razao_social: razaoSocial || null,
      documento: documento || null,
      email_contato: emailContato || null,
      telefone_contato: telefoneContato || null,
      telefone_contato_2: telefoneContato2 || null,
      endereco_logradouro: enderecoLogradouro || null,
      endereco_numero: enderecoNumero || null,
      endereco_complemento: enderecoComplemento || null,
      endereco_bairro: enderecoBairro || null,
      endereco_cidade: enderecoCidade || null,
      endereco_uf: enderecoUf || null,
      endereco_cep: enderecoCep || null,
    });
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Informações do Sacado</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Nome do Sacado</Label>
              <Input value={nome} onChange={(e) => setNome(e.target.value)} />
            </div>
            <div>
              <Label>Razão Social</Label>
              <Input value={razaoSocial} onChange={(e) => setRazaoSocial(e.target.value)} />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>CNPJ/CPF</Label>
              <InputCNPJ value={documento} onChange={setDocumento} />
            </div>
            <div>
              <Label>E-mail</Label>
              <Input type="email" value={emailContato} onChange={(e) => setEmailContato(e.target.value)} />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Telefone</Label>
              <Input value={telefoneContato} onChange={(e) => setTelefoneContato(e.target.value)} placeholder="(00) 00000-0000" />
            </div>
            <div>
              <Label>Telefone 2</Label>
              <Input value={telefoneContato2} onChange={(e) => setTelefoneContato2(e.target.value)} placeholder="(00) 00000-0000" />
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-semibold text-sm text-slate-700 mb-3">Endereço</h4>
            <div className="grid md:grid-cols-4 gap-4">
              <div className="col-span-2">
                <Label className="text-sm">Logradouro</Label>
                <Input value={enderecoLogradouro} onChange={(e) => setEnderecoLogradouro(e.target.value)} />
              </div>
              <div>
                <Label className="text-sm">Número</Label>
                <Input value={enderecoNumero} onChange={(e) => setEnderecoNumero(e.target.value)} />
              </div>
              <div>
                <Label className="text-sm">Complemento</Label>
                <Input value={enderecoComplemento} onChange={(e) => setEnderecoComplemento(e.target.value)} />
              </div>
              <div>
                <Label className="text-sm">Bairro</Label>
                <Input value={enderecoBairro} onChange={(e) => setEnderecoBairro(e.target.value)} />
              </div>
              <div>
                <Label className="text-sm">Cidade</Label>
                <Input value={enderecoCidade} onChange={(e) => setEnderecoCidade(e.target.value)} />
              </div>
              <div>
                <Label className="text-sm">UF</Label>
                <Input value={enderecoUf} onChange={(e) => setEnderecoUf(e.target.value)} maxLength={2} />
              </div>
              <div>
                <Label className="text-sm">CEP</Label>
                <Input value={enderecoCep} onChange={(e) => setEnderecoCep(e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancelar</Button>
          <Button onClick={handleSalvar} disabled={editarMutation.isPending} className="flex-1 bg-purple-600 hover:bg-purple-700">
            {editarMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}