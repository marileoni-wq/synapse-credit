import React, { useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format, parseISO, startOfMonth, eachMonthOfInterval, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { TrendingUp, DollarSign, AlertCircle } from "lucide-react";

const COLORS = {
  aberto: '#3b82f6',
  pago: '#10b981',
  atrasado: '#ef4444',
  cancelado: '#64748b',
};

export default function GraficosFinanceiros({ titulos }) {
  const dadosTemporais = useMemo(() => {
    if (titulos.length === 0) return [];

    const mesesPassados = eachMonthOfInterval({
      start: subMonths(new Date(), 11),
      end: new Date()
    });

    return mesesPassados.map(mes => {
      const mesStr = format(mes, 'yyyy-MM');
      const titulosMes = titulos.filter(t => {
        const vencimento = parseISO(t.data_vencimento);
        return format(startOfMonth(vencimento), 'yyyy-MM') === mesStr;
      });

      const valorAberto = titulosMes
        .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
        .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

      const valorPago = titulosMes
        .filter(t => t.status === 'Pago')
        .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

      const titulosAtrasados = titulosMes.filter(t => t.status === 'Em Atraso').length;
      const totalTitulosMes = titulosMes.length;

      return {
        mes: format(mes, 'MMM/yy', { locale: ptBR }),
        valorAberto: valorAberto / 1000,
        valorPago: valorPago / 1000,
        taxaInadimplencia: totalTitulosMes > 0 ? (titulosAtrasados / totalTitulosMes) * 100 : 0,
        titulosAtrasados,
      };
    });
  }, [titulos]);

  const distribuicaoStatus = useMemo(() => {
    const grupos = {
      'Aberto': 0,
      'Em Atraso': 0,
      'Pago': 0,
      'Cancelado': 0,
    };

    titulos.forEach(t => {
      grupos[t.status] = (grupos[t.status] || 0) + (t.valor_nominal || 0);
    });

    return Object.entries(grupos)
      .filter(([_, valor]) => valor > 0)
      .map(([status, valor]) => ({
        name: status,
        value: valor / 1000,
        color: COLORS[status.toLowerCase().replace(' ', '')] || COLORS.cancelado
      }));
  }, [titulos]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-slate-200 rounded-lg shadow-lg">
          <p className="font-semibold text-slate-900">{label}</p>
          {payload.map((entry, idx) => (
            <p key={idx} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {entry.name.includes('Taxa') ? `${entry.value.toFixed(1)}%` : `R$ ${entry.value.toFixed(0)}k`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (titulos.length === 0) {
    return (
      <Card className="bg-white border-slate-200">
        <CardContent className="p-12 text-center">
          <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">Sem dados para exibir gráficos</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Evolução Temporal - Valores (R$ mil)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dadosTemporais}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" style={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="valorAberto" 
                stroke={COLORS.aberto} 
                strokeWidth={3}
                name="Valor em Aberto"
                dot={{ fill: COLORS.aberto, r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="valorPago" 
                stroke={COLORS.pago} 
                strokeWidth={3}
                name="Valor Pago"
                dot={{ fill: COLORS.pago, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertCircle className="w-5 h-5 text-red-600" />
            Taxa de Inadimplência (%)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dadosTemporais}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" style={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar 
                dataKey="taxaInadimplencia" 
                fill={COLORS.atrasado}
                name="Taxa Inadimplência"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="flex items-center gap-2 text-lg">
            <DollarSign className="w-5 h-5 text-green-600" />
            Distribuição por Status (R$ mil)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={distribuicaoStatus}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {distribuicaoStatus.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value) => `R$ ${value.toFixed(0)}k`}
              />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="bg-white border-slate-200">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertCircle className="w-5 h-5 text-orange-600" />
            Títulos Atrasados por Mês
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dadosTemporais}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" style={{ fontSize: 12 }} />
              <Tooltip 
                formatter={(value, name) => [value, 'Títulos Atrasados']}
                labelStyle={{ color: '#0f172a' }}
              />
              <Legend />
              <Bar 
                dataKey="titulosAtrasados" 
                fill="#f97316"
                name="Títulos Atrasados"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}