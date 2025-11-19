import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Plus, Calendar, DollarSign, CheckCircle, AlertCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatarValor, formatarDataBR } from "@/components/utils/formatters";
import { recalcularStatusLista } from "@/components/utils/recalcularStatus";
import InputValor from "@/components/ui/InputValor";
import UploadParcelasIA from "@/components/parcelas/UploadParcelasIA";

export default function GerenciarParcelas() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const tituloId = searchParams.get('titulo_id');

  const [showForm, setShowForm] = useState(false);
  const [novaParcela, setNovaParcela] = useState({
    numero_parcela: 1,
    valor: 0,
    data_vencimento: '',
    data_pagamento: '',
  });

  const { data: titulo } = useQuery({
    queryKey: ['titulo', tituloId],
    queryFn: async () => {
      const result = await base44.entities.Titulo.filter({ id: tituloId });
      return result[0];
    },
    enabled: !!tituloId,
  });

  const { data: parcelasRaw = [], isLoading } = useQuery({
    queryKey: ['parcelas', tituloId],
    queryFn: async () => {
      const result = await base44.entities.Parcela.filter({ titulo_id: tituloId }, 'numero_parcela');
      return result || [];
    },
    enabled: !!tituloId,
  });

  const parcelas = React.useMemo(() => recalcularStatusLista(parcelasRaw), [parcelasRaw]);

  const criarParcelaMutation = useMutation({
    mutationFn: async (data) => {
      const hoje = new Date();
      const vencimento = new Date(data.data_vencimento);
      
      let status = 'Aberta';
      if (data.data_pagamento) {
        status = 'Paga';
      } else if (vencimento < hoje) {
        status = 'Em Atraso';
      }

      const diffTime = vencimento - hoje;
      const dias_ate_vencimento = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      return await base44.entities.Parcela.create({
        ...data,
        titulo_id: tituloId,
        status,
        dias_ate_vencimento
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      toast.success('Parcela criada com sucesso!');
      setShowForm(false);
      setNovaParcela({ numero_parcela: 1, valor: 0, data_vencimento: '', data_pagamento: '' });
    },
  });

  const deletarParcelaMutation = useMutation({
    mutationFn: (id) => base44.entities.Parcela.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      toast.success('Parcela excluída');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!novaParcela.valor || !novaParcela.data_vencimento) {
      toast.error('Preencha valor e vencimento');
      return;
    }
    criarParcelaMutation.mutate(novaParcela);
  };

  const statusColors = {
    'Aberta': 'bg-blue-100 text-blue-700',
    'Paga': 'bg-green-100 text-green-700',
    'Vencido': 'bg-amber-100 text-amber-700',
    'Em Atraso': 'bg-red-100 text-red-700',
    'Cancelada': 'bg-slate-100 text-slate-700'
  };

  if (!tituloId) {
    return (
      <div className="p-6 text-center">
        <p className="text-slate-600">ID do título não fornecido</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate(createPageUrl('Titulos'))}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Gerenciar Parcelas</h1>
            {titulo && (
              <p className="text-slate-600 mt-1">
                Título: {titulo.numero_titulo} - {formatarValor(titulo.valor_nominal)}
              </p>
            )}
          </div>
        </div>

        <UploadParcelasIA 
          tituloId={tituloId} 
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['parcelas'] })}
        />

        <Card className="bg-white border-slate-200">
          <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-bold text-slate-900">Parcelas Cadastradas</CardTitle>
            <Button onClick={() => setShowForm(!showForm)} size="sm" className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Manual
            </Button>
          </CardHeader>
          <CardContent className="pt-6">
            {showForm && (
              <form onSubmit={handleSubmit} className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="grid md:grid-cols-4 gap-3 mb-3">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">Nº Parcela</Label>
                    <Input
                      type="number"
                      min="1"
                      value={novaParcela.numero_parcela}
                      onChange={(e) => setNovaParcela({ ...novaParcela, numero_parcela: parseInt(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">Valor</Label>
                    <InputValor
                      value={novaParcela.valor}
                      onChange={(v) => setNovaParcela({ ...novaParcela, valor: v })}
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">Vencimento</Label>
                    <Input
                      type="date"
                      value={novaParcela.data_vencimento}
                      onChange={(e) => setNovaParcela({ ...novaParcela, data_vencimento: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">Pagamento</Label>
                    <Input
                      type="date"
                      value={novaParcela.data_pagamento}
                      onChange={(e) => setNovaParcela({ ...novaParcela, data_pagamento: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" size="sm" disabled={criarParcelaMutation.isPending}>
                    Salvar
                  </Button>
                </div>
              </form>
            )}

            {isLoading ? (
              <p className="text-slate-400 text-center py-8">Carregando parcelas...</p>
            ) : parcelas.length > 0 ? (
              <div className="space-y-3">
                {parcelas.map((parcela) => (
                  <div
                    key={parcela.id}
                    className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                        <span className="text-blue-700 font-bold text-lg">{parcela.numero_parcela}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{formatarValor(parcela.valor)}</p>
                        <div className="flex items-center gap-3 text-sm text-slate-600">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatarDataBR(parcela.data_vencimento)}
                          </span>
                          {parcela.data_pagamento && (
                            <span className="flex items-center gap-1 text-green-600">
                              <CheckCircle className="w-3 h-3" />
                              Pago em {formatarDataBR(parcela.data_pagamento)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={statusColors[parcela.status]}>
                        {parcela.status}
                      </Badge>
                      {parcela.status === 'Em Atraso' && (
                        <AlertCircle className="w-5 h-5 text-red-600" />
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deletarParcelaMutation.mutate(parcela.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <DollarSign className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-400">Nenhuma parcela cadastrada</p>
                <p className="text-sm text-slate-500">Use o upload inteligente ou adicione manualmente</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}