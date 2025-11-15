import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const COLORS = {
  'Saudável': '#10b981',
  'Atenção': '#f59e0b',
  'Crítico': '#ef4444',
};

export default function DistribuicaoHealth({ cedentes, sacados }) {
  const dadosCedentes = [
    { name: 'Saudável', value: cedentes.filter(c => c.health_cedente === 'Saudável').length },
    { name: 'Atenção', value: cedentes.filter(c => c.health_cedente === 'Atenção').length },
    { name: 'Crítico', value: cedentes.filter(c => c.health_cedente === 'Crítico').length },
  ];

  const dadosSacados = [
    { name: 'Saudável', value: sacados.filter(s => s.flag_saudavel).length },
    { name: 'Atenção', value: sacados.filter(s => s.flag_atencao).length },
    { name: 'Crítico', value: sacados.filter(s => s.flag_critico).length },
  ];

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100 pb-4">
        <CardTitle className="text-xl font-bold text-slate-900">Distribuição de Health Score</CardTitle>
        <p className="text-sm text-slate-600 mt-1">Visão de risco da carteira</p>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-center font-semibold text-slate-700 mb-4">Cedentes</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={dadosCedentes}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {dadosCedentes.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div>
            <h3 className="text-center font-semibold text-slate-700 mb-4">Sacados</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={dadosSacados}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {dadosSacados.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}