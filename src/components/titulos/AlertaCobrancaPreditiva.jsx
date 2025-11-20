import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, MessageSquare, PhoneCall, Mail } from "lucide-react";
import { formatarValor, formatarDataBR } from "@/components/utils/formatters";
import { toast } from "sonner";

export default function AlertaCobrancaPreditiva({ alertas, open, onClose }) {
  const queryClient = useQueryClient();
  const [observacao, setObservacao] = useState("");
  const [tipoContato, setTipoContato] = useState("Ligação");

  const criarInteracaoMutation = useMutation({
    mutationFn: async (dados) => {
      return await base44.entities.Interacao.create(dados);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["interacoes"] });
      toast.success("Interação de cobrança preditiva registrada!");
      setObservacao("");
      onClose();
    },
    onError: (error) => {
      toast.error("Erro ao registrar interação");
      onClose();
    },
  });

  const handleRegistrarFollowUp = (alerta) => {
    if (!observacao.trim()) {
      toast.error("Adicione uma observação sobre o contato");
      return;
    }

    const interacao = {
      cedente_id: alerta.titulo.cedente_id,
      cedente_nome: alerta.cedente_nome,
      sacado_id: alerta.titulo.sacado_id,
      sacado_nome: alerta.sacado_nome,
      titulo_id: alerta.titulo.id,
      area_responsavel: "CS",
      tipos_interacao: ["Cobrança Preditiva - Follow-up Suave"],
      clima: "Suave",
      resultados: ["Lembrete de vencimento enviado"],
      impactos: ["Impacto positivo (cliente se sentiu cuidado)"],
      observacao: `${tipoContato}: ${observacao}\n\nParcela ${
        alerta.parcela.numero_parcela
      } - ${formatarValor(alerta.parcela.valor)} - Vence em ${formatarDataBR(
        alerta.parcela.data_vencimento
      )}`,
      peso_atrito: 0,
      e_positiva: true,
      e_critica: false,
    };

    criarInteracaoMutation.mutate(interacao);
  };

  if (!alertas || alertas.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
            Cobrança Preditiva Suave
          </DialogTitle>
          <DialogDescription>
            As seguintes parcelas vencem em 3 dias. Realize um follow-up preventivo com tom
            amigável e de cuidado, reforçando o relacionamento.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {alertas.map((alerta, idx) => (
            <Card key={idx} className="bg-amber-50 border-amber-200">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-slate-900 mb-2">
                      {alerta.titulo.numero_titulo}
                    </h3>
                    <div className="grid md:grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-slate-600">Cedente:</p>
                        <p className="font-semibold text-slate-900">{alerta.cedente_nome}</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Sacado:</p>
                        <p className="font-semibold text-slate-900">{alerta.sacado_nome}</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Parcela:</p>
                        <Badge className="bg-amber-500 text-white">
                          {alerta.parcela.numero_parcela}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-slate-600">Valor:</p>
                        <p className="font-bold text-lg text-slate-900">
                          {formatarValor(alerta.parcela.valor)}
                        </p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-slate-600">Vencimento:</p>
                        <p className="font-semibold text-amber-700">
                          {formatarDataBR(alerta.parcela.data_vencimento)} - Daqui a 3 dias
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg p-4 space-y-3">
                  <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-blue-600" />
                    Sugestões de Abordagem
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start gap-2">
                      <PhoneCall className="w-4 h-4 text-green-600 mt-0.5" />
                      <div>
                        <p className="font-medium text-slate-900">Ligação (Recomendado):</p>
                        <p className="text-slate-600 italic">
                          "Olá! Tudo bem? É [seu nome] da [empresa]. Estou entrando em contato para
                          um follow-up amigável. Notei que tem uma parcela vencendo em 3 dias e
                          queria confirmar se está tudo certo para o pagamento. Podemos ajudar em
                          algo?"
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Mail className="w-4 h-4 text-blue-600 mt-0.5" />
                      <div>
                        <p className="font-medium text-slate-900">E-mail/WhatsApp:</p>
                        <p className="text-slate-600 italic">
                          "Olá! Esperamos que esteja tudo bem. Este é um lembrete amigável: a
                          parcela {alerta.parcela.numero_parcela} de{" "}
                          {formatarValor(alerta.parcela.valor)} vence em 3 dias (
                          {formatarDataBR(alerta.parcela.data_vencimento)}). Estamos à disposição
                          para qualquer dúvida!"
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Button
                      variant={tipoContato === "Ligação" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTipoContato("Ligação")}
                    >
                      <PhoneCall className="w-4 h-4 mr-2" />
                      Ligação
                    </Button>
                    <Button
                      variant={tipoContato === "WhatsApp" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTipoContato("WhatsApp")}
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      WhatsApp
                    </Button>
                    <Button
                      variant={tipoContato === "E-mail" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTipoContato("E-mail")}
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      E-mail
                    </Button>
                  </div>

                  <Textarea
                    placeholder="Registre aqui o resultado do contato..."
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    className="h-24"
                  />

                  <Button
                    onClick={() => handleRegistrarFollowUp(alerta)}
                    disabled={criarInteracaoMutation.isPending}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    {criarInteracaoMutation.isPending
                      ? "Registrando..."
                      : "Registrar Follow-up Realizado"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}