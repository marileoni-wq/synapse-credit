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
      
      // Verificar se a parcela estava em atraso ANTES de atualizar
      const estaEmAtraso = parcela.status === 'Em Atraso';
      
      // Data atual em formato correto (sem problema de timezone)
      const hoje = new Date();
      const ano = hoje.getFullYear();
      const mes = String(hoje.getMonth() + 1).padStart(2, '0');
      const dia = String(hoje.getDate()).padStart(2, '0');
      const dataHoje = `${ano}-${mes}-${dia}`;
      
      console.log('Data de pagamento:', dataHoje);
      console.log('Estava em atraso:', estaEmAtraso);
      
      await base44.entities.Parcela.update(parcela.id, { 
        status: 'Paga',
        data_pagamento: dataHoje
      });
      
      console.log('✅ Parcela atualizada no banco');
      
      // Buscar título para pegar sacado_id e cedente_id
      const titulo = titulos.find(t => t.id === parcela.titulo_id);
      if (!titulo) {
        console.warn('⚠️ Título não encontrado');
        console.groupEnd();
        return;
      }
      
      console.log('Título:', titulo.numero_titulo, 'Sacado:', titulo.sacado_id, 'Cedente:', titulo.cedente_id);

      // Se estava em atraso, criar interação automática
      if (estaEmAtraso && titulo.cedente_id) {
        console.log('📝 Criando interação automática de parcela paga em atraso...');
        
        // Buscar nomes do cedente e sacado
        const cedentes = await base44.entities.Cedente.list();
        const sacados = await base44.entities.Sacado.list();
        const cedente = cedentes.find(c => c.id === titulo.cedente_id);
        const sacado = sacados.find(s => s.id === titulo.sacado_id);
        
        await base44.entities.Interacao.create({
          cedente_id: titulo.cedente_id,
          cedente_nome: cedente?.nome || 'Cedente',
          sacado_id: titulo.sacado_id || null,
          sacado_nome: sacado?.nome || null,
          titulo_id: titulo.id,
          area_responsavel: 'Cobrança',
          tipos_interacao: ['Pedido de renegocia\u00e7\u00e3o'],
          clima: 'Neutro',
          resultados: ['Resolvido no primeiro contato'],
          impactos: ['Impacto positivo (cliente se sentiu cuidado)'],
          observacao: `✅ Parcela paga em atraso. Valor: ${formatarValor(parcela.valor)}. Data do pagamento: ${dataHoje}. Título: ${titulo.numero_titulo}.`,
          peso_atrito: 0,
          e_positiva: true,
          e_critica: false
        });
        
        console.log('✅ Interação de pagamento em atraso criada!');
      }

      // Verificar se TODAS as parcelas do título foram pagas
      const todasParcelasAtualizadas = await base44.entities.Parcela.list();
      const parcelasTitulo = todasParcelasAtualizadas.filter(p => p.titulo_id === titulo.id);
      const todasPagas = parcelasTitulo.every(p => p.status === 'Paga');
      
      if (todasPagas) {
        console.log('🎉 Todas as parcelas pagas! Atualizando título para PAGO...');
        await base44.entities.Titulo.update(titulo.id, { 
          status: 'Pago',
          data_pagamento: dataHoje
        });
        console.log('✅ Título marcado como PAGO');
      }

      // Recalcular health do sacado (que vai desbloquear automaticamente)
      const { recalcularMetricasSacado, recalcularMetricasCedente } = await import('@/components/utils/consistenciaDados');
      
      if (titulo.sacado_id) {
        console.log('🔄 Recalculando health do sacado (com desbloqueio automático)...');
        await recalcularMetricasSacado(titulo.sacado_id);
      }
      
      if (titulo.cedente_id) {
        console.log('🔄 Recalculando health do cedente...');
        await recalcularMetricasCedente(titulo.cedente_id);
      }
      
      console.log('✅ Processo concluído!');
      console.groupEnd();
    },
    onSuccess: () => {
      setProcessando(false);
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      toast.success('Parcela paga! Health recalculado automaticamente.');
      setTimeout(() => window.location.reload(), 1000);
    },
    onError: (error) => {
      setProcessando(false);
      toast.error('Erro ao marcar parcela como paga: ' + error.message);
    }
  });

  const handleMarcarPaga = (parcela) => {
    setProcessando(true);
    marcarComoPagaMutation.mutate(parcela);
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