import React, { useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { MessageSquare, CheckSquare, Clock, TrendingUp, Users } from "lucide-react";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function RelatorioComunicacaoInterna({ notas, tarefas, cedentes, sacados, filtros }) {
  const metricas = useMemo(() => {
    const notasFiltradas = notas.filter(n => {
      if (filtros.cedenteFilter !== 'todos') {
        return n.entidade_id === filtros.cedenteFilter && n.tipo_entidade === 'Cedente';
      }
      return true;
    });

    const tarefasFiltradas = tarefas.filter(t => {
      if (filtros.cedenteFilter !== 'todos') {
        return t.entidade_id === filtros.cedenteFilter && t.tipo_entidade === 'Cedente';
      }
      return true;
    });

    const totalNotas = notasFiltradas.length;
    const notasRecentes = notasFiltradas.filter(n => {
      const dias = (new Date() - new Date(n.created_date)) / (1000 * 60 * 60 * 24);
      return dias <= 30;
    }).length;

    const totalTarefas = tarefasFiltradas.length;
    const tarefasPendentes = tarefasFiltradas.filter(t => t.status === 'Pendente').length;
    const tarefasConcluidas = tarefasFiltradas.filter(t => t.status === 'Concluída').length;
    const tarefasAndamento = tarefasFiltradas.filter(t => t.status === 'Em Andamento').length;
    
    const taxaConclusao = totalTarefas > 0 ? (tarefasConcluidas / totalTarefas) * 100 : 0;

    const tarefasVencidas = tarefasFiltradas.filter(t => {
      if (!t.data_vencimento || t.status === 'Concluída') return false;
      return new Date(t.data_vencimento) < new Date();
    }).length;

    const tempoMedioConclusao = tarefasFiltradas
      .filter(t => t.status === 'Concluída' && t.data_conclusao)
      .reduce((acc, t) => {
        const dias = (new Date(t.data_conclusao) - new Date(t.created_date)) / (1000 * 60 * 60 * 24);
        return acc + dias;
      }, 0) / (tarefasConcluidas || 1);

    return {
      totalNotas,
      notasRecentes,
      totalTarefas,
      tarefasPendentes,
      tarefasConcluidas,
      tarefasAndamento,
      tarefasVencidas,
      taxaConclusao,
      tempoMedioConclusao,
    };
  }, [notas, tarefas, filtros]);

  const distribuicaoNotasPorTipo = useMemo(() => {
    const notasFiltradas = filtros.cedenteFilter === 'todos' 
      ? notas 
      : notas.filter(n => n.entidade_id === filtros.cedenteFilter && n.tipo_entidade === 'Cedente');

    const tipos = {};
    notasFiltradas.forEach(n => {
      const tipo = n.tipo_nota || 'Nota Geral';
      tipos[tipo] = (tipos[tipo] || 0) + 1;
    });

    return Object.entries(tipos)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [notas, filtros]);

  const distribuicaoTarefasPorStatus = useMemo(() => {
    return [
      { name: 'Pendente', value: metricas.tarefasPendentes, color: '#f59e0b' },
      { name: 'Em Andamento', value: metricas.tarefasAndamento, color: '#3b82f6' },
      { name: 'Concluída', value: metricas.tarefasConcluidas, color: '#10b981' },
    ];
  }, [metricas]);

  const tarefasPorPrioridade = useMemo(() => {
    const tarefasFiltradas = filtros.cedenteFilter === 'todos'
      ? tarefas
      : tarefas.filter(t => t.entidade_id === filtros.cedenteFilter && t.tipo_entidade === 'Cedente');

    const prioridades = {
      'Urgente': tarefasFiltradas.filter(t => t.prioridade === 'Urgente').length,
      'Alta': tarefasFiltradas.filter(t => t.prioridade === 'Alta').length,
      'Média': tarefasFiltradas.filter(t => t.prioridade === 'Média').length,
      'Baixa': tarefasFiltradas.filter(t => t.prioridade === 'Baixa').length,
    };

    return Object.entries(prioridades).map(([name, value]) => ({ name, value }));
  }, [tarefas, filtros]);

  const efetividadePorSetor = useMemo(() => {
    const setores = ['CS', 'Cobrança', 'Operacional', 'Crédito', 'Gestão'];
    
    return setores.map(setor => {
      const tarefasSetor = tarefas.filter(t => t.setor === setor);
      const concluidas = tarefasSetor.filter(t => t.status === 'Concluída').length;
      const taxa = tarefasSetor.length > 0 ? (concluidas / tarefasSetor.length) * 100 : 0;
      
      return {
        setor,
        taxa,
        total: tarefasSetor.length,
      };
    });
  }, [tarefas]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-600 to-purple-700 text-white">
          <CardContent className="p-6">
            <MessageSquare className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-purple-100 text-sm font-medium mb-1">Total de Notas</p>
            <p className="text-4xl font-bold">{metricas.totalNotas}</p>
            <p className="text-purple-100 text-xs mt-2">{metricas.notasRecentes} nos últimos 30 dias</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <CardContent className="p-6">
            <CheckSquare className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-blue-100 text-sm font-medium mb-1">Tarefas Totais</p>
            <p className="text-4xl font-bold">{metricas.totalTarefas}</p>
            <p className="text-blue-100 text-xs mt-2">{metricas.tarefasPendentes} pendentes</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-600 to-green-700 text-white">
          <CardContent className="p-6">
            <TrendingUp className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-emerald-100 text-sm font-medium mb-1">Taxa Conclusão</p>
            <p className="text-4xl font-bold">{metricas.taxaConclusao.toFixed(0)}%</p>
            <p className="text-emerald-100 text-xs mt-2">{metricas.tarefasConcluidas} concluídas</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <CardContent className="p-6">
            <Clock className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-orange-100 text-sm font-medium mb-1">Tempo Médio</p>
            <p className="text-4xl font-bold">{metricas.tempoMedioConclusao.toFixed(0)}</p>
            <p className="text-orange-100 text-xs mt-2">dias para conclusão</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg">Notas por Tipo</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={distribuicaoNotasPorTipo}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" style={{ fontSize: 11 }} angle={-45} textAnchor="end" height={100} />
                <YAxis stroke="#64748b" />
                <Tooltip />
                <Bar dataKey="value" fill="#8b5cf6" name="Quantidade" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg">Tarefas por Status</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={distribuicaoTarefasPorStatus}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {distribuicaoTarefasPorStatus.map((entry, index) => (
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
          <CardTitle className="text-lg">Tarefas por Prioridade</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={tarefasPorPrioridade}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Bar dataKey="value" fill="#ef4444" name="Quantidade" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            Efetividade por Setor (Taxa de Conclusão %)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={efetividadePorSetor}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="setor" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Bar dataKey="taxa" fill="#10b981" name="Taxa Conclusão (%)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {metricas.tarefasVencidas > 0 && (
        <Card className="border-0 shadow-xl bg-gradient-to-r from-rose-50 to-red-50 border-red-200">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center">
                <Clock className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 text-lg">Atenção: Tarefas Vencidas</h3>
                <p className="text-slate-600 mt-1">
                  Existem <strong className="text-red-600">{metricas.tarefasVencidas} tarefas vencidas</strong> que requerem atenção imediata
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}