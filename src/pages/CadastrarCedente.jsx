import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, Building2, Shield } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import InputValor from "@/components/ui/InputValor";
import InputCNPJ from "@/components/ui/InputCNPJ";
import { formatarTelefone } from "@/components/utils/formatters";

type User = {
  setor?: string;
  is_admin?: boolean;
};

type NovoCedentePayload = {
  nome: string;
  documento: string;
  limite_credito: number;
  email_contato: string | null;
  telefone_contato: string | null;
  gestor_responsavel: string | null;
  status_atividade: string;
  arquetipo_sugerido: string;
  health_cedente: string;
  quantidade_sacados: number;
  sacados_criticos: number;
  sacados_atencao: number;
  sacados_saudaveis: number;
  percentual_sacados_criticos: number;
  percentual_sacados_atencao: number;
  percentual_sacados_saudaveis: number;
  media_indice_atrito: number;
  media_percentual_problematicos: number;
  valor_em_aberto: number;
  percentual_limite_utilizado: number;
  conflitos_totais: number;
  interacoes_totais: number;
};

export default function CadastrarCedente() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user, isLoading: isUserLoading } = useQuery<User>({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [limiteCredito, setLimiteCredito] = useState(0);
  const [emailContato, setEmailContato] = useState("");
  const [telefoneContato, setTelefoneContato] = useState("");
  const [gestorResponsavel, setGestorResponsavel] = useState("");
  const [statusAtividade, setStatusAtividade] = useState("Ativo");
  const [arquetipo, setArquetipo] = useState("Conservador Consistente");

  const criarCedenteMutation = useMutation({
    mutationFn: (data: NovoCedentePayload) =>
      base44.entities.Cedente.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cedentes"] });
      toast.success("Cedente cadastrado com sucesso!");
      navigate(createPageUrl("Cedentes"));
    },
    onError: () => {
      toast.error("Erro ao cadastrar cedente");
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!nome.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }

    const telefoneLimpo = telefoneContato.replace(/\D/g, "") || null;

    const payload: NovoCedentePayload = {
      nome: nome.trim(),
      documento,
      limite_credito: limiteCredito || 0,
      email_contato: emailContato.trim() || null,
      telefone_contato: telefoneLimpo,
      gestor_responsavel: gestorResponsavel.trim() || null,
      status_atividade: statusAtividade,
      arquetipo_sugerido: arquetipo,
      health_cedente: "Atenção",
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
      percentual_limite_utilizado: 0,
      conflitos_totais: 0,
      interacoes_totais: 0,
    };

    criarCedenteMutation.mutate(payload);
  };

  const podeEditar =
    !!user && (user.setor === "CS" || user.setor === "Operacional" || user.is_admin);

  if (isUserLoading) {
    return (
      <div className="p-6 md:p-8 bg-slate-50 min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Carregando permissões...</p>
      </div>
    );
  }

  if (!podeEditar) {
    return (
      <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
        <div className="max-w-4xl mx-auto text-center py-12">
          <Shield className="w-16 h-16 text-slate-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Acesso Restrito
          </h1>
          <p className="text-slate-600 mb-4">
            Cadastro de cedentes disponível apenas para CS e Operacional.
          </p>
          <Button onClick={() => navigate(createPageUrl("Cedentes"))}>
            Voltar para Cedentes
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(createPageUrl("Cedentes"))}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                Cadastrar Cedente
              </h1>
              <p className="text-slate-600 mt-1">Novo cliente na carteira</p>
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
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  Nome do Cedente
                  <Badge
                    variant="outline"
                    className="text-red-600 text-xs"
                  >
                    Obrigatório
                  </Badge>
                </Label>
                <Input
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Empresa ABC Ltda"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">
                    CNPJ / CPF
                  </Label>
                  <InputCNPJ value={documento} onChange={setDocumento} />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    Limite de Crédito
                    <Badge
                      variant="outline"
                      className="text-blue-600 text-xs"
                    >
                      Importante
                    </Badge>
                  </Label>
                  <InputValor
                    value={limiteCredito}
                    onChange={setLimiteCredito}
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
                    Telefone
                  </Label>
                  <Input
                    value={telefoneContato}
                    onChange={(e) =>
                      setTelefoneContato(formatarTelefone(e.target.value))
                    }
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
                  Arquétipo de Relacionamento
                </Label>
                <Select value={arquetipo} onValueChange={setArquetipo}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Expansão Estruturada">
                      Expansão Estruturada
                    </SelectItem>
                    <SelectItem value="Conservador Consistente">
                      Conservador Consistente
                    </SelectItem>
                    <SelectItem value="Sensível a Condições">
                      Sensível a Condições
                    </SelectItem>
                    <SelectItem value="Transacional de Baixo Engajamento">
                      Transacional de Baixo Engajamento
                    </SelectItem>
                    <SelectItem value="Crítico em Ajuste">
                      Crítico em Ajuste
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">
                  Status de Atividade
                </Label>
                <Select
                  value={statusAtividade}
                  onValueChange={setStatusAtividade}
                >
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

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-sm text-amber-800">
                  <strong>Health inicial:</strong> Atenção (neutro). O sistema
                  ajustará automaticamente conforme o comportamento.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(createPageUrl("Cedentes"))}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!nome.trim() || criarCedenteMutation.isPending}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              {criarCedenteMutation.isPending ? (
                "Salvando..."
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
