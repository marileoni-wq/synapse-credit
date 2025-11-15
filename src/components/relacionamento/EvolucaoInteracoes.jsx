import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { format, startOfWeek, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function EvolucaoInteracoes({ interacoes, periodoFilter }) {
  // Agrupar por período (semana ou mês dependendo do filtro)
  const agrupar = parseInt(periodoFilter) <= 90 ? 'semana' : 'mês';

  const dadosAgrupados = {};

  interacoes.forEach(interacao => {
    const data = new Date(interacao.created_date);
    const chave = agrupar === 'semana' 
      ? format(startOfWeek(data, { locale: ptBR }), 'dd/MM/yy', { locale: ptBR })
      : format(startOfMonth(data), 'MMM/yy', { locale: ptBR });

    if (!dadosAgrupados[chave]) {
      dadosAgrupados[chave] = {
        periodo: chave,
        total: 0,
        criticas: 0,
        tensas: 0,
        positivas: 0,
        neutras: 0,
      };
    }

    dadosAgrupados[chave].total++;
    if (interacao.e_critica) dadosAgrupados[chave].criticas++;
    if (interacao.clima === 'Tenso' || interacao.clima === 'Crítico') dadosAgrupados[chave].tensas++;
    if (interacao.e_positiva) dadosAgrupados[chave].positivas++;
    if (interacao.clima === 'Neutro' || interacao.clima === 'Suave') dadosAgrupados[chave].neutras++;
  });

  const chartData = Object.values(dadosAgrupados).sort((a, b) => {
    return new Date(a.periodo.split('/').reverse().join('-')) - 
           new Date(b.periodo.split('/').reverse().join('-'));
  });

  // Dados para gráfico de clima
  const climaData = chartData.map(d => ({
    periodo: d.periodo,
    'Positivas': d.positivas,
    'Neutras': d.neutras,
    'Tensas': d.tensas,
    'Críticas': d.criticas,
  }));

  return (
    <div className="space-y-6">
      {/* Evolução total */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-lg font-bold text-slate-900">
            Volume Total de Interações por {agrupar === 'semana' ? 'Semana' : 'Mês'}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis 
                  dataKey="periodo" 
                  stroke="#64748b"
                  style={{ fontSize: '12px' }}
                />
                <YAxis 
                  stroke="#64748b"
                  style={{ fontSize: '12px' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="total" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  name="Total"
                  dot={{ fill: '#3b82f6', r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-80 flex items-center justify-center text-slate-400">
              Sem dados no período selecionado
            </div>
          )}
        </CardContent>
      </Card>

      {/* Evolução por tipo/clima */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-lg font-bold text-slate-900">
            Distribuição por Clima da Interação
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          {climaData.length > 0 ? (
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={climaData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis 
                  dataKey="periodo" 
                  stroke="#64748b"
                  style={{ fontSize: '12px' }}
                />
                <YAxis 
                  stroke="#64748b"
                  style={{ fontSize: '12px' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Bar dataKey="Positivas" stackId="a" fill="#10b981" />
                <Bar dataKey="Neutras" stackId="a" fill="#94a3b8" />
                <Bar dataKey="Tensas" stackId="a" fill="#f59e0b" />
                <Bar dataKey="Críticas" stackId="a" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-96 flex items-center justify-center text-slate-400">
              Sem dados no período selecionado
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}