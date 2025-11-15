import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Users, Building2, AlertTriangle } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Search } from 'lucide-react';

const healthColors = {
  'Saudável': 'bg-green-100 text-green-800 border-green-200',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-red-100 text-red-800 border-red-200',
};

export default function VisaoPorSacado({ sacados, interacoes }) {
  const [searchTerm, setSearchTerm] = useState('');

  // Calcular métricas por sacado
  const sacadosComMetricas = sacados.map(sacado => {
    const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
    
    const totalInteracoes = interacoesSacado.length;
    const interacoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
    const interacoesPositivas = interacoesSacado.filter(i => i.e_positiva).length;
    const climaPredominante = getClimaPredominante(interacoesSacado);

    return {
      ...sacado,
      totalInteracoes,
      interacoesCriticas,
      interacoesPositivas,
      climaPredominante,
    };
  }).filter(s => 
    s.nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.cedente_nome?.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => b.interacoesCriticas - a.interacoesCriticas); // Mais críticos primeiro

  const getClimaPredominante = (interacoesList) => {
    if (interacoesList.length === 0) return 'Sem dados';
    const contagem = { 'Crítico': 0, 'Tenso': 0, 'Neutro': 0, 'Suave': 0 };
    interacoesList.forEach(i => contagem[i.clima] = (contagem[i.clima] || 0) + 1);
    return Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0];
  };

  const getHealthSacado = (sacado) => {
    if (sacado.flag_critico) return 'Crítico';
    if (sacado.flag_atencao) return 'Atenção';
    return 'Saudável';
  };

  return (
    <div className="space-y-6">
      {/* Busca */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          placeholder="Buscar sacado ou cedente..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Lista de sacados */}
      <div className="grid gap-3">
        {sacadosComMetricas.map((sacado) => {
          const health = getHealthSacado(sacado);
          const temInteracoes = sacado.totalInteracoes > 0;

          return (
            <Link
              key={sacado.id}
              to={`${createPageUrl('DetalhesSacado')}?id=${sacado.id}`}
            >
              <Card className="bg-white border-slate-200 hover:shadow-md hover:border-slate-300 transition-all duration-200">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`p-2.5 rounded-lg flex-shrink-0 ${
                      health === 'Crítico' ? 'bg-red-100' :
                      health === 'Atenção' ? 'bg-amber-100' : 'bg-green-100'
                    }`}>
                      <Users className={`w-5 h-5 ${
                        health === 'Crítico' ? 'text-red-600' :
                        health === 'Atenção' ? 'text-amber-600' : 'text-green-600'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{sacado.nome}</p>
                          <div className="flex items-center gap-1.5 text-sm text-slate-600 mt-0.5">
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            <span className="truncate">{sacado.cedente_nome}</span>
                          </div>
                        </div>
                        <Badge className={`${healthColors[health]} border flex-shrink-0`}>
                          {health}
                        </Badge>
                      </div>

                      {temInteracoes ? (
                        <>
                          <div className="grid grid-cols-4 gap-3 text-xs mb-2">
                            <div>
                              <p className="text-slate-500">Interações</p>
                              <p className="font-semibold text-slate-900">{sacado.totalInteracoes}</p>
                            </div>
                            <div>
                              <p className="text-slate-500">Críticas</p>
                              <p className="font-semibold text-red-600">{sacado.interacoesCriticas}</p>
                            </div>
                            <div>
                              <p className="text-slate-500">Positivas</p>
                              <p className="font-semibold text-green-600">{sacado.interacoesPositivas}</p>
                            </div>
                            <div>
                              <p className="text-slate-500">Clima</p>
                              <Badge variant="outline" className="text-xs">
                                {sacado.climaPredominante}
                              </Badge>
                            </div>
                          </div>

                          {sacado.interacoesCriticas >= 2 && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-2">
                              <p className="text-xs text-red-700 font-medium flex items-center gap-1.5">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Alto volume de interações críticas - impacta health do cedente
                              </p>
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-xs text-slate-500 italic">
                          Nenhuma interação registrada no período
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}

        {sacadosComMetricas.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            Nenhum sacado encontrado
          </div>
        )}
      </div>
    </div>
  );
}