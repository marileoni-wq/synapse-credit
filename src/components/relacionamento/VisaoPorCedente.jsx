import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Building2, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Search } from 'lucide-react';

const healthColors = {
  'Saudável': 'bg-green-100 text-green-800 border-green-200',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-red-100 text-red-800 border-red-200',
};

export default function VisaoPorCedente({ cedentes, interacoes, sacados }) {
  const [searchTerm, setSearchTerm] = useState('');

  // Calcular métricas por cedente
  const cedentesComMetricas = cedentes.map(cedente => {
    const interacoesCedente = interacoes.filter(i => i.cedente_id === cedente.id);
    const sacadosCedente = sacados.filter(s => s.cedente_id === cedente.id);
    
    const totalInteracoes = interacoesCedente.length;
    const interacoesCriticas = interacoesCedente.filter(i => i.e_critica).length;
    const interacoesPositivas = interacoesCedente.filter(i => i.e_positiva).length;
    const interacoesTensas = interacoesCedente.filter(i => 
      i.clima === 'Tenso' || i.clima === 'Crítico'
    ).length;

    // Impacto dos sacados
    const sacadosCriticos = sacadosCedente.filter(s => s.flag_critico).length;
    const interacoesSacados = interacoes.filter(i => 
      i.cedente_id === cedente.id && i.sacado_id
    ).length;

    // Score de relacionamento (simplificado)
    let scoreRelacionamento = 50; // Base neutra
    scoreRelacionamento -= interacoesCriticas * 5;
    scoreRelacionamento -= interacoesTensas * 2;
    scoreRelacionamento += interacoesPositivas * 3;
    scoreRelacionamento -= sacadosCriticos * 3;
    scoreRelacionamento = Math.max(0, Math.min(100, scoreRelacionamento));

    return {
      ...cedente,
      totalInteracoes,
      interacoesCriticas,
      interacoesPositivas,
      interacoesTensas,
      sacadosCriticos,
      interacoesSacados,
      scoreRelacionamento,
    };
  }).filter(c => 
    c.nome?.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => a.scoreRelacionamento - b.scoreRelacionamento); // Pior primeiro

  return (
    <div className="space-y-6">
      {/* Busca */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          placeholder="Buscar cedente..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Lista de cedentes */}
      <div className="grid gap-4">
        {cedentesComMetricas.map((cedente) => {
          const tendencia = cedente.scoreRelacionamento >= 70 ? 'positiva' : 
                          cedente.scoreRelacionamento >= 40 ? 'neutra' : 'negativa';

          return (
            <Link
              key={cedente.id}
              to={`${createPageUrl('DetalhesCedente')}?id=${cedente.id}`}
            >
              <Card className="bg-white border-slate-200 hover:shadow-lg hover:border-slate-300 transition-all duration-200">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-6 h-6 text-slate-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex-1">
                          <h3 className="font-bold text-slate-900 text-lg mb-1">{cedente.nome}</h3>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge className={`${healthColors[cedente.health_cedente]} border`}>
                              {cedente.health_cedente}
                            </Badge>
                            <Badge variant="outline" className="text-slate-700">
                              {cedente.arquetipo_sugerido}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <p className="text-xs text-slate-500">Score Relacionamento</p>
                          <div className="flex items-center gap-2">
                            <p className={`text-2xl font-bold ${
                              tendencia === 'positiva' ? 'text-green-600' :
                              tendencia === 'neutra' ? 'text-amber-600' : 'text-red-600'
                            }`}>
                              {cedente.scoreRelacionamento.toFixed(0)}
                            </p>
                            {tendencia === 'positiva' && <TrendingUp className="w-5 h-5 text-green-600" />}
                            {tendencia === 'negativa' && <TrendingDown className="w-5 h-5 text-red-600" />}
                            {tendencia === 'neutra' && <AlertCircle className="w-5 h-5 text-amber-600" />}
                          </div>
                        </div>
                      </div>

                      {/* Métricas */}
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                        <div>
                          <p className="text-slate-500 text-xs">Total Interações</p>
                          <p className="font-semibold text-slate-900">{cedente.totalInteracoes}</p>
                        </div>
                        <div>
                          <p className="text-slate-500 text-xs">Críticas</p>
                          <p className="font-semibold text-red-600">{cedente.interacoesCriticas}</p>
                        </div>
                        <div>
                          <p className="text-slate-500 text-xs">Positivas</p>
                          <p className="font-semibold text-green-600">{cedente.interacoesPositivas}</p>
                        </div>
                        <div>
                          <p className="text-slate-500 text-xs">C/ Sacados</p>
                          <p className="font-semibold text-slate-900">{cedente.interacoesSacados}</p>
                        </div>
                        <div>
                          <p className="text-slate-500 text-xs">Sacados Críticos</p>
                          <p className="font-semibold text-red-600">{cedente.sacadosCriticos}</p>
                        </div>
                      </div>

                      {/* Insight rápido */}
                      {cedente.interacoesCriticas > 2 && (
                        <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3">
                          <p className="text-xs text-red-700 font-medium">
                            ⚠️ Alto volume de interações críticas recentes - requer atenção prioritária
                          </p>
                        </div>
                      )}
                      {cedente.sacadosCriticos > 0 && cedente.interacoesSacados > 3 && (
                        <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
                          <p className="text-xs text-amber-700 font-medium">
                            ⚠️ Sacados críticos com múltiplas interações - impacta health do cedente
                          </p>
                        </div>
                      )}
                      {cedente.interacoesPositivas >= 3 && cedente.interacoesCriticas === 0 && (
                        <div className="mt-3 bg-green-50 border border-green-200 rounded-lg p-3">
                          <p className="text-xs text-green-700 font-medium">
                            ✓ Relacionamento saudável - oportunidade para expansão estratégica
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}

        {cedentesComMetricas.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            Nenhum cedente encontrado
          </div>
        )}
      </div>
    </div>
  );
}