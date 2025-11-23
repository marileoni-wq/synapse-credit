import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { formatarValor, formatarDataBR } from "@/components/utils/formatters";
import { CheckCircle2, AlertCircle, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

/**
 * Lista de parcelas de um cedente ou sacado
 * Com possibilidade de marcar como pagas e recalcular health automaticamente
 */
export default function ListaParcelasEntidade({ tipo, entidadeId, entidadeNome }) {
  const queryClient = useQueryClient();
  const [processando, setProcessando] = useState(false);

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const { data: todasParcelas = [] } = useQuery({
    queryKey: ['parcelas'],
    queryFn: () => base44.entities.Parcela.list(),
  });

  // Filtrar títulos da entidade
  const titulosEntidade = titulos.filter(t => 
    tipo === 'Cedente' ? t.cedente_id === entidadeId : t.sacado_id === entidadeId
  );

  const tituloIds = titulosEntidade.map(t => t.id);
  const parcelas = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));

  // Separar parcelas por status
  const parcelasAbertas = parcelas.filter(p => p.status === 'Aberta' || p.status === 'Em Atraso');
  const parcelasPagas = parcelas.filter(p => p.status === 'Paga');

  const marcarComoPagaMutation = useMutation({
    mutationFn: async (parcela) => {
      console.group('🔵 MARCANDO PARCELA COMO PAGA');
      console.log('Parcela:', parcela);
      
      // Data atual em formato correto (sem problema de timezone)
      const hoje = new Date();
      const ano = hoje.getFullYear();
      const mes = String(hoje.getMonth() + 1).padStart(2, '0');
      const dia = String(hoje.getDate()).padStart(2, '0');
      const dataHoje = `${ano}-${mes}-${dia}`;
      
      console.log('Data de pagamento:', dataHoje);
      
      await base44.entities.Parcela.update(parcela.id, { 
        status: 'Paga',
        data_pagamento: dataHoje
      });
      
      console.log('✅ Parcela atualizada no banco');
      
      // Buscar título para pegar sacado_id
      const titulo = titulos.find(t => t.id === parcela.titulo_id);
      if (!titulo) {
        console.warn('⚠️ Título não encontrado');
        console.groupEnd();
        return;
      }
      
      console.log('Título:', titulo.numero_titulo, 'Cedente:', titulo.cedente_id);

      // Recalcular health do sacado E cedente
      const { recalcularMetricasSacado, recalcularMetricasCedente } = await import('@/components/utils/consistenciaDados');
      const { verificarBloqueioAutomatico } = await import('@/components/utils/bloqueioAutomatico');
      
      if (titulo.sacado_id) {
        console.log('🔄 Recalculando health do sacado...');
        await recalcularMetricasSacado(titulo.sacado_id);
      }
      
      if (titulo.cedente_id) {
        console.log('🔍 Verificando bloqueio automático PRIMEIRO...');
        // CRÍTICO: Desbloquear ANTES de recalcular health
        const todosTitulos = titulos.filter(t => t.cedente_id === titulo.cedente_id);
        const resultado = await verificarBloqueioAutomatico(titulo.cedente_id, todosTitulos);
        console.log('Resultado da verificação:', resultado);
        
        // Agora recalcular health (já com cedente desbloqueado se for o caso)
        if (!resultado?.desbloqueado) {
          console.log('🔄 Recalculando health do cedente...');
          await recalcularMetricasCedente(titulo.cedente_id);
        }
      }
      
      console.log('✅ Processo concluído!');
      console.groupEnd();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      toast.success('Parcela paga! Health recalculado automaticamente.');
      setTimeout(() => window.location.reload(), 1000);
    },
    onError: (error) => {
      toast.error('Erro ao marcar parcela como paga: ' + error.message);
    }
  });

  const handleMarcarPaga = async (parcela) => {
    setProcessando(true);
    try {
      await marcarComoPagaMutation.mutateAsync(parcela);
    } finally {
      setProcessando(false);
    }
  };

  const getStatusBadge = (parcela) => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const dataVenc = new Date(parcela.data_vencimento);
    
    if (parcela.status === 'Paga') {
      return <Badge className="bg-green-100 text-green-800 border-green-200"><CheckCircle2 className="w-3 h-3 mr-1" />Paga</Badge>;
    }
    
    if (dataVenc < hoje) {
      return <Badge className="bg-red-100 text-red-800 border-red-200"><AlertCircle className="w-3 h-3 mr-1" />Vencida</Badge>;
    }
    
    return <Badge className="bg-blue-100 text-blue-800 border-blue-200"><Clock className="w-3 h-3 mr-1" />Em Aberto</Badge>;
  };

  const getTituloInfo = (tituloId) => {
    const titulo = titulos.find(t => t.id === tituloId);
    return titulo ? titulo.numero_titulo : '-';
  };

  if (parcelas.length === 0) {
    return (
      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg font-bold text-slate-900">Parcelas</CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <p className="text-slate-500 text-sm">Nenhuma parcela cadastrada</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold text-slate-900 flex items-center justify-between">
          <span>Parcelas ({parcelas.length})</span>
          <div className="flex gap-2 text-sm font-normal">
            <Badge variant="outline" className="text-red-700 border-red-300">
              {parcelasAbertas.length} em aberto
            </Badge>
            <Badge variant="outline" className="text-green-700 border-green-300">
              {parcelasPagas.length} pagas
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-5">
        {parcelasAbertas.length > 0 && (
          <div className="mb-6">
            <h3 className="font-semibold text-slate-900 mb-3">Parcelas em Aberto</h3>
            <div className="space-y-3">
              {parcelasAbertas.map(parcela => (
                <div key={parcela.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-center gap-4 flex-1">
                    <Checkbox
                      checked={false}
                      onCheckedChange={() => handleMarcarPaga(parcela)}
                      disabled={processando || marcarComoPagaMutation.isPending}
                      className="h-5 w-5"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-slate-900">
                          Título {getTituloInfo(parcela.titulo_id)} - Parcela {parcela.numero_parcela}
                        </span>
                        {getStatusBadge(parcela)}
                      </div>
                      <div className="text-sm text-slate-600">
                        Vencimento: {format(new Date(parcela.data_vencimento), "dd/MM/yyyy", { locale: ptBR })}
                        {' • '}
                        Valor: {formatarValor(parcela.valor)}
                      </div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleMarcarPaga(parcela)}
                    disabled={processando || marcarComoPagaMutation.isPending}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {processando ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    <span className="ml-2">Marcar Paga</span>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {parcelasPagas.length > 0 && (
          <div>
            <h3 className="font-semibold text-slate-900 mb-3">Parcelas Pagas</h3>
            <div className="space-y-2">
              {parcelasPagas.map(parcela => (
                <div key={parcela.id} className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-slate-900">
                          Título {getTituloInfo(parcela.titulo_id)} - Parcela {parcela.numero_parcela}
                        </span>
                      </div>
                      <div className="text-sm text-slate-600">
                        Vencimento: {format(new Date(parcela.data_vencimento), "dd/MM/yyyy", { locale: ptBR })}
                        {' • '}
                        Valor: {formatarValor(parcela.valor)}
                        {parcela.data_pagamento && ` • Paga em: ${format(new Date(parcela.data_pagamento), "dd/MM/yyyy", { locale: ptBR })}`}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}