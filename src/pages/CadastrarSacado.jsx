import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, Users, Shield } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import InputCNPJ from "@/components/ui/InputCNPJ";

type User = {
  setor?: string;
  is_admin?: boolean;
};

type Cedente = {
  id: string;
  nome: string;
  health_cedente?: string;
};

type NovoSacadoPayload = {
  nome: string;
  documento: string;
  cedente_id: string;
  cedente_nome: string | undefined;
  quantidade_titulos_total: number;
  quantidade_titulos_periodo: number;
  titulos_aberto_atrasados: number;
  titulos_pagos_com_atraso: number;
  soma_duvidas: number;
  soma_conflitos: number;
  soma_interacoes: number;
  percentual_titulos_duvida: number;
  percentual_conflituosos: number;
  percentual_problematicos: number;
  interacoes_por_titulo: number;
  percentual_titulos_digitais: number;
  score_digital: number;
  flag_digital_suave_ok: boolean;
  indice_atrito: number;
  score_interacoes: number;
  health_cedente: string;
  engajamento: string;
  categoria_relacionamento: string;
  flag_critico: boolean;
  flag_atencao: boolean;
  flag_saudavel: boolean;
  valor_em_aberto: number;
  media_interacao_ponderada: number;
};

export default function CadastrarSacado() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user, isLoading: isUserLoading } = useQuery<User>({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [cedenteId, setCedenteId] = useState("");

  const { data: cedentes = [], isLoading: isCedentesLoading } = useQuery<Cedente[]>({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const criarSacadoMutation = useMutation({
    mutationFn: (data: NovoSacadoPayload) => base44.entities.Sacado.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sacados"] });
      toast.success("Sacado cadastrado com sucesso!");
      navigate(createPageUrl("Sacados"));
    },
    onError: () => {
      toast.error("Erro ao cadastrar sacado");
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!nome.trim() || !cedenteId) {
      toast.error("Nome e Cedente são obrigatórios");
      return;
    }

    const cedente = cedentes.find((c) => c.id === cedenteId);

    if (!cedente) {
      toast.error("Cedente selecionado não encontrado");
      return;
    }

    const payload: NovoSacadoPayload = {
      nome: nome.trim(),
      documento,
      cedente_id: cedenteId,
      cedente_nome: cedente.nome,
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
      health_cedente: cedente.health_cedente || "Atenção",
      engajamento: "Médio",
      categoria_relacionamento: "Novo",
      flag_critico: false,
      flag_atencao: false,
      flag_saudavel: true,
      valor_em_aberto: 0,
      media_interacao_ponderada: 0,
    };

    criarSacadoMutation.mutate(payload);
  };

  const podeEditar =
    !!user && (user.setor === "CS" || user.setor === "Operacional" || user.is_admin);

  if (isUserLoading || isCedentesLoading) {
    return (
      <div className="p-6 md:p-8 bg-slate-50 min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Carregando dados...</p>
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
            Cadastro de sacados disponível apenas para CS e Operacional.
          </p>
          <Button onClick={() => navigate(createPageUrl("Sacados"))}>
            Voltar para Sacados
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
            onClick={() => navigate(createPageUrl("Sacados"))}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                Cadastrar Sacado
              </h1>
              <p className="text-slate-600 mt-1">
                Novo pagador vinculado a um cedente
              </p>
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
                  Nome do Sacado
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
                  placeholder="Ex: Empresa XYZ Ltda"
                />
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">
                  CNPJ / CPF
                </Label>
                <InputCNPJ value={documento} onChange={setDocumento} />
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  Cedente Vinculado
                  <Badge
                    variant="outline"
                    className="text-red-600 text-xs"
                  >
                    Obrigatório
                  </Badge>
                </Label>
                <Select value={cedenteId} onValueChange={setCedenteId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o cedente" />
                  </SelectTrigger>
                  <SelectContent>
                    {cedentes.map((cedente) => (
                      <SelectItem key={cedente.id} value={cedente.id}>
                        {cedente.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-500 mt-2">
                  O sacado será vinculado a este cedente
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(createPageUrl("Sacados"))}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                !nome.trim() ||
                !cedenteId ||
                criarSacadoMutation.isPending
              }
              className="flex-1 bg-purple-600 hover:bg-purple-700"
            >
              {criarSacadoMutation.isPending ? (
                "Salvando..."
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Cadastrar Sacado
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
