
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { MapPin, Calendar, Clock, Users, Search, FileText } from "lucide-react";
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
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import DetalheVisita from "../components/visitas/DetalheVisita";

const statusColors = {
  'Agendada': 'bg-blue-500 text-white shadow-blue-500/20',
  'Realizada': 'bg-emerald-500 text-white shadow-emerald-500/20',
  'Cancelada': 'bg-slate-400 text-white shadow-slate-400/20',
};

const resultadoColors = {
  'Favorável': 'bg-emerald-500 text-white shadow-emerald-500/20',
  'Desfavorável': 'bg-rose-500 text-white shadow-rose-500/20',
  'Pendente': 'bg-amber-500 text-white shadow-amber-500/20',
};

export default function VisitasEmLoco() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [visitaSelecionada, setVisitaSelecionada] = useState(null);

  const { data: visitas = [], isLoading } = useQuery({
    queryKey: ['visitas'],
    queryFn: () => base44.entities.VisitaEmLoco.list('-data_agendada'),
  });

  const visitasFiltradas = visitas.filter(v => {
    const matchSearch = v.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       v.local_visita?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'todos' || v.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const contadores = {
    agendadas: visitas.filter(v => v.status === 'Agendada').length,
    realizadas: visitas.filter(v => v.status === 'Realizada').length,
    favoraveis: visitas.filter(v => v.tipo_resultado === 'Favorável').length,
    desfavoraveis: visitas.filter(v => v.tipo_resultado === 'Desfavorável').length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center shadow-xl shadow-blue-500/20">
              <MapPin className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Visitas in Loco</h1>
              <p className="text-slate-600 mt-1">Gestão de visitas presenciais e pareceres técnicos</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-blue-100 text-sm font-medium mb-2">Agendadas</p>
                <p className="text-4xl font-bold">{contadores.agendadas}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <FileText className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-emerald-100 text-sm font-medium mb-2">Realizadas</p>
                <p className="text-4xl font-bold">{contadores.realizadas}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-green-500 to-green-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-green-100 text-sm font-medium mb-2">Favoráveis</p>
                <p className="text-4xl font-bold">{contadores.favoraveis}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-red-100 text-sm font-medium mb-2">Desfavoráveis</p>
                <p className="text-4xl font-bold">{contadores.desfavoraveis}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="p-5 bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  placeholder="Buscar por cedente ou local..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 border-slate-200 focus:border-blue-500 focus:ring-blue-500 h-12"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="border-slate-200 h-12">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="Agendada">Agendadas</SelectItem>
                  <SelectItem value="Realizada">Realizadas</SelectItem>
                  <SelectItem value="Cancelada">Canceladas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>

          <div className="space-y-4">
            {isLoading ? (
              <div className="text-center py-20 text-slate-400">Carregando visitas...</div>
            ) : visitasFiltradas.length > 0 ? (
              visitasFiltradas.map((visita) => (
                <Card 
                  key={visita.id} 
                  className="group bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer"
                  onClick={() => setVisitaSelecionada(visita)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start gap-5">
                      <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-blue-200 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <MapPin className="w-7 h-7 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex-1 min-w-0">
                            <Link to={`${createPageUrl('DetalhesCedente')}?id=${visita.cedente_id}`}>
                              <h3 className="font-bold text-slate-900 text-xl truncate hover:text-blue-600 transition-colors">
                                {visita.cedente_nome}
                              </h3>
                            </Link>
                            <p className="text-sm text-slate-600 mt-1">{visita.local_visita}</p>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Badge className={`${statusColors[visita.status]} border-0 shadow-lg px-4 py-1.5 text-sm font-semibold`}>
                              {visita.status}
                            </Badge>
                            {visita.tipo_resultado !== 'Pendente' && (
                              <Badge className={`${resultadoColors[visita.tipo_resultado]} border-0 shadow-lg px-4 py-1.5 text-sm font-semibold`}>
                                {visita.tipo_resultado}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                          <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4">
                            <div className="flex items-center gap-2 text-xs text-blue-700 font-medium mb-1">
                              <Calendar className="w-4 h-4" />
                              Data
                            </div>
                            <p className="font-bold text-blue-900 text-sm">
                              {format(new Date(visita.data_agendada + 'T00:00:00'), 'dd/MM/yyyy', { locale: ptBR })}
                            </p>
                          </div>
                          {visita.hora_agendada && (
                            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100/50 rounded-xl p-4">
                              <div className="flex items-center gap-2 text-xs text-indigo-700 font-medium mb-1">
                                <Clock className="w-4 h-4" />
                                Horário
                              </div>
                              <p className="font-bold text-indigo-900 text-sm">{visita.hora_agendada}</p>
                            </div>
                          )}
                          {visita.responsaveis_visita && visita.responsaveis_visita.length > 0 && (
                            <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-xl p-4">
                              <div className="flex items-center gap-2 text-xs text-purple-700 font-medium mb-1">
                                <Users className="w-4 h-4" />
                                Responsáveis
                              </div>
                              <p className="font-bold text-purple-900 text-sm">
                                {visita.responsaveis_visita.length} pessoa(s)
                              </p>
                            </div>
                          )}
                          {visita.arquivos_urls && visita.arquivos_urls.length > 0 && (
                            <div className="bg-gradient-to-br from-green-50 to-green-100/50 rounded-xl p-4">
                              <div className="flex items-center gap-2 text-xs text-green-700 font-medium mb-1">
                                <FileText className="w-4 h-4" />
                                Arquivos
                              </div>
                              <p className="font-bold text-green-900 text-sm">
                                {visita.arquivos_urls.length} arquivo(s)
                              </p>
                            </div>
                          )}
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
                    <MapPin className="w-20 h-20 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-400 text-lg">Nenhuma visita encontrada</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {visitaSelecionada && (
        <DetalheVisita
          visita={visitaSelecionada}
          onClose={() => setVisitaSelecionada(null)}
        />
      )}
    </div>
  );
}
