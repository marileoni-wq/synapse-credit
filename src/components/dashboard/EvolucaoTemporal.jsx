import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function EvolucaoTemporal({ data }) {
  // Agrupar interações por mês
  const dadosPorMes = {};

  data.forEach(interacao => {
    const mes = format(startOfMonth(new Date(interacao.created_date)), 'MMM/yy', { locale: ptBR });
    
    if (!dadosPorMes[mes]) {
      dadosPorMes[mes] = {
        mes,
        conflitos: 0,
        interacoes: 0,
        positivas: 0,
        criticas: 0,
      };
    }

    dadosPorMes[mes].interacoes++;
    if (interacao.e_critica) dadosPorMes[mes].criticas++;
    if (interacao.e_positiva) dadosPorMes[mes].positivas++;
    if (interacao.clima === 'Tenso' || interacao.clima === 'Crítico') {
      dadosPorMes[mes].conflitos++;
    }
  });

  const chartData = Object.values(dadosPorMes).sort((a, b) => {
    const [mesA, anoA] = a.mes.split('/');
    const [mesB, anoB] = b.mes.split('/');
    return new Date(`20${anoA}-${mesA}-01`) - new Date(`20${anoB}-${mesB}-01`);
  });

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100 pb-4">
        <CardTitle className="text-xl font-bold text-slate-900">
          Evolução de Relacionamento e Conflitos
        </CardTitle>
        <p className="text-sm text-slate-600 mt-1">
          Volume de interações, conflitos e feedback positivo ao longo do tempo
        </p>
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
                dataKey="interacoes" 
                stroke="#3b82f6" 
                strokeWidth={2.5}
                name="Total Interações"
                dot={{ fill: '#3b82f6', r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="positivas" 
                stroke="#10b981" 
                strokeWidth={2.5}
                name="Positivas"
                dot={{ fill: '#10b981', r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="conflitos" 
                stroke="#ef4444" 
                strokeWidth={2.5}
                name="Conflitos/Tensas"
                dot={{ fill: '#ef4444', r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="criticas" 
                stroke="#f59e0b" 
                strokeWidth={2.5}
                name="Críticas"
                dot={{ fill: '#f59e0b', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-80 flex items-center justify-center text-slate-400">
            Sem dados de interações ainda. Comece registrando interações para ver a evolução.
          </div>
        )}
      </CardContent>
    </Card>
  );
}