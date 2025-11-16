import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { FileBarChart, Download, Calendar, Filter, TrendingUp, AlertCircle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format, parseISO, isWithinInterval } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatarValor } from "@/components/utils/formatters";
import ExportacaoRelatorios from "../components/relatorios/ExportacaoRelatorios";
import GraficosFinanceiros from "../components/relatorios/GraficosFinanceiros";

const statusColors = {
  'Pago': 'bg-emerald-500 text-white',
  'Aberto': 'bg-blue-500 text-white',
  'Em Atraso': 'bg-rose-500 text-white',
  'Cancelado': 'bg-slate-400 text-white',
};

export default function RelatoriosFinanceiros() {
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [cedenteFilter, setCedenteFilter] = useState('todos');
  const [sacadoFilter, setSacadoFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');

  const { data: titulos = [], isLoading: loadingTitulos } = useQuery({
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

  const { data: parcelas = [] } = useQuery({
    queryKey: ['parcelas'],
    queryFn: () => base44.entities.Parcela.list(),
    refetchInterval: 30000,
  });

  // Identificar parcelas atrasadas
  const parcelasAtrasadasInfo = useMemo(() => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    const atrasadas = parcelas.filter(p => {
      if (p.status !== 'Em Atraso') return false;
      if (!p.data_vencimento) return false;
      const vencimento = new Date(p.data_vencimento);
      const diasAtraso = Math.floor((hoje - vencimento) / (1000 * 60 * 60 * 24));
      return diasAtraso >= 2;
    });
    
    const titulosComParcelas = new Set(atrasadas.map(p => p.titulo_id));
    
    return { atrasadas, titulosComParcelas };
  }, [parcelas]);

  const titulosEnriquecidos = useMemo(() => {
    return titulos.map(t => {
      const cedente = cedentes.find(c => c.id === t.cedente_id);
      const sacado = sacados.find(s => s.id === t.sacado_id);
      
      // Se o título tem parcelas atrasadas, marcar como "Em Atraso"
      let statusFinal = t.status;
      if (parcelasAtrasadasInfo.titulosComParcelas.has(t.id) && t.status !== 'Pago' && t.status !== 'Cancelado') {
        statusFinal = 'Em Atraso';
      }
      
      return {
        ...t,
        status: statusFinal,
        temParcelas: parcelasAtrasadasInfo.titulosComParcelas.has(t.id),
        cedente_nome: cedente?.nome || 'N/A',
        sacado_nome: sacado?.nome || 'N/A',
      };
    });
  }, [titulos, cedentes, sacados, parcelasAtrasadasInfo]);

  const titulosFiltrados = useMemo(() => {
    return titulosEnriquecidos.filter(t => {
      let matchData = true;
      if (dataInicio && dataFim) {
        const dataVenc = parseISO(t.data_vencimento);
        matchData = isWithinInterval(dataVenc, {
          start: parseISO(dataInicio),
          end: parseISO(dataFim)
        });
      }

      const matchCedente = cedenteFilter === 'todos' || t.cedente_id === cedenteFilter;
      const matchSacado = sacadoFilter === 'todos' || t.sacado_id === sacadoFilter;
      const matchStatus = statusFilter === 'todos' || t.status === statusFilter;

      return matchData && matchCedente && matchSacado && matchStatus;
    });
  }, [titulosEnriquecidos, dataInicio, dataFim, cedenteFilter, sacadoFilter, statusFilter]);

  // Parcelas atrasadas que passam pelos filtros
  const parcelasAtrasadas = useMemo(() => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    return parcelas.filter(p => {
      if (p.status !== 'Em Atraso') return false;
      
      const titulo = titulos.find(t => t.id === p.titulo_id);
      if (!titulo) return false;
      
      // Aplicar filtros de cedente e sacado
      const matchCedente = cedenteFilter === 'todos' || titulo.cedente_id === cedenteFilter;
      const matchSacado = sacadoFilter === 'todos' || titulo.sacado_id === sacadoFilter;
      if (!matchCedente || !matchSacado) return false;
      
      // Aplicar filtro de data
      if (!p.data_vencimento) return false;
      const vencimento = new Date(p.data_vencimento);
      vencimento.setHours(0, 0, 0, 0);
      
      if (dataInicio && dataFim) {
        const inicio = new Date(dataInicio);
        const fim = new Date(dataFim);
        inicio.setHours(0, 0, 0, 0);
        fim.setHours(23, 59, 59, 999);
        if (vencimento < inicio || vencimento > fim) return false;
      }
      
      const diasAtraso = Math.floor((hoje - vencimento) / (1000 * 60 * 60 * 24));
      return diasAtraso >= 2;
    });
  }, [parcelas, titulos, cedenteFilter, sacadoFilter, dataInicio, dataFim]);

  const valorParcelasAtrasadas = useMemo(() => {
    return parcelasAtrasadas.reduce((sum, p) => sum + (p.valor || 0), 0);
  }, [parcelasAtrasadas]);

  const metricas = useMemo(() => {
    const totalTitulos = titulosFiltrados.length;
    const valorTotal = titulosFiltrados.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    // Valor em aberto: títulos abertos ou atrasados (sem parcelas) + parcelas atrasadas
    const valorAbertoTitulos = titulosFiltrados
      .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    const valorAberto = valorAbertoTitulos + valorParcelasAtrasadas;
    
    const valorPago = titulosFiltrados
      .filter(t => t.status === 'Pago')
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    // Valor em atraso: 
    // - Títulos com status "Em Atraso" que NÃO têm parcelas (usar valor nominal)
    // - Valor das parcelas atrasadas (para títulos que têm parcelas)
    const valorTitulosAtrasadosSemParcelas = titulosFiltrados
      .filter(t => t.status === 'Em Atraso' && !t.temParcelas)
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    const valorEmAtraso = valorTitulosAtrasadosSemParcelas + valorParcelasAtrasadas;
    
    // Contar itens atrasados
    const titulosAtrasadosSemParcelas = titulosFiltrados.filter(t => t.status === 'Em Atraso' && !t.temParcelas).length;
    const totalItensAtrasados = titulosAtrasadosSemParcelas + parcelasAtrasadas.length;
    
    // Taxa: valor em atraso / valor em aberto
    const taxaInadimplencia = valorAberto > 0 
      ? (valorEmAtraso / valorAberto) * 100 
      : 0;

    return {
      totalTitulos,
      valorTotal,
      valorAberto,
      valorPago,
      valorEmAtraso,
      titulosAtrasados: totalItensAtrasados,
      taxaInadimplencia,
    };
  }, [titulosFiltrados, parcelasAtrasadas, valorParcelasAtrasadas]);

  const limparFiltros = () => {
    setDataInicio('');
    setDataFim('');
    setCedenteFilter('todos');
    setSacadoFilter('todos');
    setStatusFilter('todos');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center shadow-xl shadow-blue-500/20">
              <FileBarChart className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Relatórios Financeiros</h1>
              <p className="text-slate-600 mt-1">Análise completa de títulos e inadimplência</p>
            </div>
          </div>

          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                    <Filter className="w-5 h-5 text-blue-600" />
                  </div>
                  Filtros Avançados
                </CardTitle>
                <Button variant="outline" size="sm" onClick={limparFiltros} className="hover:bg-slate-100">
                  Limpar Filtros
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-500" />
                    Data Início
                  </Label>
                  <Input
                    type="date"
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                    className="border-slate-200 focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-500" />
                    Data Fim
                  </Label>
                  <Input
                    type="date"
                    value={dataFim}
                    onChange={(e) => setDataFim(e.target.value)}
                    className="border-slate-200 focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Cedente</Label>
                  <Select value={cedenteFilter} onValueChange={setCedenteFilter}>
                    <SelectTrigger className="border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      {cedentes.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Sacado</Label>
                  <Select value={sacadoFilter} onValueChange={setSacadoFilter}>
                    <SelectTrigger className="border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      {sacados.map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      <SelectItem value="Aberto">Aberto</SelectItem>
                      <SelectItem value="Em Atraso">Em Atraso</SelectItem>
                      <SelectItem value="Pago">Pago</SelectItem>
                      <SelectItem value="Cancelado">Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-blue-100 text-sm font-medium mb-2">Valor Total</p>
                <p className="text-4xl font-bold mb-1">{formatarValor(metricas.valorTotal)}</p>
                <p className="text-blue-100 text-sm">{metricas.totalTitulos} títulos</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <AlertCircle className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-orange-100 text-sm font-medium mb-2">Valor em Aberto</p>
                <p className="text-4xl font-bold mb-1">{formatarValor(metricas.valorAberto)}</p>
                <p className="text-orange-100 text-sm">
                  {((metricas.valorAberto / metricas.valorTotal) * 100 || 0).toFixed(1)}% do total
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <AlertCircle className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-red-100 text-sm font-medium mb-2">Taxa Inadimplência</p>
                <p className="text-4xl font-bold mb-1">{metricas.taxaInadimplencia.toFixed(1)}%</p>
                <p className="text-red-100 text-sm">{metricas.titulosAtrasados} ítens atrasados</p>
              </CardContent>
            </Card>
          </div>

          <ExportacaoRelatorios 
            titulos={titulosFiltrados}
            metricas={metricas}
            filtros={{
              dataInicio,
              dataFim,
              cedente: cedentes.find(c => c.id === cedenteFilter)?.nome || 'Todos',
              sacado: sacados.find(s => s.id === sacadoFilter)?.nome || 'Todos',
              status: statusFilter === 'todos' ? 'Todos' : statusFilter
            }}
          />

          <GraficosFinanceiros titulos={titulosFiltrados} />

          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent">
              <CardTitle className="text-xl">Títulos Filtrados ({titulosFiltrados.length})</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {loadingTitulos ? (
                <div className="text-center py-16 text-slate-400">Carregando...</div>
              ) : titulosFiltrados.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100/80">
                      <tr>
                        <th className="text-left p-4 font-semibold text-slate-700">Número</th>
                        <th className="text-left p-4 font-semibold text-slate-700">Cedente</th>
                        <th className="text-left p-4 font-semibold text-slate-700">Sacado</th>
                        <th className="text-left p-4 font-semibold text-slate-700">Vencimento</th>
                        <th className="text-right p-4 font-semibold text-slate-700">Valor</th>
                        <th className="text-center p-4 font-semibold text-slate-700">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {titulosFiltrados.map((t, idx) => (
                        <tr key={t.id} className={`border-b border-slate-100 hover:bg-blue-50/50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}`}>
                          <td className="p-4 font-semibold text-slate-900">{t.numero_titulo}</td>
                          <td className="p-4 text-slate-700">{t.cedente_nome}</td>
                          <td className="p-4 text-slate-700">{t.sacado_nome}</td>
                          <td className="p-4 text-slate-600">
                            {format(parseISO(t.data_vencimento), 'dd/MM/yyyy', { locale: ptBR })}
                          </td>
                          <td className="p-4 text-right font-bold text-slate-900">
                            {formatarValor(t.valor_nominal || 0)}
                          </td>
                          <td className="p-4 text-center">
                            <Badge className={`${statusColors[t.status]} border-0 shadow-sm px-3 py-1`}>
                              {t.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-16">
                  <AlertCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-400 text-lg">Nenhum título encontrado com os filtros aplicados</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}