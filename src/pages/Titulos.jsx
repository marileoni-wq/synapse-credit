import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { FileText, Search, Plus, Trash2, AlertCircle, Eye } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
import { formatarValor, formatarDataBR } from "@/components/utils/formatters";
import { excluirTituloComConsistencia } from "@/components/utils/consistenciaDados";
import { recalcularStatusLista } from "@/components/utils/recalcularStatus";
import { toast } from "sonner";

import TitulosAVencer from "../components/titulos/TitulosAVencer";
import DetalhesTitulo from "../components/titulos/DetalhesTitulo";
import AlertaCobrancaPreditiva from "../components/titulos/AlertaCobrancaPreditiva";

const statusColors = {
  'Pago': 'bg-emerald-500 text-white shadow-emerald-500/20',
  'Aberto': 'bg-blue-500 text-white shadow-blue-500/20',
  'Atenção': 'bg-orange-500 text-white shadow-orange-500/20',
  'Vencido': 'bg-amber-500 text-white shadow-amber-500/20',
  'Em Atraso': 'bg-rose-500 text-white shadow-rose-500/20',
  'Cancelado': 'bg-slate-400 text-white shadow-slate-400/20',
};

export default function Titulos() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('todos');
  const [tituloExcluindo, setTituloExcluindo] = useState(null);
  const [tituloDetalhes, setTituloDetalhes] = useState(null);
  const [alertasPreditivos, setAlertasPreditivos] = useState(null);
  const [alertaPreditivoFechadoManualmente, setAlertaPreditivoFechadoManualmente] = useState(false);
  const [titulosSelecionados, setTitulosSelecionados] = useState([]);
  const [mostrarConfirmacaoExclusaoMassa, setMostrarConfirmacaoExclusaoMassa] = useState(false);

  const { data: titulos = [], isLoading } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list('-data_vencimento'),
    refetchInterval: 30000,
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
    refetchInterval: 30000,
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
    refetchInterval: 30000,
  });

  const { data: parcelas = [] } = useQuery({
    queryKey: ['parcelas'],
    queryFn: () => base44.entities.Parcela.list(),
    refetchInterval: 30000,
  });

  const excluirTituloMutation = useMutation({
    mutationFn: async (titulo) => {
      await excluirTituloComConsistencia(titulo, cedentes, sacados, titulos);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
      toast.success('Título excluído e métricas atualizadas em tempo real!');
      setTituloExcluindo(null);
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao excluir título');
      setTituloExcluindo(null);
    },
  });

  const excluirTitulosMassaMutation = useMutation({
    mutationFn: async (titulosParaExcluir) => {
      for (const titulo of titulosParaExcluir) {
        await excluirTituloComConsistencia(titulo, cedentes, sacados, titulos);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      toast.success(`${titulosSelecionados.length} títulos excluídos com sucesso!`);
      setTitulosSelecionados([]);
      setMostrarConfirmacaoExclusaoMassa(false);
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao excluir títulos');
      setMostrarConfirmacaoExclusaoMassa(false);
    },
  });

  const handleSelecionarTodos = () => {
    if (titulosSelecionados.length === titulosFiltrados.length) {
      setTitulosSelecionados([]);
    } else {
      setTitulosSelecionados(titulosFiltrados.map(t => t.id));
    }
  };

  const handleSelecionarTitulo = (tituloId) => {
    setTitulosSelecionados(prev => 
      prev.includes(tituloId) 
        ? prev.filter(id => id !== tituloId)
        : [...prev, tituloId]
    );
  };

  const handleExcluirSelecionados = () => {
    if (titulosSelecionados.length === 0) return;
    setMostrarConfirmacaoExclusaoMassa(true);
  };

  const confirmarExclusaoMassa = () => {
    const titulosParaExcluir = titulos.filter(t => titulosSelecionados.includes(t.id));
    excluirTitulosMassaMutation.mutate(titulosParaExcluir);
  };

  const parcelasAtrasadas = useMemo(() => {
    const hoje = new Date();
    const titulosIds = new Set(titulos.map(t => t.id));
    return parcelas.filter(p => {
      // Excluir parcelas órfãs (sem título vinculado)
      if (!titulosIds.has(p.titulo_id)) return false;
      if (p.status !== 'Em Atraso') return false;
      if (!p.data_vencimento) return false;
      const vencimento = new Date(p.data_vencimento);
      const diasAtraso = Math.floor((hoje - vencimento) / (1000 * 60 * 60 * 24));
      return diasAtraso >= 2;
    });
  }, [parcelas, titulos]);

  const valorParcelasAtrasadas = useMemo(() => {
    return parcelasAtrasadas.reduce((sum, p) => sum + (p.valor || 0), 0);
  }, [parcelasAtrasadas]);

  // Mapear títulos que têm parcelas atrasadas
  const titulosComParcelasAtrasadas = useMemo(() => {
    const titulosIds = new Set(parcelasAtrasadas.map(p => p.titulo_id));
    return titulosIds;
  }, [parcelasAtrasadas]);

  const titulosEnriquecidos = useMemo(() => {
    const titulosRecalculados = recalcularStatusLista(titulos);
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    return titulosRecalculados.map(t => {
      const cedente = cedentes.find(c => c.id === t.cedente_id);
      const sacado = sacados.find(s => s.id === t.sacado_id);
      const dataVenc = new Date(t.data_vencimento + 'T00:00:00');
      const diasParaVencer = Math.ceil((dataVenc - hoje) / (1000 * 60 * 60 * 24));

      // Verificar parcelas do título
      const parcelasTitulo = parcelas.filter(p => p.titulo_id === t.id);
      const todasParcelasPagas = parcelasTitulo.length > 0 && parcelasTitulo.every(p => p.status === 'Paga');
      
      let statusFinal = t.status;
      
      // Se TODAS as parcelas estão pagas, o título é PAGO (independente do status atual)
      if (todasParcelasPagas) {
        statusFinal = 'Pago';
      }
      // Se o título tem parcelas atrasadas (não pagas), mudar o status para "Em Atraso"
      else if (titulosComParcelasAtrasadas.has(t.id) && t.status !== 'Pago' && t.status !== 'Cancelado') {
        statusFinal = 'Em Atraso';
      }
      // Se vence hoje, status especial
      else if (diasParaVencer === 0 && statusFinal === 'Aberto') {
        statusFinal = 'Atenção';
      }

      return {
        ...t,
        status: statusFinal,
        cedente_nome: cedente?.nome || 'N/A',
        sacado_nome: sacado?.nome || 'N/A',
        diasParaVencer,
        atraso_dias: diasParaVencer < 0 ? Math.abs(diasParaVencer) : 0,
      };
    });
  }, [titulos, cedentes, sacados, parcelas, titulosComParcelasAtrasadas]);

  const titulosFiltrados = useMemo(() => {
    const filtrados = titulosEnriquecidos.filter(t => {
      const matchSearch = t.numero_titulo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         t.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         t.sacado_nome?.toLowerCase().includes(searchTerm.toLowerCase());
      
      let matchFiltro = true;
      if (tipoFiltro === 'atrasados') {
        matchFiltro = ['Em Atraso', 'Vencido'].includes(t.status);
      } else if (tipoFiltro === 'aberto') {
        matchFiltro = t.status === 'Aberto';
      } else if (tipoFiltro === 'pagos') {
        matchFiltro = t.status === 'Pago';
      } else if (tipoFiltro === 'parcelas_atrasadas') {
        matchFiltro = titulosComParcelasAtrasadas.has(t.id);
      }
      
      return matchSearch && matchFiltro;
    });
    
    // Ordenar: títulos/parcelas em atraso no topo, por dias de atraso (maior -> menor)
    return filtrados.sort((a, b) => {
      const aEmAtraso = ['Em Atraso', 'Vencido'].includes(a.status);
      const bEmAtraso = ['Em Atraso', 'Vencido'].includes(b.status);
      
      if (aEmAtraso && !bEmAtraso) return -1;
      if (!aEmAtraso && bEmAtraso) return 1;
      
      if (aEmAtraso && bEmAtraso) {
        return (b.atraso_dias || 0) - (a.atraso_dias || 0);
      }
      
      return 0;
    });
  }, [titulosEnriquecidos, searchTerm, tipoFiltro, titulosComParcelasAtrasadas]);

  const valorTotalAberto = titulosFiltrados
    .filter(t => ['Aberto', 'Vencido', 'Em Atraso'].includes(t.status))
    .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

  const valorEmAtraso = titulosFiltrados
    .filter(t => ['Vencido', 'Em Atraso'].includes(t.status))
    .reduce((sum, t) => sum + (t.valor_nominal || 0), 0) + valorParcelasAtrasadas;

  const handleAlertasParcelas = (alertas) => {
    if (alertas.length > 0 && !alertaPreditivoFechadoManualmente) {
      setAlertasPreditivos(alertas);
    }
  };

  const handleCloseAlertaPreditivo = () => {
    setAlertaPreditivoFechadoManualmente(true);
    setAlertasPreditivos(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
      <div className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-700 flex items-center justify-center shadow-xl shadow-emerald-500/20">
                <FileText className="w-6 h-6 md:w-7 md:h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-4xl font-bold text-slate-900 tracking-tight">Títulos</h1>
                <p className="text-sm md:text-base text-slate-600 mt-1">Gestão completa de recebíveis e cobrança</p>
              </div>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              {titulosSelecionados.length > 0 && (
                <Button 
                  onClick={handleExcluirSelecionados}
                  className="bg-red-600 hover:bg-red-700 shadow-lg"
                  size="sm"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir {titulosSelecionados.length} selecionados
                </Button>
              )}
              <Link to={createPageUrl('CadastrarTitulo')} className="w-full md:w-auto">
                <Button className="bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 shadow-lg shadow-emerald-500/30 w-full md:w-auto" size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Título
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm overflow-hidden relative group hover:shadow-2xl transition-all duration-300">
              <div className="absolute top-0 right-0 w-24 h-24 bg-slate-100 rounded-full -mr-12 -mt-12 group-hover:scale-110 transition-transform"></div>
              <CardContent className="p-6 relative z-10">
                <p className="text-sm text-slate-600 font-medium mb-2">Total de Títulos</p>
                <p className="text-4xl font-bold text-slate-900">{titulosFiltrados.length}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <p className="text-blue-100 text-sm font-medium mb-2">Valor em Aberto</p>
                <p className="text-3xl font-bold">{formatarValor(valorTotalAberto)}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <p className="text-red-100 text-sm font-medium mb-2">Qtd Vencidos/Atrasados</p>
                <p className="text-4xl font-bold">
                  {titulosFiltrados.filter(t => ['Vencido', 'Em Atraso'].includes(t.status)).length}
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <p className="text-orange-100 text-sm font-medium mb-2">Valor Vencido/Atrasado</p>
                <p className="text-3xl font-bold">{formatarValor(valorEmAtraso)}</p>
                <p className="text-orange-100 text-sm">
                  {titulosFiltrados.filter(t => ['Vencido', 'Em Atraso'].includes(t.status)).length} títulos + {parcelasAtrasadas.length} parcelas
                </p>
              </CardContent>
            </Card>
          </div>

          <TitulosAVencer 
            onTituloClick={(id) => setTituloDetalhes(id)} 
            onParcelaAlerta={handleAlertasParcelas}
          />

          <Card className="p-5 bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={titulosFiltrados.length > 0 && titulosSelecionados.length === titulosFiltrados.length}
                  onChange={handleSelecionarTodos}
                  className="w-5 h-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span className="text-sm text-slate-700 font-medium">
                  {titulosSelecionados.length > 0 
                    ? `${titulosSelecionados.length} título(s) selecionado(s)`
                    : 'Selecionar todos'}
                </span>
                {titulosSelecionados.length > 0 && (
                  <Button 
                    onClick={handleExcluirSelecionados}
                    variant="destructive"
                    size="sm"
                    className="ml-2"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Excluir
                  </Button>
                )}
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  placeholder="Buscar por número, cedente ou sacado..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 h-12 border-slate-200 focus:border-emerald-500 focus:ring-emerald-500"
                />
              </div>
              <Select value={tipoFiltro} onValueChange={setTipoFiltro}>
                <SelectTrigger className="h-12 border-slate-200">
                  <SelectValue placeholder="Filtrar títulos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-slate-400"></div>
                      <span>Todos os títulos</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="atrasados">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500"></div>
                      <span>Títulos atrasados</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="aberto">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      <span>Títulos em aberto</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="pagos">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                      <span>Títulos pagos</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="parcelas_atrasadas">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                      <span>Títulos com parcelas atrasadas</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>

          <div className="space-y-4">
            {isLoading ? (
              <div className="text-center py-20 text-slate-400">Carregando títulos...</div>
            ) : titulosFiltrados.length > 0 ? (
              titulosFiltrados.map((titulo) => (
                <Card key={titulo.id} className="group bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-2xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-5">
                      <input
                        type="checkbox"
                        checked={titulosSelecionados.includes(titulo.id)}
                        onChange={() => handleSelecionarTitulo(titulo.id)}
                        className="w-5 h-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer mt-4"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-emerald-200 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <FileText className="w-7 h-7 text-emerald-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-slate-900 text-xl mb-2 truncate">{titulo.numero_titulo}</h3>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge className={`${statusColors[titulo.status]} border-0 shadow-lg px-4 py-1.5 text-sm font-semibold`}>
                                {titulo.status}
                              </Badge>
                              {titulo.status === 'Em Atraso' && titulo.atraso_dias > 0 && (
                                <Badge className="bg-red-100 text-red-800 px-3 py-1">
                                  {titulo.atraso_dias} dias de atraso
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setTituloDetalhes(titulo.id)}
                              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setTituloExcluindo(titulo)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4">
                            <p className="text-xs text-blue-700 font-medium">Cedente</p>
                            <p className="font-bold text-blue-900 text-sm mt-1 truncate">{titulo.cedente_nome}</p>
                          </div>
                          <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-xl p-4">
                            <p className="text-xs text-purple-700 font-medium">Sacado</p>
                            <p className="font-bold text-purple-900 text-sm mt-1 truncate">{titulo.sacado_nome}</p>
                          </div>
                          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-xl p-4">
                            <p className="text-xs text-emerald-700 font-medium">Valor</p>
                            <p className="font-bold text-emerald-900 text-sm mt-1">{formatarValor(titulo.valor_nominal)}</p>
                          </div>
                          <div className="bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl p-4">
                            <p className="text-xs text-slate-700 font-medium">Vencimento</p>
                            <p className="font-bold text-slate-900 text-sm mt-1">{formatarDataBR(titulo.data_vencimento)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <CardContent className="py-20">
                  <div className="text-center">
                    <AlertCircle className="w-20 h-20 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-400 text-lg">Nenhum título encontrado</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={!!tituloExcluindo} onOpenChange={() => setTituloExcluindo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão de título</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o título <strong>{tituloExcluindo?.numero_titulo}</strong>?
              <br /><br />
              Esta ação irá atualizar automaticamente em tempo real:
              <ul className="list-disc list-inside mt-2 text-sm space-y-1">
                <li>Valor em aberto do cedente</li>
                <li>Percentual de limite utilizado do cedente</li>
                <li>Valor em aberto do sacado</li>
                <li>Quantidade de títulos do sacado</li>
                <li>Métricas de health de cedente e sacado</li>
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
              disabled={excluirTituloMutation.isPending}
            >
              {excluirTituloMutation.isPending ? 'Excluindo...' : 'Excluir Título'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DetalhesTitulo 
        tituloId={tituloDetalhes} 
        open={!!tituloDetalhes} 
        onClose={() => setTituloDetalhes(null)} 
      />

      <AlertaCobrancaPreditiva
        alertas={alertasPreditivos}
        open={!!alertasPreditivos}
        onClose={handleCloseAlertaPreditivo}
      />

      <AlertDialog open={mostrarConfirmacaoExclusaoMassa} onOpenChange={setMostrarConfirmacaoExclusaoMassa}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão em massa</AlertDialogTitle>
            <AlertDialogDescription>
              Você está prestes a excluir <strong>{titulosSelecionados.length} título(s)</strong>.
              <br /><br />
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="font-semibold text-amber-900 mb-2">⚠️ Atenção: Esta ação é irreversível!</p>
                <ul className="list-disc list-inside text-sm text-amber-800 space-y-1">
                  <li>Todos os títulos selecionados serão excluídos permanentemente</li>
                  <li>Métricas de cedentes e sacados serão recalculadas automaticamente</li>
                  <li>Parcelas vinculadas também serão excluídas</li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarExclusaoMassa}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirTitulosMassaMutation.isPending}
            >
              {excluirTitulosMassaMutation.isPending ? 'Excluindo...' : `Excluir ${titulosSelecionados.length} Título(s)`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}