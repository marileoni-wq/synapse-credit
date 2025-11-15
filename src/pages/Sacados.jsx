import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Users, Search, DollarSign, AlertTriangle, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { recalcularValoresAberto } from "@/components/utils/recalcularValorAberto";

const healthColors = {
  'Saudável': 'bg-green-100 text-green-800 border-green-200',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-red-100 text-red-800 border-red-200',
};

export default function Sacados() {
  const [searchTerm, setSearchTerm] = useState('');
  const [flagFilter, setFlagFilter] = useState('todos');

  const { data: sacadosRaw = [], isLoading } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list('-valor_em_aberto'),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const sacados = React.useMemo(() => 
    recalcularValoresAberto(sacadosRaw, titulos, 'sacado'),
    [sacadosRaw, titulos]
  );

  const sacadosFiltrados = sacados.filter(s => {
    const matchSearch = s.nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       s.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchFlag = flagFilter === 'todos' || 
                     (flagFilter === 'critico' && s.flag_critico) ||
                     (flagFilter === 'atencao' && s.flag_atencao) ||
                     (flagFilter === 'saudavel' && s.flag_saudavel);
    return matchSearch && matchFlag;
  });

  const valorTotalAberto = sacados.reduce((sum, s) => sum + (s.valor_em_aberto || 0), 0);
  const sacadosCriticos = sacados.filter(s => s.flag_critico).length;
  const sacadosAtencao = sacados.filter(s => s.flag_atencao).length;
  const sacadosSaudaveis = sacados.filter(s => s.flag_saudavel).length;

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Sacados</h1>
          <p className="text-slate-600 mt-1">Monitoramento de devedores da carteira</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-0 shadow-md bg-gradient-to-br from-white to-slate-50">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 font-medium">Total Sacados</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1">{sacados.length}</p>
                </div>
                <Users className="w-10 h-10 text-blue-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md bg-gradient-to-br from-blue-50 to-blue-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-700 font-medium">Valor em Aberto</p>
                  <p className="text-3xl font-bold text-blue-900 mt-1">
                    R$ {(valorTotalAberto / 1000000).toFixed(2)}M
                  </p>
                </div>
                <DollarSign className="w-10 h-10 text-blue-600 opacity-30" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md bg-gradient-to-br from-emerald-50 to-emerald-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-emerald-700 font-medium">Saudáveis</p>
                  <p className="text-3xl font-bold text-emerald-900 mt-1">{sacadosSaudaveis}</p>
                </div>
                <TrendingUp className="w-10 h-10 text-emerald-600 opacity-30" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md bg-gradient-to-br from-rose-50 to-rose-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-rose-700 font-medium">Críticos</p>
                  <p className="text-3xl font-bold text-rose-900 mt-1">{sacadosCriticos}</p>
                </div>
                <AlertTriangle className="w-10 h-10 text-rose-600 opacity-30" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="p-4 bg-white border-slate-200 shadow-md">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar sacado ou cedente..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={flagFilter} onValueChange={setFlagFilter}>
              <SelectTrigger>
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

        <div className="grid gap-4">
          {isLoading ? (
            <div className="text-center py-12 text-slate-400">Carregando sacados...</div>
          ) : sacadosFiltrados.length > 0 ? (
            sacadosFiltrados.map((sacado) => {
              const health = sacado.flag_critico ? 'Crítico' : 
                           sacado.flag_atencao ? 'Atenção' : 'Saudável';
              return (
                <Link
                  key={sacado.id}
                  to={`${createPageUrl('DetalhesSacado')}?id=${sacado.id}`}
                >
                  <Card className="p-5 bg-white border-slate-200 hover:shadow-lg hover:border-slate-300 transition-all duration-200">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Users className="w-6 h-6 text-slate-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-slate-900 text-lg truncate">{sacado.nome}</h3>
                            <p className="text-sm text-slate-500 truncate">Cedente: {sacado.cedente_nome}</p>
                          </div>
                          <Badge className={`${healthColors[health]} border flex-shrink-0`}>
                            {health}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 text-sm">
                          <div>
                            <span className="text-slate-500">Valor em aberto:</span>
                            <p className="font-semibold text-slate-900">
                              R$ {((sacado.valor_em_aberto || 0) / 1000).toFixed(0)}k
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">Índice atrito:</span>
                            <p className="font-semibold text-slate-900">
                              {(sacado.indice_atrito || 0).toFixed(0)}
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">% Problemáticos:</span>
                            <p className="font-semibold text-slate-900">
                              {(sacado.percentual_problematicos || 0).toFixed(0)}%
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">Títulos:</span>
                            <p className="font-semibold text-slate-900">
                              {sacado.quantidade_titulos_total || 0}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })
          ) : (
            <div className="text-center py-12 text-slate-400">
              Nenhum sacado encontrado com os filtros aplicados
            </div>
          )}
        </div>
      </div>
    </div>
  );
}