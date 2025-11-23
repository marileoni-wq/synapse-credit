import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Users, Search, DollarSign, AlertTriangle, TrendingUp, Trash2 } from "lucide-react";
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
import { recalcularValoresAberto } from "@/components/utils/recalcularValorAberto";
import { recalcularHealthSacados } from "@/components/utils/healthCalculator";
import { formatarValor } from "@/components/utils/formatters";
import { excluirSacadoComConsistencia, recalcularSacadosCriticos, recalcularMetricasSacado } from "@/components/utils/consistenciaDados";
import { toast } from "sonner";

const healthColors = {
  'Saudável': 'bg-emerald-500 text-white shadow-emerald-500/20',
  'Atenção': 'bg-amber-500 text-white shadow-amber-500/20',
  'Crítico': 'bg-rose-500 text-white shadow-rose-500/20',
};

export default function Sacados() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [flagFilter, setFlagFilter] = useState('todos');
  const [sacadoExcluindo, setSacadoExcluindo] = useState(null);
  const [sacadosSelecionados, setSacadosSelecionados] = useState([]);
  const [mostrarConfirmacaoExclusaoMassa, setMostrarConfirmacaoExclusaoMassa] = useState(false);

  const { data: sacadosRaw = [], isLoading } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list('-valor_em_aberto'),
    refetchInterval: 20000, // Atualização a cada 20 segundos
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
    refetchInterval: 20000,
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
    refetchInterval: 20000,
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list(),
    refetchInterval: 20000,
  });

  const sacadosBase = React.useMemo(() => 
    recalcularValoresAberto(sacadosRaw, titulos, 'sacado'),
    [sacadosRaw, titulos]
  );

  // Usar sacados do banco com health já calculado
  const sacadosEnriquecidos = React.useMemo(() => {
    return sacadosBase.map(sacado => {
      const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
      const interacoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
      
      return {
        ...sacado,
        interacoes_criticas_count: interacoesCriticas,
        is_critico_forcado: interacoesCriticas > 2,
      };
    });
  }, [sacadosBase, interacoes]);

  // Sincronização automática: recalcula health de sacados com títulos desatualizados
  React.useEffect(() => {
    const sincronizarAutomaticamente = async () => {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      
      // Identificar sacados que precisam de recálculo
      const sacadosDesatualizados = sacadosEnriquecidos.filter(sacado => {
        const titulosSacado = titulos.filter(t => t.sacado_id === sacado.id);
        
        // Verificar se há títulos que DEVERIAM estar em atraso mas não estão marcados
        const temTituloDesatualizado = titulosSacado.some(t => {
          if (t.status === 'Pago' || t.status === 'Cancelado' || !t.data_vencimento) {
            return false;
          }
          
          const dataVencimento = new Date(t.data_vencimento);
          dataVencimento.setHours(0, 0, 0, 0);
          
          // Se venceu e não está marcado como "Em Atraso"
          return dataVencimento < hoje && t.status !== 'Em Atraso';
        });
        
        // Ou se já tem título em atraso mas não está crítico
        const temTituloAtrasado = titulosSacado.some(t => t.status === 'Em Atraso');
        const naoEstaCritico = sacado.health_sacado !== 'Crítico';
        
        return temTituloDesatualizado || (temTituloAtrasado && naoEstaCritico);
      });

      if (sacadosDesatualizados.length > 0) {
        console.log('🔄 Sincronização automática: encontrados', sacadosDesatualizados.length, 'sacados desatualizados');
        
        for (const sacado of sacadosDesatualizados) {
          await recalcularMetricasSacado(sacado.id);
        }

        // Atualizar dados e recarregar página
        await queryClient.invalidateQueries({ queryKey: ['sacados'] });
        await queryClient.invalidateQueries({ queryKey: ['cedentes'] });
        await queryClient.invalidateQueries({ queryKey: ['titulos'] });
        
        toast.success('Health atualizado automaticamente');
        setTimeout(() => window.location.reload(), 1000);
      }
    };

    if (sacadosEnriquecidos.length > 0 && titulos.length > 0) {
      sincronizarAutomaticamente();
    }
  }, []);

  const excluirSacadoMutation = useMutation({
    mutationFn: async (sacado) => {
      await excluirSacadoComConsistencia(sacado);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      toast.success('Sacado e todos os dados relacionados foram excluídos!');
      setSacadoExcluindo(null);
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao excluir sacado');
      setSacadoExcluindo(null);
    },
  });

  const excluirSacadosMassaMutation = useMutation({
    mutationFn: async (sacadosParaExcluir) => {
      for (const sacado of sacadosParaExcluir) {
        await excluirSacadoComConsistencia(sacado);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      toast.success(`${sacadosSelecionados.length} sacados excluídos com sucesso!`);
      setSacadosSelecionados([]);
      setMostrarConfirmacaoExclusaoMassa(false);
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao excluir sacados');
      setMostrarConfirmacaoExclusaoMassa(false);
    },
  });

  const sincronizarHealthMutation = useMutation({
    mutationFn: async () => {
      console.clear(); // Limpar console para melhor visualização
      console.log('');
      console.log('╔═══════════════════════════════════════════════════╗');
      console.log('║  🚀 INICIANDO SINCRONIZAÇÃO DE HEALTH            ║');
      console.log('╚═══════════════════════════════════════════════════╝');
      console.log('');
      console.log('Total de sacados a processar:', sacadosRaw.length);
      console.log('');
      
      for (let i = 0; i < sacadosRaw.length; i++) {
        const sacado = sacadosRaw[i];
        console.log(`[${i + 1}/${sacadosRaw.length}] Processando: ${sacado.nome}`);
        await recalcularMetricasSacado(sacado.id);
        console.log('');
      }
      
      console.log('╔═══════════════════════════════════════════════════╗');
      console.log('║  ✅ SINCRONIZAÇÃO CONCLUÍDA                       ║');
      console.log('╚═══════════════════════════════════════════════════╝');
    },
    onSuccess: () => {
      toast.success('Health sincronizado! Recarregando página...');
      // Forçar reload completo da página para garantir dados atualizados
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    },
    onError: (error) => {
      console.error('');
      console.error('╔═══════════════════════════════════════════════════╗');
      console.error('║  ❌ ERRO NA SINCRONIZAÇÃO                         ║');
      console.error('╚═══════════════════════════════════════════════════╝');
      console.error('');
      console.error('Erro:', error);
      toast.error('Erro ao sincronizar health: ' + error.message);
    },
  });

  const handleSelecionarTodos = () => {
    if (sacadosSelecionados.length === sacadosFiltrados.length) {
      setSacadosSelecionados([]);
    } else {
      setSacadosSelecionados(sacadosFiltrados.map(s => s.id));
    }
  };

  const handleSelecionarSacado = (sacadoId) => {
    setSacadosSelecionados(prev => 
      prev.includes(sacadoId) 
        ? prev.filter(id => id !== sacadoId)
        : [...prev, sacadoId]
    );
  };

  const handleExcluirSelecionados = () => {
    if (sacadosSelecionados.length === 0) return;
    setMostrarConfirmacaoExclusaoMassa(true);
  };

  const confirmarExclusaoMassa = () => {
    const sacadosParaExcluir = sacadosEnriquecidos.filter(s => sacadosSelecionados.includes(s.id));
    excluirSacadosMassaMutation.mutate(sacadosParaExcluir);
  };

  const sacadosFiltrados = sacadosEnriquecidos.filter(s => {
    const matchSearch = s.nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       s.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchFlag = flagFilter === 'todos' || 
                     (flagFilter === 'critico' && s.health_sacado === 'Crítico') ||
                     (flagFilter === 'atencao' && s.health_sacado === 'Atenção') ||
                     (flagFilter === 'saudavel' && s.health_sacado === 'Saudável');
    return matchSearch && matchFlag;
  });

  const valorTotalAberto = sacadosEnriquecidos.reduce((sum, s) => sum + (s.valor_em_aberto || 0), 0);
  const sacadosCriticos = sacadosEnriquecidos.filter(s => s.health_sacado === 'Crítico').length;
  const sacadosAtencao = sacadosEnriquecidos.filter(s => s.health_sacado === 'Atenção').length;
  const sacadosSaudaveis = sacadosEnriquecidos.filter(s => s.health_sacado === 'Saudável').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-700 flex items-center justify-center shadow-xl shadow-purple-500/20">
                <Users className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Sacados</h1>
                <p className="text-slate-600 mt-1">Monitoramento de devedores da carteira</p>
              </div>
            </div>
            <Button
              onClick={() => sincronizarHealthMutation.mutate()}
              disabled={sincronizarHealthMutation.isPending}
              className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white"
            >
              {sincronizarHealthMutation.isPending ? 'Sincronizando...' : 'Sincronizar Health'}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm overflow-hidden relative group hover:shadow-2xl transition-all duration-300">
              <div className="absolute top-0 right-0 w-24 h-24 bg-slate-100 rounded-full -mr-12 -mt-12 group-hover:scale-110 transition-transform"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                    <Users className="w-6 h-6 text-slate-600" />
                  </div>
                </div>
                <p className="text-sm text-slate-600 font-medium mb-1">Total Sacados</p>
                <p className="text-4xl font-bold text-slate-900">{sacadosEnriquecidos.length}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-blue-100 text-sm font-medium mb-1">Valor em Aberto</p>
                <p className="text-4xl font-bold">{formatarValor(valorTotalAberto)}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-emerald-100 text-sm font-medium mb-1">Saudáveis</p>
                <p className="text-4xl font-bold">{sacadosSaudaveis}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-red-100 text-sm font-medium mb-1">Críticos</p>
                <p className="text-4xl font-bold">{sacadosCriticos}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="p-5 bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={sacadosFiltrados.length > 0 && sacadosSelecionados.length === sacadosFiltrados.length}
                  onChange={handleSelecionarTodos}
                  className="w-5 h-5 rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                />
                <span className="text-sm text-slate-700 font-medium">
                  {sacadosSelecionados.length > 0 
                    ? `${sacadosSelecionados.length} sacado(s) selecionado(s)`
                    : 'Selecionar todos'}
                </span>
                {sacadosSelecionados.length > 0 && (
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
                  placeholder="Buscar sacado ou cedente..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 border-slate-200 focus:border-purple-500 focus:ring-purple-500 h-12"
                />
              </div>
              <Select value={flagFilter} onValueChange={setFlagFilter}>
                <SelectTrigger className="border-slate-200 h-12">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="critico">Críticos</SelectItem>
                  <SelectItem value="atencao">Atenção</SelectItem>
                  <SelectItem value="saudavel">Saudáveis</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>

          <div className="grid gap-5">
            {isLoading ? (
              <div className="text-center py-20 text-slate-400">Carregando sacados...</div>
            ) : sacadosFiltrados.length > 0 ? (
              sacadosFiltrados.map((sacado) => {
                const health = sacado.health_sacado;
                return (
                  <Card 
                    key={sacado.id} 
                    className="group bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden cursor-pointer"
                    onClick={() => navigate(`${createPageUrl('DetalhesSacado')}?id=${sacado.id}`)}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start gap-5">
                        <input
                          type="checkbox"
                          checked={sacadosSelecionados.includes(sacado.id)}
                          onChange={() => handleSelecionarSacado(sacado.id)}
                          className="w-5 h-5 rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer mt-4"
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="w-14 h-14 bg-gradient-to-br from-purple-100 to-purple-200 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                          <Users className="w-7 h-7 text-purple-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4 mb-3">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-slate-900 text-xl truncate group-hover:text-purple-600 transition-colors">
                                {sacado.nome}
                              </h3>
                              <p className="text-sm text-slate-600 truncate mt-1">Cedente: {sacado.cedente_nome}</p>
                              {sacado.is_critico_forcado && (
                                <p className="text-xs text-rose-600 font-medium mt-1">
                                  ⚠️ +{sacado.interacoes_criticas_count} interações críticas
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-3 flex-shrink-0">
                              <Badge className={`${healthColors[health]} border-0 shadow-lg px-4 py-1.5 text-sm font-semibold`}>
                                {health}
                              </Badge>
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={(e) => {
                                  e.preventDefault(); // Prevents default button behavior (e.g. form submission, though not applicable here, it's good practice)
                                  e.stopPropagation(); // Stops the event from bubbling up to the Card's onClick
                                  setSacadoExcluindo(sacado);
                                }}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-4">
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4">
                              <span className="text-xs text-blue-700 font-medium">Valor em aberto</span>
                              <p className="font-bold text-blue-900 text-lg mt-1">
                                {formatarValor(sacado.valor_em_aberto || 0)}
                              </p>
                            </div>
                            <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 rounded-xl p-4">
                              <span className="text-xs text-amber-700 font-medium">Índice atrito</span>
                              <p className="font-bold text-amber-900 text-lg mt-1">
                                {(sacado.indice_atrito || 0).toFixed(0)}
                              </p>
                            </div>
                            <div className="bg-gradient-to-br from-rose-50 to-rose-100/50 rounded-xl p-4">
                              <span className="text-xs text-rose-700 font-medium">% Problemáticos</span>
                              <p className="font-bold text-rose-900 text-lg mt-1">
                                {(sacado.percentual_problematicos || 0).toFixed(0)}%
                              </p>
                            </div>
                            <div className="bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl p-4">
                              <span className="text-xs text-slate-700 font-medium">Títulos</span>
                              <p className="font-bold text-slate-900 text-lg mt-1">
                                {sacado.quantidade_titulos_total || 0}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            ) : (
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <CardContent className="py-20">
                  <div className="text-center">
                    <Users className="w-20 h-20 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-400 text-lg">Nenhum sacado encontrado com os filtros aplicados</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={!!sacadoExcluindo} onOpenChange={() => setSacadoExcluindo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão de sacado</AlertDialogTitle>
            <AlertDialogDescription>
              Você está prestes a excluir o sacado <strong>{sacadoExcluindo?.nome}</strong>.
              <br /><br />
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="font-semibold text-amber-900 mb-2">⚠️ Esta ação é irreversível e irá excluir automaticamente:</p>
                <ul className="list-disc list-inside text-sm text-amber-800 space-y-1">
                  <li>Todos os títulos e parcelas do sacado</li>
                  <li>Todas as interações, notas e tarefas vinculadas</li>
                  <li>As métricas do cedente serão recalculadas automaticamente</li>
                </ul>
              </div>
              <br />
              Tem certeza que deseja continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => excluirSacadoMutation.mutate(sacadoExcluindo)}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirSacadoMutation.isPending}
            >
              {excluirSacadoMutation.isPending ? 'Excluindo...' : 'Excluir Sacado'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={mostrarConfirmacaoExclusaoMassa} onOpenChange={setMostrarConfirmacaoExclusaoMassa}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão em massa</AlertDialogTitle>
            <AlertDialogDescription>
              Você está prestes a excluir <strong>{sacadosSelecionados.length} sacado(s)</strong>.
              <br /><br />
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="font-semibold text-amber-900 mb-2">⚠️ Atenção: Esta ação é irreversível!</p>
                <ul className="list-disc list-inside text-sm text-amber-800 space-y-1">
                  <li>Todos os sacados selecionados serão excluídos permanentemente</li>
                  <li>Todos os títulos, parcelas e dados relacionados também serão excluídos</li>
                  <li>Métricas dos cedentes serão recalculadas automaticamente</li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarExclusaoMassa}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirSacadosMassaMutation.isPending}
            >
              {excluirSacadosMassaMutation.isPending ? 'Excluindo...' : `Excluir ${sacadosSelecionados.length} Sacado(s)`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}