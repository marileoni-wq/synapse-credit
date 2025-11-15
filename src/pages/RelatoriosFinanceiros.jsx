import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { FileText, Download, Calendar, Filter, TrendingUp, AlertCircle } from "lucide-react";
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
import ExportacaoRelatorios from "../components/relatorios/ExportacaoRelatorios";
import GraficosFinanceiros from "../components/relatorios/GraficosFinanceiros";

const statusColors = {
  'Pago': 'bg-green-100 text-green-800',
  'Aberto': 'bg-blue-100 text-blue-800',
  'Em Atraso': 'bg-red-100 text-red-800',
  'Cancelado': 'bg-slate-100 text-slate-800',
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

  const titulosEnriquecidos = useMemo(() => {
    return titulos.map(t => {
      const cedente = cedentes.find(c => c.id === t.cedente_id);
      const sacado = sacados.find(s => s.id === t.sacado_id);
      return {
        ...t,
        cedente_nome: cedente?.nome || 'N/A',
        sacado_nome: sacado?.nome || 'N/A',
      };
    });
  }, [titulos, cedentes, sacados]);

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

  const metricas = useMemo(() => {
    const totalTitulos = titulosFiltrados.length;
    const valorTotal = titulosFiltrados.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    const valorAberto = titulosFiltrados
      .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    const valorPago = titulosFiltrados
      .filter(t => t.status === 'Pago')
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    const titulosAtrasados = titulosFiltrados.filter(t => t.status === 'Em Atraso').length;
    const taxaInadimplencia = totalTitulos > 0 ? (titulosAtrasados / totalTitulos) * 100 : 0;

    return {
      totalTitulos,
      valorTotal,
      valorAberto,
      valorPago,
      titulosAtrasados,
      taxaInadimplencia,
    };
  }, [titulosFiltrados]);

  const limparFiltros = () => {
    setDataInicio('');
    setDataFim('');
    setCedenteFilter('todos');
    setSacadoFilter('todos');
    setStatusFilter('todos');
  };

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Relatórios Financeiros</h1>
          <p className="text-slate-600 mt-1">Análise completa de títulos e inadimplência</p>
        </div>

        <Card className="bg-white border-slate-200">
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-blue-600" />
                Filtros Avançados
              </CardTitle>
              <Button variant="outline" size="sm" onClick={limparFiltros}>
                Limpar Filtros
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-2">Data Início</Label>
                <Input
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                />
              </div>
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-2">Data Fim</Label>
                <Input
                  type="date"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                />
              </div>
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-2">Cedente</Label>
                <Select value={cedenteFilter} onValueChange={setCedenteFilter}>
                  <SelectTrigger>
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
                <Label className="text-sm font-medium text-slate-700 mb-2">Sacado</Label>
                <Select value={sacadoFilter} onValueChange={setSacadoFilter}>
                  <SelectTrigger>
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
                <Label className="text-sm font-medium text-slate-700 mb-2">Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-0 shadow-md">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-700 font-medium">Valor Total</p>
                  <p className="text-3xl font-bold text-blue-900 mt-1">
                    R$ {(metricas.valorTotal / 1000000).toFixed(2)}M
                  </p>
                  <p className="text-xs text-blue-600 mt-1">{metricas.totalTitulos} títulos</p>
                </div>
                <TrendingUp className="w-12 h-12 text-blue-600 opacity-30" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-0 shadow-md">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-amber-700 font-medium">Valor em Aberto</p>
                  <p className="text-3xl font-bold text-amber-900 mt-1">
                    R$ {(metricas.valorAberto / 1000000).toFixed(2)}M
                  </p>
                  <p className="text-xs text-amber-600 mt-1">
                    {((metricas.valorAberto / metricas.valorTotal) * 100 || 0).toFixed(1)}% do total
                  </p>
                </div>
                <FileText className="w-12 h-12 text-amber-600 opacity-30" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-red-100 border-0 shadow-md">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-red-700 font-medium">Taxa Inadimplência</p>
                  <p className="text-3xl font-bold text-red-900 mt-1">
                    {metricas.taxaInadimplencia.toFixed(1)}%
                  </p>
                  <p className="text-xs text-red-600 mt-1">{metricas.titulosAtrasados} títulos atrasados</p>
                </div>
                <AlertCircle className="w-12 h-12 text-red-600 opacity-30" />
              </div>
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

        <Card className="bg-white border-slate-200">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Títulos Filtrados ({titulosFiltrados.length})</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            {loadingTitulos ? (
              <div className="text-center py-12 text-slate-400">Carregando...</div>
            ) : titulosFiltrados.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="text-left p-3 font-semibold text-slate-700">Número</th>
                      <th className="text-left p-3 font-semibold text-slate-700">Cedente</th>
                      <th className="text-left p-3 font-semibold text-slate-700">Sacado</th>
                      <th className="text-left p-3 font-semibold text-slate-700">Vencimento</th>
                      <th className="text-right p-3 font-semibold text-slate-700">Valor</th>
                      <th className="text-center p-3 font-semibold text-slate-700">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {titulosFiltrados.map(t => (
                      <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-3 font-medium text-slate-900">{t.numero_titulo}</td>
                        <td className="p-3 text-slate-700">{t.cedente_nome}</td>
                        <td className="p-3 text-slate-700">{t.sacado_nome}</td>
                        <td className="p-3 text-slate-600">
                          {format(parseISO(t.data_vencimento), 'dd/MM/yyyy', { locale: ptBR })}
                        </td>
                        <td className="p-3 text-right font-semibold text-slate-900">
                          R$ {(t.valor_nominal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-center">
                          <Badge className={statusColors[t.status]}>
                            {t.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400">
                Nenhum título encontrado com os filtros aplicados
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}