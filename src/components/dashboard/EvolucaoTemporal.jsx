import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function EvolucaoTemporal({ data }) {
  const chartData = data.map(d => ({
    mes: format(new Date(d.mes_referencia), 'MMM/yy', { locale: ptBR }),
    conflitos: d.percentual_conflito || 0,
    interacoes: d.interacoes_por_titulo || 0,
    digitais: d.quantidade_titulos_digitais || 0,
  }));

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100 pb-4">
        <CardTitle className="text-xl font-bold text-slate-900">Evolução Temporal</CardTitle>
        <p className="text-sm text-slate-600 mt-1">Tendências de comportamento da carteira</p>
      </CardHeader>
      <CardContent className="pt-6">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="mes" 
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
                dataKey="conflitos" 
                stroke="#ef4444" 
                strokeWidth={2.5}
                name="% Conflitos"
                dot={{ fill: '#ef4444', r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="interacoes" 
                stroke="#3b82f6" 
                strokeWidth={2.5}
                name="Interações/Título"
                dot={{ fill: '#3b82f6', r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="digitais" 
                stroke="#10b981" 
                strokeWidth={2.5}
                name="Títulos Digitais"
                dot={{ fill: '#10b981', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-80 flex items-center justify-center text-slate-400">
            Sem dados temporais disponíveis
          </div>
        )}
      </CardContent>
    </Card>
  );
}