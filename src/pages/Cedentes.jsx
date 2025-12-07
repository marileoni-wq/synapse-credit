import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Building2, Search, Plus, Upload, TrendingUp, AlertTriangle, Edit, Trash2 } from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import UploadCedentes from "../components/upload/UploadCedentes";
import EditarCedenteModal from "../components/cedentes/EditarCedenteModal";
import { toast } from "sonner";
import { excluirCedenteComConsistencia } from "@/components/utils/consistenciaDados";
import { formatarValor } from "@/components/utils/formatters";

const healthColors = {
  'Saudável': 'bg-emerald-500 text-white shadow-emerald-500/20',
  'Atenção': 'bg-amber-500 text-white shadow-amber-500/20',
  'Crítico': 'bg-rose-500 text-white shadow-rose-500/20',
};

export default function Cedentes() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [healthFilter, setHealthFilter] = useState('todos');
  const [arquetipoFilter, setArquetipoFilter] = useState('todos');
  const [showUpload, setShowUpload] = useState(false);
  const [cedenteEditando, setCedenteEditando] = useState(null);
  const [cedenteExcluindo, setCedenteExcluindo] = useState(null);
  const [cedentesSelecionados, setCedentesSelecionados] = useState([]);
  const [mostrarConfirmacaoExclusaoMassa, setMostrarConfirmacaoExclusaoMassa] = useState(false);

  const { data: cedentesRaw = [], isLoading } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list('-valor_em_aberto'),
    refetchInterval: 20000, // Atualização a cada 20 segundos
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
    refetchInterval: 20000,
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list(),
    refetchInterval: 20000,
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
    refetchInterval: 20000,
  });

  // Usar sacados diretamente do banco (já com health calculado)

  // Usar cedentes diretamente do banco com health já calculado
  // Sacados Críticos: apenas aqueles COM títulos/parcelas EM ATRASO (não pagos)
  const cedentes = React.useMemo(() => {
    // Buscar todas as parcelas para verificar atrasos reais
    const todasParcelas = []; // Será preenchido pela query de parcelas se disponível
    
    return cedentesRaw.map(cedente => {
      const titulosCedente = titulos.filter(t => t.cedente_id === cedente.id);
      const valorEmAberto = titulosCedente
        .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
        .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
      
      const percentualLimiteUtilizado = cedente.limite_credito > 0
        ? (valorEmAberto / cedente.limite_credito) * 100
        : 0;

      const sacadosCedente = sacados.filter(s => s.cedente_id === cedente.id);
      const quantidadeSacados = sacadosCedente.length;
      
      // Contar sacados críticos APENAS se tiverem títulos EM ATRASO (não pagos)
      const sacadosCriticos = sacadosCedente.filter(sacado => {
        const titulosSacado = titulosCedente.filter(t => t.sacado_id === sacado.id);
        const titulosEmAtraso = titulosSacado.filter(t => t.status === 'Em Atraso');
        return titulosEmAtraso.length > 0;
      }).length;

      return {
        ...cedente,
        valor_em_aberto: valorEmAberto,
        percentual_limite_utilizado: percentualLimiteUtilizado,
        quantidade_sacados: quantidadeSacados,
        sacados_criticos: sacadosCriticos,
      };
    });
  }, [cedentesRaw, titulos, sacados]);

  // Calcular total de sacados críticos do banco
  const totalSacadosCriticos = React.useMemo(() => {
    return sacados.filter(sacado => sacado.health_sacado === 'Crítico').length;
  }, [sacados]);

  const totalSacados = sacados.length;
  const percentualSacadosCriticos = totalSacados > 0 ? (totalSacadosCriticos / totalSacados) * 100 : 0;

  const excluirMutation = useMutation({
    mutationFn: async (id) => {
      await excluirCedenteComConsistencia(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
      toast.success('Cedente e dados relacionados excluídos com sucesso!');
      setCedenteExcluindo(null);
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao excluir cedente');
      setCedenteExcluindo(null);
    },
  });

  const excluirCedentesMassaMutation = useMutation({
    mutationFn: async (cedentesIds) => {
      for (const id of cedentesIds) {
        await excluirCedenteComConsistencia(id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
      toast.success(`${cedentesSelecionados.length} cedentes excluídos com sucesso!`);
      setCedentesSelecionados([]);
      setMostrarConfirmacaoExclusaoMassa(false);
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao excluir cedentes');
      setMostrarConfirmacaoExclusaoMassa(false);
    },
  });

  const sincronizarHealthMutation = useMutation({
    mutationFn: async () => {
      // Calcular health via healthEngine
      for (const cedente of cedentesRaw) {
        await base44.functions.invoke('healthEngine', {
          tipo: 'cedente',
          entidade_id: cedente.id
        });
      }
      for (const sacado of sacados) {
        await base44.functions.invoke('healthEngine', {
          tipo: 'sacado',
          entidade_id: sacado.id
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      toast.success('Health scores sincronizados com sucesso!');
    },
    onError: (error) => {
      toast.error('Erro ao sincronizar health scores');
    },
  });

  const handleSelecionarTodos = () => {
    if (cedentesSelecionados.length === cedentesFiltrados.length) {
      setCedentesSelecionados([]);
    } else {
      setCedentesSelecionados(cedentesFiltrados.map(c => c.id));
    }
  };

  const handleSelecionarCedente = (cedenteId) => {
    setCedentesSelecionados(prev => 
      prev.includes(cedenteId) 
        ? prev.filter(id => id !== cedenteId)
        : [...prev, cedenteId]
    );
  };

  const handleExcluirSelecionados = () => {
    if (cedentesSelecionados.length === 0) return;
    setMostrarConfirmacaoExclusaoMassa(true);
  };

  const confirmarExclusaoMassa = () => {
    excluirCedentesMassaMutation.mutate(cedentesSelecionados);
  };

  const cedentesFiltrados = cedentes.filter(c => {
    const matchSearch = c.nome?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchHealth = healthFilter === 'todos' || c.health_cedente === healthFilter;
    const matchArquetipo = arquetipoFilter === 'todos' || c.arquetipo_sugerido === arquetipoFilter;
    return matchSearch && matchHealth && matchArquetipo;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      <div className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center shadow-xl shadow-blue-500/20">
                <Building2 className="w-6 h-6 md:w-7 md:h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-4xl font-bold text-slate-900 tracking-tight">Cedentes</h1>
                <p className="text-sm md:text-base text-slate-600 mt-1">Gestão inteligente da carteira de cedentes</p>
              </div>
            </div>
            <div className="flex gap-2 md:gap-3 w-full md:w-auto">
              <Button
                onClick={() => sincronizarHealthMutation.mutate()}
                disabled={sincronizarHealthMutation.isPending}
                variant="outline"
                className="border-emerald-300 hover:bg-emerald-50 text-emerald-700"
                size="sm"
              >
                {sincronizarHealthMutation.isPending ? 'Sincronizando...' : 'Sincronizar Health'}
              </Button>
              <Button
                onClick={() => setShowUpload(true)}
                variant="outline"
                className="border-blue-300 hover:bg-blue-50 flex-1 md:flex-none"
                size="sm"
              >
                <Upload className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Upload em Massa</span>
                <span className="sm:hidden">Upload</span>
              </Button>
              <Link to={createPageUrl('CadastrarCedente')} className="flex-1 md:flex-none">
                <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg shadow-blue-500/30 w-full" size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Novo
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm overflow-hidden relative group hover:shadow-2xl transition-all duration-300">
              <div className="absolute top-0 right-0 w-24 h-24 bg-slate-100 rounded-full -mr-12 -mt-12 group-hover:scale-110 transition-transform"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 font-medium">Total</p>
                    <p className="text-4xl font-bold text-slate-900 mt-1">{cedentes.length}</p>
                  </div>
                  <Building2 className="w-12 h-12 text-blue-500 opacity-20" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-emerald-100 text-sm font-medium">Saudáveis</p>
                    <p className="text-4xl font-bold mt-1">
                      {cedentes.filter(c => c.health_cedente === 'Saudável').length}
                    </p>
                  </div>
                  <TrendingUp className="w-12 h-12 text-white opacity-30" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100 text-sm font-medium">Atenção</p>
                    <p className="text-4xl font-bold mt-1">
                      {cedentes.filter(c => c.health_cedente === 'Atenção').length}
                    </p>
                  </div>
                  <AlertTriangle className="w-12 h-12 text-white opacity-30" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-100 text-sm font-medium">Críticos</p>
                    <p className="text-4xl font-bold mt-1">
                      {cedentes.filter(c => c.health_cedente === 'Crítico').length}
                    </p>
                  </div>
                  <AlertTriangle className="w-12 h-12 text-white opacity-30" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="p-5 bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={cedentesFiltrados.length > 0 && cedentesSelecionados.length === cedentesFiltrados.length}
                  onChange={handleSelecionarTodos}
                  className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-sm text-slate-700 font-medium">
                  {cedentesSelecionados.length > 0 
                    ? `${cedentesSelecionados.length} cedente(s) selecionado(s)`
                    : 'Selecionar todos'}
                </span>
                {cedentesSelecionados.length > 0 && (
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
            <div className="grid md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  placeholder="Buscar cedente..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 h-12 border-slate-200 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <Select value={healthFilter} onValueChange={setHealthFilter}>
                <SelectTrigger className="h-12 border-slate-200">
                  <SelectValue placeholder="Health Score" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="Saudável">Saudável</SelectItem>
                  <SelectItem value="Atenção">Atenção</SelectItem>
                  <SelectItem value="Crítico">Crítico</SelectItem>
                </SelectContent>
              </Select>
              <Select value={arquetipoFilter} onValueChange={setArquetipoFilter}>
                <SelectTrigger className="h-12 border-slate-200">
                  <SelectValue placeholder="Arquétipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="Expansão Estruturada">Expansão Estruturada</SelectItem>
                  <SelectItem value="Conservador Consistente">Conservador Consistente</SelectItem>
                  <SelectItem value="Sensível a Condições">Sensível a Condições</SelectItem>
                  <SelectItem value="Transacional de Baixo Engajamento">Transacional</SelectItem>
                  <SelectItem value="Crítico em Ajuste">Crítico em Ajuste</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>

          <div className="grid gap-5">
            {isLoading ? (
              <div className="text-center py-20 text-slate-400">Carregando cedentes...</div>
            ) : cedentesFiltrados.length > 0 ? (
              cedentesFiltrados.map((cedente) => (
                <Card key={cedente.id} className="group bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-2xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-5">
                      <input
                        type="checkbox"
                        checked={cedentesSelecionados.includes(cedente.id)}
                        onChange={() => handleSelecionarCedente(cedente.id)}
                        className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer mt-4"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-blue-200 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <Building2 className="w-7 h-7 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link to={`${createPageUrl('DetalhesCedente')}?id=${cedente.id}`}>
                          <div className="flex items-start justify-between gap-4 mb-3">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-slate-900 text-xl mb-2 truncate hover:text-blue-600 transition-colors">{cedente.nome}</h3>
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge className={`${healthColors[cedente.health_cedente]} border-0 shadow-lg px-4 py-1.5 text-sm font-semibold`}>
                                  {cedente.health_cedente}
                                </Badge>
                                {cedente.limite_bloqueado && (
                                  <Badge className="bg-rose-600 text-white border-0 shadow-lg px-3 py-1">
                                    🔒 Limite Bloqueado
                                  </Badge>
                                )}
                                <Badge variant="outline" className="border-2 border-slate-300 text-slate-700 px-3 py-1">
                                  {cedente.arquetipo_sugerido}
                                </Badge>
                                {cedente.status_atividade !== 'Ativo' && (
                                  <Badge variant="outline" className="border-2 border-amber-300 text-amber-700 px-3 py-1">
                                    {cedente.status_atividade}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </Link>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
                          <div className="bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl p-4">
                            <p className="text-xs text-slate-600 font-medium">Limite</p>
                            <p className="font-bold text-slate-900 text-lg mt-1">
                              {formatarValor(cedente.limite_credito ?? 0)}
                            </p>
                          </div>
                          <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4">
                            <p className="text-xs text-blue-700 font-medium">Em Aberto</p>
                            <p className="font-bold text-blue-900 text-lg mt-1">
                              {formatarValor(cedente.valor_em_aberto || 0)}
                            </p>
                          </div>
                          <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 rounded-xl p-4">
                            <p className="text-xs text-amber-700 font-medium">% Utilizado</p>
                            <p className="font-bold text-amber-900 text-lg mt-1">
                              {(cedente.percentual_limite_utilizado || 0).toFixed(0)}%
                            </p>
                          </div>
                          <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-xl p-4">
                            <p className="text-xs text-purple-700 font-medium">Sacados</p>
                            <p className="font-bold text-purple-900 text-lg mt-1">
                              {cedente.quantidade_sacados || 0}
                            </p>
                          </div>
                          <div className="bg-gradient-to-br from-rose-50 to-rose-100/50 rounded-xl p-4">
                            <p className="text-xs text-rose-700 font-medium">Sacados Críticos</p>
                            <p className="font-bold text-rose-900 text-lg mt-1">
                              {cedente.sacados_criticos || 0}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCedenteEditando(cedente);
                          }}
                          className="hover:bg-blue-50 border-blue-200"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCedenteExcluindo(cedente);
                          }}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <CardContent className="py-20">
                  <div className="text-center">
                    <Building2 className="w-20 h-20 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-400 text-lg">
                      Nenhum cedente encontrado com os filtros aplicados
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload em Massa de Cedentes</DialogTitle>
          </DialogHeader>
          <UploadCedentes onClose={() => setShowUpload(false)} />
        </DialogContent>
      </Dialog>

      {cedenteEditando && (
        <EditarCedenteModal
          cedente={cedenteEditando}
          onClose={() => setCedenteEditando(null)}
          onSuccess={() => {
            setCedenteEditando(null);
            queryClient.invalidateQueries({ queryKey: ['cedentes'] });
          }}
        />
      )}

      <AlertDialog open={!!cedenteExcluindo} onOpenChange={() => setCedenteExcluindo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão de cedente</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o cedente <strong>{cedenteExcluindo?.nome}</strong>?
              <br /><br />
              <strong>Atenção:</strong> Esta operação só pode ser realizada se não houver títulos ou sacados vinculados.
              <br /><br />
              Ao excluir, serão removidos automaticamente:
              <ul className="list-disc list-inside mt-2 text-sm space-y-1">
                <li>Todas as interações registradas para este cedente</li>
                <li>Todos os alertas gerados para este cedente</li>
                <li>Registros históricos relacionados</li>
              </ul>
              <br />
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => excluirMutation.mutate(cedenteExcluindo.id)}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirMutation.isPending}
            >
              {excluirMutation.isPending ? 'Excluindo...' : 'Excluir Cedente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={mostrarConfirmacaoExclusaoMassa} onOpenChange={setMostrarConfirmacaoExclusaoMassa}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão em massa</AlertDialogTitle>
            <AlertDialogDescription>
              Você está prestes a excluir <strong>{cedentesSelecionados.length} cedente(s)</strong>.
              <br /><br />
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="font-semibold text-amber-900 mb-2">⚠️ Atenção: Esta ação é irreversível!</p>
                <ul className="list-disc list-inside text-sm text-amber-800 space-y-1">
                  <li>Todos os cedentes selecionados serão excluídos permanentemente</li>
                  <li>Todos os sacados, títulos e dados relacionados também serão excluídos</li>
                  <li>Esta operação pode levar alguns segundos</li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarExclusaoMassa}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirCedentesMassaMutation.isPending}
            >
              {excluirCedentesMassaMutation.isPending ? 'Excluindo...' : `Excluir ${cedentesSelecionados.length} Cedente(s)`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
        </AlertDialog>
        </div>
        );
        }