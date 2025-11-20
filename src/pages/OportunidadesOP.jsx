import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { TrendingUp, Search, Filter, Eye, Calendar, DollarSign, AlertCircle, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatarValor } from "@/components/utils/formatters";

const healthColors = {
  'Saudável': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-rose-100 text-rose-800 border-rose-200',
};

const prioridadeColors = {
  'Alta': 'bg-red-500 text-white',
  'Média': 'bg-amber-500 text-white',
  'Baixa': 'bg-blue-500 text-white',
};

export default function OportunidadesOP() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [prioridadeFilter, setPrioridadeFilter] = useState('todas');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [periodoFilter, setPeriodoFilter] = useState('todos');
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem('hasSeenOportunidadesWelcome');
    if (!hasSeenWelcome) {
      setShowWelcome(true);
      localStorage.setItem('hasSeenOportunidadesWelcome', 'true');
    }
  }, []);

  const gerarOportunidadesMutation = useMutation({
    mutationFn: () => base44.functions.invoke('gerarOportunidadesComerciais', {}),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['oportunidades'] });
      toast.success(response.data.mensagem || 'Oportunidades atualizadas!');
    },
    onError: () => {
      toast.error('Erro ao gerar oportunidades');
    },
  });

  const { data: oportunidades = [], isLoading } = useQuery({
    queryKey: ['oportunidades'],
    queryFn: () => base44.entities.Oportunidade.list('-data_geracao'),
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  // Agregar oportunidades por cedente
  const oportunidadesPorCedente = React.useMemo(() => {
    const mapa = {};
    
    oportunidades.forEach(op => {
      if (!mapa[op.cedente_id]) {
        const cedente = cedentes.find(c => c.id === op.cedente_id);
        mapa[op.cedente_id] = {
          cedente_id: op.cedente_id,
          cedente_nome: op.cedente_nome || cedente?.nome || 'Cedente desconhecido',
          health: cedente?.health_cedente || 'Atenção',
          oportunidades: [],
          total_oportunidades: 0,
          valor_potencial_total: 0,
          oportunidades_alta: 0,
          oportunidades_novas: 0,
        };
      }
      
      mapa[op.cedente_id].oportunidades.push(op);
      mapa[op.cedente_id].total_oportunidades += 1;
      mapa[op.cedente_id].valor_potencial_total += op.valor_potencial || 0;
      if (op.prioridade === 'Alta') mapa[op.cedente_id].oportunidades_alta += 1;
      if (op.status === 'Nova') mapa[op.cedente_id].oportunidades_novas += 1;
    });
    
    return Object.values(mapa);
  }, [oportunidades, cedentes]);

  const cedentesFiltrados = oportunidadesPorCedente.filter(item => {
    const matchSearch = item.cedente_nome.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchPrioridade = prioridadeFilter === 'todas' || 
      item.oportunidades.some(op => op.prioridade === prioridadeFilter);
    
    const matchStatus = statusFilter === 'todos' || 
      item.oportunidades.some(op => op.status === statusFilter);
    
    const matchPeriodo = periodoFilter === 'todos' || (() => {
      const hoje = new Date();
      const diasLimite = periodoFilter === '30' ? 30 : periodoFilter === '60' ? 60 : 90;
      const dataLimite = new Date();
      dataLimite.setDate(hoje.getDate() + diasLimite);
      
      return item.oportunidades.some(op => {
        if (!op.mes_inicio) return false;
        const dataInicio = new Date(op.mes_inicio);
        return dataInicio <= dataLimite;
      });
    })();
    
    return matchSearch && matchPrioridade && matchStatus && matchPeriodo;
  });

  const totalOportunidades = oportunidades.length;
  const totalNovas = oportunidades.filter(o => o.status === 'Nova').length;
  const totalAlta = oportunidades.filter(o => o.prioridade === 'Alta').length;
  const valorTotalPotencial = oportunidades.reduce((sum, o) => sum + (o.valor_potencial || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      {showWelcome && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md shadow-2xl relative animate-in fade-in slide-in-from-bottom-4 duration-300">
            <button
              onClick={() => setShowWelcome(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">Pronto para estar um passo à frente?</h2>
              <p className="text-slate-600 leading-relaxed">
                Este módulo foi projetado especialmente para <strong>inteligência comercial</strong>. 
                Aqui você encontra oportunidades de operação baseadas em análise de vencimentos, 
                calendário de recebíveis e momentos ideais para abordar seus cedentes.
              </p>
              <p className="text-sm text-blue-600 font-medium">
                Análise preditiva + timing perfeito = operações de sucesso
              </p>
              <Button
                onClick={() => setShowWelcome(false)}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                Vamos lá!
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-xl shadow-blue-500/20">
                <TrendingUp className="w-6 h-6 md:w-7 md:h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-4xl font-bold text-slate-900 tracking-tight">Oportunidades OP</h1>
                <p className="text-sm md:text-base text-slate-600 mt-1">Inteligência comercial: análise de vencimentos e timing de operações</p>
              </div>
            </div>
            <Button
              onClick={() => gerarOportunidadesMutation.mutate()}
              disabled={gerarOportunidadesMutation.isPending}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              {gerarOportunidadesMutation.isPending ? (
                <>
                  <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                  Analisando...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Atualizar Oportunidades
                </>
              )}
            </Button>
          </div>

          {/* KPIs Gerais */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm overflow-hidden relative group hover:shadow-2xl transition-all duration-300">
              <div className="absolute top-0 right-0 w-24 h-24 bg-slate-100 rounded-full -mr-12 -mt-12 group-hover:scale-110 transition-transform"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 font-medium">Total de Oportunidades</p>
                    <p className="text-4xl font-bold text-slate-900 mt-1">{totalOportunidades}</p>
                  </div>
                  <TrendingUp className="w-12 h-12 text-blue-500 opacity-20" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-emerald-100 text-sm font-medium">Novas</p>
                    <p className="text-4xl font-bold mt-1">{totalNovas}</p>
                  </div>
                  <AlertCircle className="w-12 h-12 text-white opacity-30" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-red-500 to-red-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-100 text-sm font-medium">Alta Prioridade</p>
                    <p className="text-4xl font-bold mt-1">{totalAlta}</p>
                  </div>
                  <AlertCircle className="w-12 h-12 text-white opacity-30" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-medium">Valor Potencial</p>
                    <p className="text-3xl font-bold mt-1">{formatarValor(valorTotalPotencial)}</p>
                  </div>
                  <DollarSign className="w-12 h-12 text-white opacity-30" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filtros */}
          <Card className="p-5 bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <div className="grid md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  placeholder="Buscar cedente..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 h-12 border-slate-200 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <Select value={prioridadeFilter} onValueChange={setPrioridadeFilter}>
                <SelectTrigger className="h-12 border-slate-200">
                  <SelectValue placeholder="Prioridade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as Prioridades</SelectItem>
                  <SelectItem value="Alta">Alta</SelectItem>
                  <SelectItem value="Média">Média</SelectItem>
                  <SelectItem value="Baixa">Baixa</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-12 border-slate-200">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Status</SelectItem>
                  <SelectItem value="Nova">Nova</SelectItem>
                  <SelectItem value="Em análise">Em análise</SelectItem>
                  <SelectItem value="Proposta enviada">Proposta enviada</SelectItem>
                  <SelectItem value="Contato realizado">Contato realizado</SelectItem>
                  <SelectItem value="Convertida">Convertida</SelectItem>
                  <SelectItem value="Arquivada">Arquivada</SelectItem>
                </SelectContent>
              </Select>
              <Select value={periodoFilter} onValueChange={setPeriodoFilter}>
                <SelectTrigger className="h-12 border-slate-200">
                  <SelectValue placeholder="Período" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Períodos</SelectItem>
                  <SelectItem value="30">Próximos 30 dias</SelectItem>
                  <SelectItem value="60">Próximos 60 dias</SelectItem>
                  <SelectItem value="90">Próximos 90 dias</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>

          {/* Lista de Cedentes com Oportunidades */}
          <div className="grid gap-5">
            {isLoading ? (
              <div className="text-center py-20 text-slate-400">Carregando oportunidades...</div>
            ) : cedentesFiltrados.length > 0 ? (
              cedentesFiltrados.map((item) => (
                <Card key={item.cedente_id} className="group bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-2xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-5">
                      <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-blue-200 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <TrendingUp className="w-7 h-7 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-slate-900 text-xl mb-2 truncate">{item.cedente_nome}</h3>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge className={`${healthColors[item.health]} border-0 shadow-lg px-4 py-1.5 text-sm font-semibold`}>
                                {item.health}
                              </Badge>
                              {item.oportunidades_alta > 0 && (
                                <Badge className="bg-red-600 text-white border-0 shadow-lg px-3 py-1">
                                  {item.oportunidades_alta} Alta Prioridade
                                </Badge>
                              )}
                              {item.oportunidades_novas > 0 && (
                                <Badge variant="outline" className="border-2 border-emerald-300 text-emerald-700 px-3 py-1">
                                  {item.oportunidades_novas} Novas
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                          <div className="bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl p-4">
                            <p className="text-xs text-slate-600 font-medium">Total de Oportunidades</p>
                            <p className="font-bold text-slate-900 text-lg mt-1">{item.total_oportunidades}</p>
                          </div>
                          <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4">
                            <p className="text-xs text-blue-700 font-medium">Valor Potencial</p>
                            <p className="font-bold text-blue-900 text-lg mt-1">
                              {formatarValor(item.valor_potencial_total)}
                            </p>
                          </div>
                          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-xl p-4">
                            <p className="text-xs text-emerald-700 font-medium">Concentração</p>
                            <p className="font-bold text-emerald-900 text-sm mt-1">
                              {item.oportunidades[0]?.periodo_relevante || 'N/A'}
                            </p>
                          </div>
                        </div>
                        <div className="mt-4">
                          <Link to={`${createPageUrl('DetalhesOportunidades')}?cedente_id=${item.cedente_id}`}>
                            <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg shadow-blue-500/30">
                              <Eye className="w-4 h-4 mr-2" />
                              Ver Oportunidades
                            </Button>
                          </Link>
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
                    <p className="text-slate-400 text-lg">
                      Nenhuma oportunidade encontrada com os filtros aplicados
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}