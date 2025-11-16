import React, { useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Activity, Users, TrendingUp, AlertTriangle } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const COLORS = {
  'Saudável': '#10b981',
  'Atenção': '#f59e0b',
  'Crítico': '#ef4444',
};

export default function RelatorioSaudeCarteira({ cedentes, sacados, interacoes, filtros }) {
  const healthMetrics = useMemo(() => {
    const cedentesFiltrados = filtros.cedenteFilter === 'todos' 
      ? cedentes 
      : cedentes.filter(c => c.id === filtros.cedenteFilter);

    const sacadosFiltrados = filtros.cedenteFilter === 'todos'
      ? sacados
      : sacados.filter(s => cedentesFiltrados.some(c => c.id === s.cedente_id));

    const interacoesFiltradas = filtros.cedenteFilter === 'todos'
      ? interacoes
      : interacoes.filter(i => cedentesFiltrados.some(c => c.id === i.cedente_id));

    const healthCedentes = {
      'Saudável': cedentesFiltrados.filter(c => c.health_cedente === 'Saudável').length,
      'Atenção': cedentesFiltrados.filter(c => c.health_cedente === 'Atenção').length,
      'Crítico': cedentesFiltrados.filter(c => c.health_cedente === 'Crítico').length,
    };

    const healthSacados = {
      'Saudável': sacadosFiltrados.filter(s => s.health_sacado === 'Saudável' || s.flag_sacado_saudavel).length,
      'Atenção': sacadosFiltrados.filter(s => s.health_sacado === 'Atenção' || s.flag_sacado_atencao).length,
      'Crítico': sacadosFiltrados.filter(s => s.health_sacado === 'Crítico' || s.flag_sacado_critico).length,
    };

    const atritorMedio = cedentesFiltrados.length > 0
      ? cedentesFiltrados.reduce((sum, c) => sum + (c.media_indice_atrito || 0), 0) / cedentesFiltrados.length
      : 0;

    const interacoesCriticasTotal = interacoesFiltradas.filter(i => i.e_critica).length;
    const interacoesPositivasTotal = interacoesFiltradas.filter(i => i.e_positiva).length;

    return {
      healthCedentes,
      healthSacados,
      atritorMedio,
      interacoesCriticasTotal,
      interacoesPositivasTotal,
      totalCedentes: cedentesFiltrados.length,
      totalSacados: sacadosFiltrados.length,
    };
  }, [cedentes, sacados, interacoes, filtros]);

  const dadosHealthCedentes = Object.entries(healthMetrics.healthCedentes).map(([name, value]) => ({
    name,
    value,
    color: COLORS[name],
  }));

  const dadosHealthSacados = Object.entries(healthMetrics.healthSacados).map(([name, value]) => ({
    name,
    value,
    color: COLORS[name],
  }));

  const distribuicaoAtrito = useMemo(() => {
    const cedentesFiltrados = filtros.cedenteFilter === 'todos' 
      ? cedentes 
      : cedentes.filter(c => c.id === filtros.cedenteFilter);

    const faixas = {
      'Baixo (0-30)': 0,
      'Médio (31-60)': 0,
      'Alto (61-100)': 0,
    };

    cedentesFiltrados.forEach(c => {
      const atrito = c.media_indice_atrito || 0;
      if (atrito <= 30) faixas['Baixo (0-30)']++;
      else if (atrito <= 60) faixas['Médio (31-60)']++;
      else faixas['Alto (61-100)']++;
    });

    return Object.entries(faixas).map(([name, value]) => ({ name, value }));
  }, [cedentes, filtros]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-600 to-green-700 text-white">
          <CardContent className="p-6">
            <Activity className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-emerald-100 text-sm font-medium mb-1">Cedentes Saudáveis</p>
            <p className="text-4xl font-bold">{healthMetrics.healthCedentes['Saudável']}</p>
            <p className="text-emerald-100 text-xs mt-2">
              {((healthMetrics.healthCedentes['Saudável'] / healthMetrics.totalCedentes) * 100 || 0).toFixed(0)}% do total
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <CardContent className="p-6">
            <AlertTriangle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-orange-100 text-sm font-medium mb-1">Em Atenção</p>
            <p className="text-4xl font-bold">{healthMetrics.healthCedentes['Atenção']}</p>
            <p className="text-orange-100 text-xs mt-2">Cedentes</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-600 to-red-700 text-white">
          <CardContent className="p-6">
            <AlertTriangle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-red-100 text-sm font-medium mb-1">Críticos</p>
            <p className="text-4xl font-bold">{healthMetrics.healthCedentes['Crítico']}</p>
            <p className="text-red-100 text-xs mt-2">Requerem ação imediata</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <CardContent className="p-6">
            <TrendingUp className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-blue-100 text-sm font-medium mb-1">Atrito Médio</p>
            <p className="text-4xl font-bold">{healthMetrics.atritorMedio.toFixed(0)}</p>
            <p className="text-blue-100 text-xs mt-2">Índice 0-100</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg">Health - Cedentes</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dadosHealthCedentes}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {dadosHealthCedentes.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg">Health - Sacados</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dadosHealthSacados}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {dadosHealthSacados.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg">Distribuição de Atrito - Cedentes</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={distribuicaoAtrito}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" name="Quantidade" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-50 to-green-50">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4">Interações Positivas</h3>
            <p className="text-5xl font-bold text-emerald-600 mb-2">{healthMetrics.interacoesPositivasTotal}</p>
            <p className="text-sm text-slate-600">Contribuem para melhoria do relacionamento</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-50 to-red-50">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4">Interações Críticas</h3>
            <p className="text-5xl font-bold text-rose-600 mb-2">{healthMetrics.interacoesCriticasTotal}</p>
            <p className="text-sm text-slate-600">Requerem atenção e intervenção</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}