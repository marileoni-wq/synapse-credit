
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const COLORS = {
  'Saudável': '#10b981',
  'Atenção': '#f59e0b',
  'Crítico': '#ef4444',
};

const CustomLabel = ({ cx, cy, midAngle, outerRadius, percent, name }) => {
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 30;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  if (percent === 0) return null;

  return (
    <g>
      <line
        x1={cx + (outerRadius + 5) * Math.cos(-midAngle * RADIAN)}
        y1={cy + (outerRadius + 5) * Math.sin(-midAngle * RADIAN)}
        x2={x}
        y2={y}
        stroke={COLORS[name]}
        strokeWidth={1.5}
      />
      <text
        x={x}
        y={y}
        fill={COLORS[name]}
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        className="text-sm font-semibold"
      >
        {`${name}: ${(percent * 100).toFixed(0)}%`}
      </text>
    </g>
  );
};

export default function DistribuicaoHealth({ cedentes, sacados }) {
  const dadosCedentes = [
    { name: 'Saudável', value: cedentes.filter(c => c.health_cedente === 'Saudável').length },
    { name: 'Atenção', value: cedentes.filter(c => c.health_cedente === 'Atenção').length },
    { name: 'Crítico', value: cedentes.filter(c => c.health_cedente === 'Crítico').length },
  ].filter(d => d.value > 0);

  const dadosSacados = [
    { name: 'Saudável', value: sacados.filter(s => s.flag_saudavel).length },
    { name: 'Atenção', value: sacados.filter(s => s.flag_atencao).length },
    { name: 'Crítico', value: sacados.filter(s => s.flag_critico).length },
  ].filter(d => d.value > 0);

  return (
    <Card className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
      <CardHeader className="border-b border-slate-800 pb-4">
        <CardTitle className="text-xl font-bold text-slate-50">Distribuição de Health Score</CardTitle>
        <p className="text-sm text-slate-400 mt-1">Visão de risco da carteira</p>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="grid md:grid-cols-2 gap-12">
          <div>
            <h3 className="text-center font-semibold text-slate-300 mb-6">Cedentes</h3>
            {dadosCedentes.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={dadosCedentes}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={CustomLabel}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {dadosCedentes.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value) => [`${value} cedentes`, 'Quantidade']}
                    contentStyle={{ 
                      borderRadius: '8px', 
                      border: '1px solid #334155',
                      backgroundColor: '#1e293b',
                      color: '#e2e8f0'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-slate-500 py-12">Sem dados de cedentes</p>
            )}
          </div>
          <div>
            <h3 className="text-center font-semibold text-slate-300 mb-6">Sacados</h3>
            {dadosSacados.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={dadosSacados}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={CustomLabel}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {dadosSacados.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value) => [`${value} sacados`, 'Quantidade']}
                    contentStyle={{ 
                      borderRadius: '8px', 
                      border: '1px solid #334155',
                      backgroundColor: '#1e293b',
                      color: '#e2e8f0'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-slate-500 py-12">Sem dados de sacados</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
