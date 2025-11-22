import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, DollarSign, Building2, Users, FileText, AlertCircle } from "lucide-react";
import { formatarValor, formatarDataBR } from "@/components/utils/formatters";
import { format, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";

const statusColors = {
  Aberta: "bg-blue-100 text-blue-800 border-blue-200",
  Paga: "bg-green-100 text-green-800 border-green-200",
  "Em Atraso": "bg-red-100 text-red-800 border-red-200",
  Cancelada: "bg-slate-100 text-slate-800 border-slate-200",
};

export default function DetalhesTitulo({ tituloId, open, onClose }) {
  const { data: titulo } = useQuery({
    queryKey: ["titulo", tituloId],
    queryFn: async () => {
      const titulos = await base44.entities.Titulo.list();
      return titulos.find((t) => t.id === tituloId);
    },
    enabled: !!tituloId && open,
  });

  const { data: parcelas = [] } = useQuery({
    queryKey: ["parcelas", tituloId],
    queryFn: () => base44.entities.Parcela.filter({ titulo_id: tituloId }, "numero_parcela"),
    enabled: !!tituloId && open,
  });

  const { data: cedente } = useQuery({
    queryKey: ["cedente", titulo?.cedente_id],
    queryFn: async () => {
      const cedentes = await base44.entities.Cedente.list();
      return cedentes.find((c) => c.id === titulo.cedente_id);
    },
    enabled: !!titulo?.cedente_id,
  });

  const { data: sacado } = useQuery({
    queryKey: ["sacado", titulo?.sacado_id],
    queryFn: async () => {
      const sacados = await base44.entities.Sacado.list();
      return sacados.find((s) => s.id === titulo.sacado_id);
    },
    enabled: !!titulo?.sacado_id,
  });

  const parcelaMaisRecente = React.useMemo(() => {
    if (parcelas.length === 0) return null;
    const abertas = parcelas.filter((p) => p.status === "Aberta" || p.status === "Em Atraso");
    if (abertas.length === 0) return null;
    return abertas.sort((a, b) => new Date(a.data_vencimento) - new Date(b.data_vencimento))[0];
  }, [parcelas]);

  if (!titulo) return null;

  const temParcelas = parcelas.length > 0;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-3">
            <FileText className="w-6 h-6 text-emerald-600" />
            {titulo.numero_titulo}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informações Básicas */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-2">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  <p className="text-sm text-blue-700 font-medium">Cedente</p>
                </div>
                <p className="font-bold text-blue-900 text-lg">{cedente?.nome || "N/A"}</p>
                <p className="text-sm text-blue-600">{cedente?.documento}</p>
              </CardContent>
            </Card>

            <Card className="bg-purple-50 border-purple-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-2">
                  <Users className="w-5 h-5 text-purple-600" />
                  <p className="text-sm text-purple-700 font-medium">Sacado</p>
                </div>
                <p className="font-bold text-purple-900 text-lg">{sacado?.nome || "N/A"}</p>
                <p className="text-sm text-purple-600">{sacado?.documento}</p>
              </CardContent>
            </Card>
          </div>

          {/* Valores e Datas */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="w-4 h-4 text-slate-600" />
                  <p className="text-sm text-slate-600 font-medium">Valor Total</p>
                </div>
                <p className="text-2xl font-bold text-slate-900">{formatarValor(titulo.valor_nominal)}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-slate-600" />
                  <p className="text-sm text-slate-600 font-medium">Emissão</p>
                </div>
                <p className="text-lg font-bold text-slate-900">{formatarDataBR(titulo.data_emissao)}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-slate-600" />
                  <p className="text-sm text-slate-600 font-medium">Status</p>
                </div>
                <Badge className={`${statusColors[titulo.status] || "bg-slate-100"} text-lg px-3 py-1`}>
                  {titulo.status}
                </Badge>
              </CardContent>
            </Card>

            {titulo.created_date && (
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4 text-slate-600" />
                    <p className="text-sm text-slate-600 font-medium">Criado em</p>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {format(new Date(titulo.created_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Dados da NF-e */}
          {(titulo.nfe_numero || titulo.nfe_chave_acesso) && (
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Dados da Nota Fiscal Eletrônica
              </h3>
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-5 space-y-3">
                  <div className="grid md:grid-cols-2 gap-4">
                    {titulo.nfe_numero && (
                      <div>
                        <p className="text-sm text-blue-700 font-medium">Número NF-e</p>
                        <p className="text-blue-900 font-semibold">{titulo.nfe_numero}</p>
                      </div>
                    )}
                    {titulo.nfe_serie && (
                      <div>
                        <p className="text-sm text-blue-700 font-medium">Série</p>
                        <p className="text-blue-900 font-semibold">{titulo.nfe_serie}</p>
                      </div>
                    )}
                    {titulo.nfe_emitente_nome && (
                      <div>
                        <p className="text-sm text-blue-700 font-medium">Emitente</p>
                        <p className="text-blue-900 font-semibold">{titulo.nfe_emitente_nome}</p>
                        {titulo.nfe_emitente_cnpj && (
                          <p className="text-xs text-blue-600">{titulo.nfe_emitente_cnpj}</p>
                        )}
                      </div>
                    )}
                    {titulo.nfe_destinatario_nome && (
                      <div>
                        <p className="text-sm text-blue-700 font-medium">Destinatário</p>
                        <p className="text-blue-900 font-semibold">{titulo.nfe_destinatario_nome}</p>
                        {titulo.nfe_destinatario_cnpj && (
                          <p className="text-xs text-blue-600">{titulo.nfe_destinatario_cnpj}</p>
                        )}
                      </div>
                    )}
                    {titulo.nfe_valor_total && (
                      <div>
                        <p className="text-sm text-blue-700 font-medium">Valor Total NF-e</p>
                        <p className="text-blue-900 font-bold text-lg">{formatarValor(titulo.nfe_valor_total)}</p>
                      </div>
                    )}
                    {titulo.nfe_data_emissao && (
                      <div>
                        <p className="text-sm text-blue-700 font-medium">Data Emissão NF-e</p>
                        <p className="text-blue-900 font-semibold">{formatarDataBR(titulo.nfe_data_emissao)}</p>
                      </div>
                    )}
                  </div>
                  {titulo.nfe_itens && (
                    <div className="mt-4">
                      <p className="text-sm text-blue-700 font-medium mb-2">Principais Itens</p>
                      <div className="bg-white rounded p-3 text-sm text-slate-700">
                        <pre className="whitespace-pre-wrap font-sans">{titulo.nfe_itens}</pre>
                      </div>
                    </div>
                  )}
                  {titulo.nfe_chave_acesso && (
                    <div className="mt-4">
                      <p className="text-sm text-blue-700 font-medium mb-1">Chave de Acesso</p>
                      <p className="text-xs text-blue-600 font-mono break-all">{titulo.nfe_chave_acesso}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Parcelas */}
          {temParcelas ? (
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                Parcelas ({parcelas.length})
              </h3>
              <div className="space-y-3">
                {parcelas.map((parcela) => {
                  const isRecente = parcelaMaisRecente?.id === parcela.id;
                  const hoje = new Date();
                  const dataVenc = new Date(parcela.data_vencimento);
                  const diasAteVencer = differenceInDays(dataVenc, hoje);

                  return (
                    <Card
                      key={parcela.id}
                      className={`${
                        isRecente
                          ? "border-2 border-amber-400 bg-amber-50 shadow-lg"
                          : "border-slate-200"
                      }`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-4 flex-1">
                            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                              <span className="font-bold text-emerald-700">
                                {parcela.numero_parcela}
                              </span>
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">
                                {formatarValor(parcela.valor)}
                              </p>
                              <p className="text-sm text-slate-600">
                                Vencimento: {formatarDataBR(parcela.data_vencimento)}
                              </p>
                              {parcela.status === "Paga" && parcela.data_pagamento && (
                                <p className="text-xs text-green-600">
                                  Pago em: {formatarDataBR(parcela.data_pagamento)}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            {isRecente && parcela.status === "Aberta" && (
                              <Badge className="bg-amber-500 text-white border-0">
                                Próxima a vencer
                              </Badge>
                            )}
                            <Badge className={`${statusColors[parcela.status]} border`}>
                              {parcela.status}
                            </Badge>
                            {parcela.status !== "Paga" && parcela.status !== "Cancelada" && (
                              <div className="text-right">
                                <p
                                  className={`text-sm font-semibold ${
                                    diasAteVencer < 0
                                      ? "text-red-600"
                                      : diasAteVencer <= 3
                                      ? "text-amber-600"
                                      : "text-blue-600"
                                  }`}
                                >
                                  {diasAteVencer < 0
                                    ? `${Math.abs(diasAteVencer)} dias atrasada`
                                    : diasAteVencer === 0
                                    ? "Vence hoje"
                                    : `${diasAteVencer} dias`}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : (
            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-6 text-center">
                <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <p className="text-slate-600">Título sem parcelas cadastradas</p>
                <p className="text-sm text-slate-500 mt-2">
                  Vencimento único: {formatarDataBR(titulo.data_vencimento)}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}