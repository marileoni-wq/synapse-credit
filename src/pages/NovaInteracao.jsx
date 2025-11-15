import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  Users,
  Building2,
  MessageSquare,
  Phone,
  Mail,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { calcularHealthSacado } from "@/components/utils/healthCalculator";
import { toast } from "sonner";

const healthColors: Record<string, string> = {
  Saudável: "bg-emerald-500 text-white shadow-emerald-500/30",
  Atenção: "bg-amber-500 text-white shadow-amber-500/30",
  Crítico: "bg-rose-500 text-white shadow-rose-500/30",
};

export default function NovaInteracao() {
  const urlParams = new URLSearchParams(window.location.search);
  const sacadoId = urlParams.get("id");
  const navigate = useNavigate();

  const { data: sacado, isLoading } = useQuery({
    queryKey: ["sacado", sacadoId],
    queryFn: async () => {
      const sacados = await base44.entities.Sacado.list();
      return sacados.find((s: any) => s.id === sacadoId);
    },
    enabled: !!sacadoId,
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ["interacoes", sacadoId],
    queryFn: () =>
      base44.entities.Interacao.filter(
        { sacado_id: sacadoId },
        "-created_date"
      ),
    enabled: !!sacadoId,
  });

  const health = React.useMemo(() => {
    if (!sacado) return "Atenção";
    return calcularHealthSacado(sacado, interacoes);
  }, [sacado, interacoes]);

  const [assunto, setAssunto] = useState("");
  const [canal, setCanal] = useState<string | undefined>();
  const [tipo, setTipo] = useState<string | undefined>();
  const [responsavel, setResponsavel] = useState("");
  const [dataInteracao, setDataInteracao] = useState(
    format(new Date(), "yyyy-MM-dd")
  );
  const [descricao, setDescricao] = useState("");
  const [eCritica, setECritica] = useState(false);
  const [ePositiva, setEPositiva] = useState(false);

  const criarInteracaoMutation = useMutation({
    mutationFn: async () => {
      if (!sacadoId || !sacado) {
        throw new Error("Sacado não encontrado");
      }

      const payload = {
        sacado_id: sacadoId,
        cedente_id: sacado.cedente_id,
        titulo: assunto.trim(),
        descricao: descricao.trim(),
        canal: canal || "Outro",
        tipo: tipo || "Outro",
        responsavel: responsavel.trim() || "Não informado",
        data_interacao: dataInteracao,
        e_critica: eCritica,
        e_positiva: ePositiva,
      };

      return base44.entities.Interacao.create(payload);
    },
    onSuccess: () => {
      toast.success("Interação registrada com sucesso!");
      navigate(`${createPageUrl("DetalhesSacado")}?id=${sacadoId}`);
    },
    onError: (error: any) => {
      toast.error(
        error?.message || "Erro ao registrar interação. Tente novamente."
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assunto.trim() || !descricao.trim()) {
      toast.error("Preencha pelo menos o assunto e a descrição da interação.");
      return;
    }
    criarInteracaoMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Carregando dados do sacado...</p>
      </div>
    );
  }

  if (!sacado) {
    return (
      <div className="p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen">
        <p className="text-slate-400">Sacado não encontrado</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            className="hover:bg-purple-50 border-purple-200"
            onClick={() =>
              navigate(`${createPageUrl("DetalhesSacado")}?id=${sacadoId}`)
            }
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-700 flex items-center justify-center shadow-xl shadow-purple-500/20">
            <Users className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Nova Interação
            </h1>
            <p className="text-slate-600 mt-1">
              Registrar interação com{" "}
              <span className="font-semibold">{sacado.nome}</span>
            </p>
          </div>
          <Badge
            className={`${healthColors[health]} border-0 text-sm px-3 py-1.5 shadow-lg`}
          >
            {health}
          </Badge>
        </div>

        <Link to={`${createPageUrl("DetalhesCedente")}?id=${sacado.cedente_id}`}>
          <Card className="bg-white/90 backdrop-blur-sm border-0 shadow-md hover:shadow-xl transition-all duration-300">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wide">
                  Cedente vinculado
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {sacado.cedente_nome}
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent">
            <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-purple-600" />
              Detalhes da Interação
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Assunto / Título
                </label>
                <Input
                  value={assunto}
                  onChange={(e) => setAssunto(e.target.value)}
                  placeholder="Ex: Negociação de títulos em atraso"
                  className="h-11"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Canal
                  </label>
                  <Select value={canal} onValueChange={setCanal}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Selecione o canal" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Telefone">
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4" />
                          <span>Telefone</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                      <SelectItem value="E-mail">
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4" />
                          <span>E-mail</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="Reunião Presencial">
                        Reunião Presencial
                      </SelectItem>
                      <SelectItem value="Outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Tipo
                  </label>
                  <Select value={tipo} onValueChange={setTipo}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cobrança">Cobrança</SelectItem>
                      <SelectItem value="Negociação">Negociação</SelectItem>
                      <SelectItem value="Suporte">Suporte</SelectItem>
                      <SelectItem value="Comercial">Comercial</SelectItem>
                      <SelectItem value="Outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Responsável
                  </label>
                  <Input
                    value={responsavel}
                    onChange={(e) => setResponsavel(e.target.value)}
                    placeholder="Ex: Thaís / CS Prime"
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Data da interação
                  </label>
                  <Input
                    type="date"
                    value={dataInteracao}
                    onChange={(e) => setDataInteracao(e.target.value)}
                    className="h-11"
                    max={format(new Date(), "yyyy-MM-dd")}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Descrição
                </label>
                <Textarea
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Registre o que foi conversado, acordos, objeções, próximos passos..."
                  className="min-h-[140px] resize-vertical"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setECritica((v) => !v)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                    eCritica
                      ? "border-rose-500 bg-rose-50 text-rose-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Marcar como interação crítica</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEPositiva((v) => !v)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                    ePositiva
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Marcar como interação positiva</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-500">
                  Última atualização em{" "}
                  {format(new Date(), "dd 'de' MMMM 'de' yyyy", {
                    locale: ptBR,
                  })}
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      navigate(`${createPageUrl("DetalhesSacado")}?id=${sacadoId}`)
                    }
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={criarInteracaoMutation.isPending}
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    {criarInteracaoMutation.isPending
                      ? "Salvando..."
                      : "Salvar Interação"}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
