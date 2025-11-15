import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, Building2 } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function CadastrarCedente() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [nome, setNome] = useState('');
  const [documento, setDocumento] = useState('');
  const [emailContato, setEmailContato] = useState('');
  const [telefoneContato, setTelefoneContato] = useState('');
  const [gestorResponsavel, setGestorResponsavel] = useState('');
  const [arquetipoSugerido, setArquetipoSugerido] = useState('Conservador Consistente');
  const [statusAtividade, setStatusAtividade] = useState('Ativo');

  const criarCedenteMutation = useMutation({
    mutationFn: (data) => base44.entities.Cedente.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      toast.success('Cedente cadastrado com sucesso!');
      navigate(createPageUrl('Cedentes'));
    },
    onError: () => {
      toast.error('Erro ao cadastrar cedente');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!nome || !documento) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    criarCedenteMutation.mutate({
      nome,
      documento,
      email_contato: emailContato || null,
      telefone_contato: telefoneContato || null,
      gestor_responsavel: gestorResponsavel || null,
      arquetipo_sugerido: arquetipoSugerido,
      status_atividade: statusAtividade,
      health_cedente: 'Saudável',
      quantidade_sacados: 0,
      sacados_criticos: 0,
      sacados_atencao: 0,
      sacados_saudaveis: 0,
      percentual_sacados_criticos: 0,
      percentual_sacados_atencao: 0,
      percentual_sacados_saudaveis: 0,
      media_indice_atrito: 0,
      media_percentual_problematicos: 0,
      valor_em_aberto: 0,
      conflitos_totais: 0,
      interacoes_totais: 0,
    });
  };

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(createPageUrl('Cedentes'))}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Cadastrar Cedente</h1>
              <p className="text-slate-600 mt-1">Adicionar novo cedente à carteira</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                Dados Básicos
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    Nome / Razão Social
                    <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                  </Label>
                  <Input
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Nome do cedente"
                  />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    CNPJ / CPF
                    <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                  </Label>
                  <Input
                    value={documento}
                    onChange={(e) => setDocumento(e.target.value)}
                    placeholder="00.000.000/0000-00"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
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
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">
                    Telefone de Contato
                  </Label>
                  <Input
                    value={telefoneContato}
                    onChange={(e) => setTelefoneContato(e.target.value)}
                    placeholder="(00) 00000-0000"
                  />
                </div>
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">
                  Gestor Responsável (Interno)
                </Label>
                <Input
                  value={gestorResponsavel}
                  onChange={(e) => setGestorResponsavel(e.target.value)}
                  placeholder="Nome do gestor da sua equipe"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                Classificação Inicial
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">
                  Arquétipo Comportamental
                </Label>
                <Select value={arquetipoSugerido} onValueChange={setArquetipoSugerido}>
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
                <p className="text-xs text-slate-500 mt-2">
                  O arquétipo pode ser ajustado posteriormente conforme o histórico de interações
                </p>
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">
                  Status de Atividade
                </Label>
                <Select value={statusAtividade} onValueChange={setStatusAtividade}>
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
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(createPageUrl('Cedentes'))}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={criarCedenteMutation.isPending || !nome || !documento}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              {criarCedenteMutation.isPending ? (
                <>Salvando...</>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Cadastrar Cedente
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}