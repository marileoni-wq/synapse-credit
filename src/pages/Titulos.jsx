import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { FileText, Search, Plus, Building2, Users, Calendar, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { format, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

const statusColors = {
  'Pago': 'bg-green-100 text-green-800 border-green-200',
  'Aberto': 'bg-blue-100 text-blue-800 border-blue-200',
  'Em Atraso': 'bg-red-100 text-red-800 border-red-200',
  'Cancelado': 'bg-slate-100 text-slate-800 border-slate-200',
};

export default function Titulos() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [tituloExcluindo, setTituloExcluindo] = useState(null);

  const { data: titulos = [], isLoading } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list('-data_vencimento'),
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const excluirTituloMutation = useMutation({
    mutationFn: async (titulo) => {
      const valorEmAberto = titulo.valor_em_aberto || 0;
      
      await base44.entities.Titulo.delete(titulo.id);
      
      if (valorEmAberto > 0) {
        const cedente = cedentes.find(c => c.id === titulo.cedente_id);
        if (cedente) {
          const novoValorAberto = Math.max(0, (cedente.valor_em_aberto || 0) - valorEmAberto);
          const novoPercUtilizado = cedente.limite_credito > 0 
            ? (novoValorAberto / cedente.limite_credito) * 100 
            : 0;
          
          await base44.entities.Cedente.update(cedente.id, {
            valor_em_aberto: novoValorAberto,
            percentual_limite_utilizado: novoPercUtilizado,
          });
        }

        const sacado = sacados.find(s => s.id === titulo.sacado_id);
        if (sacado) {
          const novoValorAbertoSacado = Math.max(0, (sacado.valor_em_aberto || 0) - valorEmAberto);
          await base44.entities.Sacado.update(sacado.id, {
            valor_em_aberto: novoValorAbertoSacado,
            quantidade_titulos_total: Math.max(0, (sacado.quantidade_titulos_total || 0) - 1)
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      toast.success('Título excluído com sucesso!');
      setTituloExcluindo(null);
    },
    onError: () => {
      toast.error('Erro ao excluir título');
      setTituloExcluindo(null);
    },
  });

  const titulosEnriquecidos = titulos.map(titulo => {
    const cedente = cedentes.find(c => c.id === titulo.cedente_id);
    const sacado = sacados.find(s => s.id === titulo.sacado_id);
    const hoje = new Date();
    const vencimento = new Date(titulo.data_vencimento);
    const diasParaVencer = differenceInDays(vencimento, hoje);
    
    return {
      ...titulo,
      cedente_nome: cedente?.nome || 'N/A',
      sacado_nome: sacado?.nome || 'N/A',
      diasParaVencer,
    };
  });

  const titulosFiltrados = titulosEnriquecidos.filter(t => {
    const matchSearch = t.numero_titulo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       t.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       t.sacado_nome?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'todos' || t.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Títulos</h1>
            <p className="text-slate-600 mt-1">Gestão de notas fiscais e recebíveis</p>
          </div>
          <Link to={createPageUrl('CadastrarTitulo')}>
            <Button className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-2" />
              Cadastrar Título
            </Button>
          </Link>
        </div>

        <Card className="p-4 bg-white border-slate-200">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar por número, cedente ou sacado..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                <SelectItem value="Aberto">Aberto</SelectItem>
                <SelectItem value="Em Atraso">Em Atraso</SelectItem>
                <SelectItem value="Pago">Pago</SelectItem>
                <SelectItem value="Cancelado">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        <div className="grid gap-3">
          {isLoading ? (
            <div className="text-center py-12 text-slate-400">Carregando títulos...</div>
          ) : titulosFiltrados.length > 0 ? (
            titulosFiltrados.map((titulo) => (
              <Card key={titulo.id} className="p-5 bg-white border-slate-200 hover:shadow-md transition-all duration-200">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText className="w-6 h-6 text-slate-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 text-lg">{titulo.numero_titulo}</p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Badge className={`${statusColors[titulo.status]} border`}>
                            {titulo.status}
                          </Badge>
                          {titulo.diasParaVencer <= 5 && titulo.status === 'Aberto' && titulo.diasParaVencer >= 0 && (
                            <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                              Vence em {titulo.diasParaVencer} dias
                            </Badge>
                          )}
                          {titulo.diasParaVencer < 0 && titulo.status === 'Aberto' && (
                            <Badge className="bg-red-100 text-red-800 border-red-200">
                              {Math.abs(titulo.diasParaVencer)} dias de atraso
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-right flex items-start gap-3">
                        <div>
                          <p className="text-sm text-slate-500">Valor Nominal</p>
                          <p className="text-xl font-bold text-slate-900">
                            R$ {(titulo.valor_nominal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                          {['Aberto', 'Em Atraso'].includes(titulo.status) && (
                            <p className="text-xs text-slate-500 mt-1">
                              Em aberto: R$ {(titulo.valor_em_aberto || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                          )}
                        </div>
                        {titulo.status === 'Aberto' && (
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setTituloExcluindo(titulo)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-slate-400" />
                        <div>
                          <p className="text-slate-500 text-xs">Cedente</p>
                          <p className="font-medium text-slate-900">{titulo.cedente_nome}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-slate-400" />
                        <div>
                          <p className="text-slate-500 text-xs">Sacado</p>
                          <p className="font-medium text-slate-900">{titulo.sacado_nome}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <div>
                          <p className="text-slate-500 text-xs">Vencimento</p>
                          <p className="font-medium text-slate-900">
                            {format(new Date(titulo.data_vencimento), 'dd/MM/yyyy', { locale: ptBR })}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <div className="text-center py-12 text-slate-400">
              Nenhum título encontrado
            </div>
          )}
        </div>
      </div>

      <AlertDialog open={!!tituloExcluindo} onOpenChange={() => setTituloExcluindo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão de título</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o título <strong>{tituloExcluindo?.numero_titulo}</strong>?
              <br /><br />
              <strong>Atenção:</strong> Esta ação irá:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Remover o título permanentemente</li>
                <li>Atualizar o valor em aberto do cedente e do sacado</li>
                <li>Recalcular os indicadores do dashboard</li>
              </ul>
              <br />
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => excluirTituloMutation.mutate(tituloExcluindo)}
              className="bg-red-600 hover:bg-red-700"
            >
              Excluir Título
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}