import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Building2, Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const healthColors = {
  'Saudável': 'bg-green-100 text-green-800 border-green-200',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-red-100 text-red-800 border-red-200',
};

export default function Cedentes() {
  const [searchTerm, setSearchTerm] = useState('');
  const [healthFilter, setHealthFilter] = useState('todos');
  const [arquetipoFilter, setArquetipoFilter] = useState('todos');

  const { data: cedentes = [], isLoading } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list('-valor_em_aberto'),
  });

  const cedentesFiltrados = cedentes.filter(c => {
    const matchSearch = c.nome?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchHealth = healthFilter === 'todos' || c.health_cedente === healthFilter;
    const matchArquetipo = arquetipoFilter === 'todos' || c.arquetipo_sugerido === arquetipoFilter;
    return matchSearch && matchHealth && matchArquetipo;
  });

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Cedentes</h1>
          <p className="text-slate-600 mt-1">Gestão de carteira de cedentes</p>
        </div>

        {/* Filtros */}
        <Card className="p-4 bg-white border-slate-200">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar cedente..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={healthFilter} onValueChange={setHealthFilter}>
              <SelectTrigger>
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
              <SelectTrigger>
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

        {/* Lista de cedentes */}
        <div className="grid gap-4">
          {isLoading ? (
            <div className="text-center py-12 text-slate-400">Carregando cedentes...</div>
          ) : cedentesFiltrados.length > 0 ? (
            cedentesFiltrados.map((cedente) => (
              <Link
                key={cedente.id}
                to={`${createPageUrl('DetalhesCedente')}?id=${cedente.id}`}
              >
                <Card className="p-5 bg-white border-slate-200 hover:shadow-lg hover:border-slate-300 transition-all duration-200">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-6 h-6 text-slate-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-slate-900 text-lg truncate">{cedente.nome}</h3>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <Badge className={`${healthColors[cedente.health_cedente]} border`}>
                            {cedente.health_cedente}
                          </Badge>
                          <Badge variant="outline" className="text-slate-700">
                            {cedente.arquetipo_sugerido}
                          </Badge>
                          {cedente.status_atividade !== 'Ativo' && (
                            <Badge variant="outline" className="text-amber-700 border-amber-200">
                              {cedente.status_atividade}
                            </Badge>
                          )}
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
                          <div>
                            <span className="text-slate-500">Valor em aberto:</span>
                            <p className="font-semibold text-slate-900">
                              R$ {((cedente.valor_em_aberto || 0) / 1000).toFixed(0)}k
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">Sacados:</span>
                            <p className="font-semibold text-slate-900">
                              {cedente.quantidade_sacados || 0}
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">Atrito médio:</span>
                            <p className="font-semibold text-slate-900">
                              {(cedente.media_indice_atrito || 0).toFixed(0)}
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">Críticos:</span>
                            <p className="font-semibold text-slate-900">
                              {(cedente.percentual_sacados_criticos || 0).toFixed(0)}%
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            ))
          ) : (
            <div className="text-center py-12 text-slate-400">
              Nenhum cedente encontrado com os filtros aplicados
            </div>
          )}
        </div>
      </div>
    </div>
  );
}