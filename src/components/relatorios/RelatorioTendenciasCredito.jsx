import React, { useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, DollarSign, AlertTriangle } from "lucide-react";
import { formatarValor } from "@/components/utils/formatters";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format, parseISO, startOfMonth, eachMonthOfInterval, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function RelatorioTendenciasCredito({ cedentes, sacados, titulos, interacoes, alertas, filtros }) {
  const tendenciasTemporais = useMemo(() => {
    const meses = eachMonthOfInterval({
      start: subMonths(new Date(), 5),
      end: new Date()
    });

    return meses.map(mes => {
      const mesStr = format(mes, 'yyyy-MM');
      
      const titulosMes = titulos.filter(t => {
        const vencimento = parseISO(t.data_vencimento);
        return format(startOfMonth(vencimento), 'yyyy-MM') === mesStr;
      });

      const valorAberto = titulosMes
        .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
        .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

      const titulosAtrasados = titulosMes.filter(t => t.status === 'Em Atraso').length;
      const taxaInadimplencia = titulosMes.length > 0 ? (titulosAtrasados / titulosMes.length) * 100 : 0;

      const interacoesMes = interacoes.filter(i => {
        const created = new Date(i.created_date);
        return format(startOfMonth(created), 'yyyy-MM') === mesStr;
      });

      const interacoesCriticas = interacoesMes.filter(i => i.e_critica).length;

      const alertasMes = alertas.filter(a => {
        const created = new Date(a.created_date);
        return format(startOfMonth(created), 'yyyy-MM') === mesStr && a.prioridade === 'Alta';
      }).length;

      return {
        mes: format(mes, 'MMM/yy', { locale: ptBR }),
        valorAberto: valorAberto / 1000,
        taxaInadimplencia,
        interacoesCriticas,
        alertasAlta: alertasMes,
      };
    });
  }, [titulos, interacoes, alertas]);

  const metricas = useMemo(() => {
    const totalValorAberto = titulos
      .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

    const titulosAtrasados = titulos.filter(t => t.status === 'Em Atraso').length;
    const taxaInadimplenciaAtual = titulos.length > 0 ? (titulosAtrasados / titulos.length) * 100 : 0;

    const cedentesCriticos = cedentes.filter(c => c.health_cedente === 'Crítico').length;
    const exposicaoCritica = cedentes
      .filter(c => c.health_cedente === 'Crítico')
      .reduce((sum, c) => sum + (c.valor_em_aberto || 0), 0);

    const alertasAlta = alertas.filter(a => a.prioridade === 'Alta' && ['Novo', 'Em Andamento'].includes(a.status)).length;

    const crescimentoCarteira = tendenciasTemporais.length >= 2
      ? ((tendenciasTemporais[tendenciasTemporais.length - 1].valorAberto - tendenciasTemporais[0].valorAberto) / tendenciasTemporais[0].valorAberto) * 100
      : 0;

    return {
      totalValorAberto,
      taxaInadimplenciaAtual,
      cedentesCriticos,
      exposicaoCritica,
      alertasAlta,
      crescimentoCarteira,
    };
  }, [titulos, cedentes, alertas, tendenciasTemporais]);

  const concentracaoRisco = useMemo(() => {
    return cedentes
      .sort((a, b) => (b.valor_em_aberto || 0) - (a.valor_em_aberto || 0))
      .slice(0, 10)
      .map(c => ({
        nome: c.nome.length > 20 ? c.nome.substring(0, 20) + '...' : c.nome,
        exposicao: (c.valor_em_aberto || 0) / 1000,
        health: c.health_cedente,
        percCriticos: c.percentual_sacados_criticos || 0,
      }));
  }, [cedentes]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <CardContent className="p-6">
            <DollarSign className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-blue-100 text-sm font-medium mb-1">Exposição Total</p>
            <p className="text-3xl font-bold">{formatarValor(metricas.totalValorAberto)}</p>
            <div className="flex items-center gap-1 mt-2 text-xs">
              {metricas.crescimentoCarteira >= 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              <span>{Math.abs(metricas.crescimentoCarteira).toFixed(1)}% vs 6 meses atrás</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-600 to-red-700 text-white">
          <CardContent className="p-6">
            <AlertTriangle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-red-100 text-sm font-medium mb-1">Taxa Inadimplência</p>
            <p className="text-4xl font-bold">{metricas.taxaInadimplenciaAtual.toFixed(1)}%</p>
            <p className="text-red-100 text-xs mt-2">Carteira atual</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <CardContent className="p-6">
            <AlertTriangle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-orange-100 text-sm font-medium mb-1">Exposição Crítica</p>
            <p className="text-3xl font-bold">{formatarValor(metricas.exposicaoCritica)}</p>
            <p className="text-orange-100 text-xs mt-2">{metricas.cedentesCriticos} cedentes críticos</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-600 to-purple-700 text-white">
          <CardContent className="p-6">
            <AlertTriangle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-purple-100 text-sm font-medium mb-1">Alertas Alta</p>
            <p className="text-4xl font-bold">{metricas.alertasAlta}</p>
            <p className="text-purple-100 text-xs mt-2">Requerem ação imediata</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Evolução da Carteira (6 meses)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={tendenciasTemporais}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" style={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="valorAberto" 
                stroke="#3b82f6" 
                strokeWidth={3}
                name="Valor Aberto (R$ mil)"
                dot={{ fill: '#3b82f6', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            Tendência de Inadimplência
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={tendenciasTemporais}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" style={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="taxaInadimplencia" 
                stroke="#ef4444" 
                strokeWidth={3}
                name="Taxa Inadimplência (%)"
                dot={{ fill: '#ef4444', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
            Concentração de Risco - Top 10 Cedentes
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={concentracaoRisco}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="nome" stroke="#64748b" style={{ fontSize: 11 }} angle={-45} textAnchor="end" height={100} />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Legend />
              <Bar dataKey="exposicao" fill="#3b82f6" name="Exposição (R$ mil)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-purple-600" />
            Indicadores de Alerta
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={tendenciasTemporais}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" stroke="#64748b" style={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Legend />
              <Bar dataKey="interacoesCriticas" fill="#ef4444" name="Interações Críticas" radius={[8, 8, 0, 0]} />
              <Bar dataKey="alertasAlta" fill="#a855f7" name="Alertas Alta" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}