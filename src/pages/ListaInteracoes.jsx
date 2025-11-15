import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, MessageSquare, Building2, User, Calendar } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import AnalisePorCedente from "../components/interacoes/AnalisePorCedente";

const climaColors = {
  'Suave': 'bg-green-100 text-green-800 border-green-200',
  'Neutro': 'bg-slate-100 text-slate-800 border-slate-200',
  'Tenso': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-red-100 text-red-800 border-red-200',
};

const areaColors = {
  'CS': 'bg-blue-100 text-blue-800',
  'Cobrança': 'bg-red-100 text-red-800',
  'Operacional': 'bg-slate-100 text-slate-800',
  'Crédito': 'bg-purple-100 text-purple-800',
};

export default function ListaInteracoes() {
  const [searchTerm, setSearchTerm] = useState('');
  const [areaFilter, setAreaFilter] = useState('todos');
  const [climaFilter, setClimaFilter] = useState('todos');
  const [mostrarAnalise, setMostrarAnalise] = useState(false);

  const { data: interacoes = [], isLoading } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list('-created_date'),
  });

  const interacoesFiltradas = interacoes.filter(i => {
    const matchSearch = i.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       i.sacado_nome?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchArea = areaFilter === 'todos' || i.area_responsavel === areaFilter;
    const matchClima = climaFilter === 'todos' || i.clima === climaFilter;
    return matchSearch && matchArea && matchClima;
  });

  const getTipoPrincipal = (tipos) => {
    if (!tipos || tipos.length === 0) return 'N/A';
    // Priorizar tipos mais críticos
    const ordem = [
      'Cliente efetivamente encerrou relação',
      'Conflito / Discussão tensa',
      'Pedido de protesto',
      'Reclamação / Insatisfação',
      'Pedido de renegociação',
      'Reajuste de condição',
      'Ajuste operacional',
      'Dúvida de cobrança',
      'Reunião cancelada',
      'Reunião realizada',
      'Elogio / Feedback positivo',
    ];
    for (const tipo of ordem) {
      if (tipos.includes(tipo)) return tipo;
    }
    return tipos[0];
  };

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Histórico de Interações</h1>
            <p className="text-slate-600 mt-1">Registro de todos os contatos com cedentes e sacados</p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setMostrarAnalise(!mostrarAnalise)}
            >
              {mostrarAnalise ? 'Ocultar' : 'Ver'} Análise
            </Button>
            <Link to={createPageUrl('NovaInteracao')}>
              <Button className="bg-green-600 hover:bg-green-700">
                <Plus className="w-4 h-4 mr-2" />
                Nova Interação
              </Button>
            </Link>
          </div>
        </div>

        {/* Análise por cedente */}
        {mostrarAnalise && <AnalisePorCedente interacoes={interacoes} />}

        {/* Filtros */}
        <Card className="p-4 bg-white border-slate-200">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar cedente ou sacado..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={areaFilter} onValueChange={setAreaFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Área" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas as áreas</SelectItem>
                <SelectItem value="CS">CS</SelectItem>
                <SelectItem value="Cobrança">Cobrança</SelectItem>
                <SelectItem value="Operacional">Operacional</SelectItem>
                <SelectItem value="Crédito">Crédito</SelectItem>
              </SelectContent>
            </Select>
            <Select value={climaFilter} onValueChange={setClimaFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Clima" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="Suave">Suave</SelectItem>
                <SelectItem value="Neutro">Neutro</SelectItem>
                <SelectItem value="Tenso">Tenso</SelectItem>
                <SelectItem value="Crítico">Crítico</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Lista de interações */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="text-center py-12 text-slate-400">Carregando interações...</div>
          ) : interacoesFiltradas.length > 0 ? (
            interacoesFiltradas.map((interacao) => (
              <Card key={interacao.id} className="p-5 bg-white border-slate-200 hover:shadow-md transition-all duration-200">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-lg flex-shrink-0 ${climaColors[interacao.clima]?.replace('text-', 'bg-').replace('800', '100') || 'bg-slate-100'}`}>
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <Badge className={`${climaColors[interacao.clima]} border`}>
                            {interacao.clima}
                          </Badge>
                          <Badge className={areaColors[interacao.area_responsavel]}>
                            {interacao.area_responsavel}
                          </Badge>
                          {interacao.e_positiva && (
                            <Badge className="bg-green-100 text-green-800">✓ Positiva</Badge>
                          )}
                          {interacao.e_critica && (
                            <Badge className="bg-red-100 text-red-800">! Crítica</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-sm">
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <Building2 className="w-4 h-4 text-slate-500" />
                            <span className="font-medium">{interacao.cedente_nome}</span>
                          </div>
                          {interacao.sacado_nome && (
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <User className="w-4 h-4 text-slate-400" />
                              <span>{interacao.sacado_nome}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 flex-shrink-0">
                        <Calendar className="w-3.5 h-3.5" />
                        {format(new Date(interacao.created_date), "dd/MM/yy 'às' HH:mm", { locale: ptBR })}
                      </div>
                    </div>

                    {/* Tipo principal */}
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                      <p className="text-sm font-semibold text-slate-900">
                        {getTipoPrincipal(interacao.tipos_interacao)}
                      </p>
                      {interacao.tipos_interacao?.length > 1 && (
                        <p className="text-xs text-slate-500 mt-1">
                          + {interacao.tipos_interacao.length - 1} outro(s) tipo(s) marcado(s)
                        </p>
                      )}
                    </div>

                    {/* Resultados e Impactos */}
                    {(interacao.resultados?.length > 0 || interacao.impactos?.length > 0) && (
                      <div className="flex gap-4 text-xs">
                        {interacao.resultados?.length > 0 && (
                          <div>
                            <span className="text-slate-500">Resultado:</span>
                            <span className="ml-1 text-slate-700 font-medium">
                              {interacao.resultados[0]}
                              {interacao.resultados.length > 1 && ` +${interacao.resultados.length - 1}`}
                            </span>
                          </div>
                        )}
                        {interacao.impactos?.length > 0 && (
                          <div>
                            <span className="text-slate-500">Impacto:</span>
                            <span className="ml-1 text-slate-700 font-medium">
                              {interacao.impactos[0]}
                              {interacao.impactos.length > 1 && ` +${interacao.impactos.length - 1}`}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Observação */}
                    {interacao.observacao && (
                      <p className="text-sm text-slate-600 italic">"{interacao.observacao}"</p>
                    )}
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <div className="text-center py-12 text-slate-400">
              Nenhuma interação encontrada
            </div>
          )}
        </div>
      </div>
    </div>
  );
}