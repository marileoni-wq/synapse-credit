import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { TrendingUp, TrendingDown, AlertTriangle, Smile, Users, Target } from 'lucide-react';

const ARQUETIPO_COLORS = {
  'Expansão Estruturada': '#3b82f6',
  'Conservador Consistente': '#8b5cf6',
  'Sensível a Condições': '#f59e0b',
  'Transacional de Baixo Engajamento': '#6b7280',
  'Crítico em Ajuste': '#ef4444',
};

export default function VisaoMacroCarteira({ cedentes, sacados, interacoes, alertas, periodo }) {
  // Distribuição de arquétipos
  const arquetipoData = Object.keys(ARQUETIPO_COLORS).map(arq => ({
    name: arq.split(' ').slice(0, 2).join(' '),
    value: cedentes.filter(c => c.arquetipo_sugerido === arq).length,
    fullName: arq,
  }));

  // Sacados críticos - usando a lógica correta
  const sacadosCriticos = sacados.filter(s => {
    // Considera crítico se tiver a flag OU o health explícito
    return s.flag_sacado_critico || s.flag_critico || s.health_sacado === 'Crítico';
  }).length;
  const percentualCriticos = sacados.length > 0 ? (sacadosCriticos / sacados.length) * 100 : 0;

  // Índice médio de atrito
  const atritorioTotal = cedentes.reduce((sum, c) => sum + (c.media_indice_atrito || 0), 0);
  const atritorioMedio = cedentes.length > 0 ? atritorioTotal / cedentes.length : 0;

  // Interações: tensas vs elogios
  const interacoesTensas = interacoes.filter(i => i.clima === 'Tenso' || i.clima === 'Crítico').length;
  const interacoesPositivas = interacoes.filter(i => i.e_positiva).length;
  const interacoesCriticas = interacoes.filter(i => i.e_critica).length;

  // Alertas
  const alertasRisco = alertas.filter(a => 
    a.tipo === 'Risco de Churn' || a.tipo === 'Crítico Crédito'
  ).length;
  const alertasOportunidade = alertas.filter(a => 
    a.tipo === 'Oportunidade de Expansão'
  ).length;

  // Cedentes por health
  const cedentesHealth = {
    'Saudável': cedentes.filter(c => c.health_cedente === 'Saudável').length,
    'Atenção': cedentes.filter(c => c.health_cedente === 'Atenção').length,
    'Crítico': cedentes.filter(c => c.health_cedente === 'Crítico').length,
  };

  const healthData = [
    { name: 'Saudável', value: cedentesHealth['Saudável'], color: '#10b981' },
    { name: 'Atenção', value: cedentesHealth['Atenção'], color: '#f59e0b' },
    { name: 'Crítico', value: cedentesHealth['Crítico'], color: '#ef4444' },
  ];

  return (
    <div className="space-y-6">
      {/* KPIs principais */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-white border-slate-200">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-slate-600">Índice Atrito Médio</p>
              <AlertTriangle className="w-5 h-5 text-amber-500" />
            </div>
            <p className="text-3xl font-bold text-slate-900">
              {atritorioMedio.toFixed(0)}
            </p>
            <p className="text-xs text-slate-500 mt-1">Escala 0-100 (menor é melhor)</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-slate-600">Sacados Críticos</p>
              <Users className="w-5 h-5 text-red-500" />
            </div>
            <p className="text-3xl font-bold text-slate-900">
              {percentualCriticos.toFixed(1)}%
            </p>
            <p className="text-xs text-slate-500 mt-1">{sacadosCriticos} de {sacados.length}</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-slate-600">Interações Tensas</p>
              <TrendingDown className="w-5 h-5 text-red-500" />
            </div>
            <p className="text-3xl font-bold text-red-600">
              {interacoesTensas}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {interacoesCriticas} críticas no período
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-slate-600">Interações Positivas</p>
              <Smile className="w-5 h-5 text-green-500" />
            </div>
            <p className="text-3xl font-bold text-green-600">
              {interacoesPositivas}
            </p>
            <p className="text-xs text-slate-500 mt-1">Últimos {periodo} dias</p>
          </CardContent>
        </Card>
      </div>

      {/* Alertas resumo */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-lg font-bold text-slate-900">
            Panorama de Alertas
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-8 h-8 text-red-600" />
                <div>
                  <p className="text-2xl font-bold text-red-900">{alertasRisco}</p>
                  <p className="text-sm text-red-700 font-medium">Alertas de Risco</p>
                </div>
              </div>
            </div>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <Target className="w-8 h-8 text-green-600" />
                <div>
                  <p className="text-2xl font-bold text-green-900">{alertasOportunidade}</p>
                  <p className="text-sm text-green-700 font-medium">Oportunidades de Expansão</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Gráficos de distribuição */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-white border-slate-200">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold text-slate-900">
              Distribuição de Arquétipos
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={arquetipoData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => percent > 0 ? `${name}: ${(percent * 100).toFixed(0)}%` : ''}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {arquetipoData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={ARQUETIPO_COLORS[entry.fullName]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold text-slate-900">
              Health Score dos Cedentes
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={healthData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {healthData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}