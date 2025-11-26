import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  FileText, MessageSquare, Bell, CheckCircle, AlertCircle, 
  Upload, Calendar, TrendingUp, Filter
} from "lucide-react";
import { format, subDays, isAfter, isBefore, startOfDay, endOfDay, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

// Função para parsear datas corretamente sem problemas de fuso horário
const parseDataSegura = (dataStr) => {
  if (!dataStr) return new Date();
  if (dataStr.includes('T')) {
    return parseISO(dataStr);
  }
  const [ano, mes, dia] = dataStr.split('-').map(Number);
  return new Date(ano, mes - 1, dia, 12, 0, 0);
};

// Formatar data: se tem horário real mostra em horário local, senão só a data
const formatarDataEvento = (dataStr) => {
  if (!dataStr) return '';
  if (dataStr.includes('T') && !dataStr.endsWith('T00:00:00.000Z') && !dataStr.includes('T00:00:00')) {
    const d = new Date(dataStr);
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo'
    }).replace(',', ' às');
  }
  const data = parseDataSegura(dataStr);
  return format(data, "dd/MM/yyyy", { locale: ptBR });
};

/**
 * Feed de atividades com filtros avançados
 * Mostra histórico completo com datas claras
 */
export default function FeedAtividadesFiltrado({ entidadeId, tipoEntidade }) {
  const [periodo, setPeriodo] = useState("ultimos30");
  const [tipoEvento, setTipoEvento] = useState("todos");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list(),
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ['alertas'],
    queryFn: () => base44.entities.Alerta.list(),
  });

  const { data: tarefas = [] } = useQuery({
    queryKey: ['tarefas'],
    queryFn: () => base44.entities.Tarefa.list(),
  });

  const { data: notas = [] } = useQuery({
    queryKey: ['notas'],
    queryFn: () => base44.entities.Nota.list(),
  });

  const { data: parcelas = [] } = useQuery({
    queryKey: ['parcelas'],
    queryFn: () => base44.entities.Parcela.list(),
  });

  const feed = useMemo(() => {
    const atividades = [];
    const hoje = new Date();

    // Calcular intervalo de datas
    let dataInicioFiltro = startOfDay(new Date(0));
    let dataFimFiltro = endOfDay(hoje);

    if (periodo === "hoje") {
      dataInicioFiltro = startOfDay(hoje);
    } else if (periodo === "ultimos7") {
      dataInicioFiltro = startOfDay(subDays(hoje, 7));
    } else if (periodo === "ultimos30") {
      dataInicioFiltro = startOfDay(subDays(hoje, 30));
    } else if (periodo === "personalizado" && dataInicio && dataFim) {
      dataInicioFiltro = startOfDay(new Date(dataInicio));
      dataFimFiltro = endOfDay(new Date(dataFim));
    }

    // Títulos
    const titulosFiltrados = tipoEntidade === 'Cedente' 
      ? titulos.filter(t => t.cedente_id === entidadeId)
      : titulos.filter(t => t.sacado_id === entidadeId);

    titulosFiltrados.slice(0, 20).forEach(titulo => {
      const dataOriginal = titulo.created_date;
      const dataCriacao = parseDataSegura(dataOriginal);
      if (isAfter(dataCriacao, dataInicioFiltro) && isBefore(dataCriacao, dataFimFiltro)) {
        atividades.push({
          tipo: 'titulo_criado',
          icone: FileText,
          cor: 'text-blue-600',
          corBg: 'bg-blue-100',
          titulo: `Título ${titulo.numero_titulo} criado`,
          descricao: `Valor: R$ ${titulo.valor_nominal?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
          data: dataCriacao,
          dataOriginal: dataOriginal,
          badge: { text: 'Título', color: 'bg-blue-100 text-blue-800' }
        });
      }
    });

    // Parcelas
    const tituloIds = titulosFiltrados.map(t => t.id);
    const parcelasFiltradas = parcelas.filter(p => tituloIds.includes(p.titulo_id));
    
    parcelasFiltradas.forEach(parcela => {
      if (parcela.data_pagamento) {
        const dataOriginal = parcela.data_pagamento;
        const dataPagamento = parseDataSegura(dataOriginal);
        if (isAfter(dataPagamento, dataInicioFiltro) && isBefore(dataPagamento, dataFimFiltro)) {
          atividades.push({
            tipo: 'parcela_paga',
            icone: CheckCircle,
            cor: 'text-green-600',
            corBg: 'bg-green-100',
            titulo: `Parcela ${parcela.numero_parcela} paga`,
            descricao: `Valor: R$ ${parcela.valor?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
            data: dataPagamento,
            dataOriginal: dataOriginal,
            badge: { text: 'Parcela', color: 'bg-green-100 text-green-800' }
          });
        }
      }
    });

    // Interações - para Cedente, mostrar TODAS as interações (mesmo as de sacados deste cedente)
    const interacoesFiltradas = tipoEntidade === 'Cedente'
      ? interacoes.filter(i => i.cedente_id === entidadeId)
      : interacoes.filter(i => i.sacado_id === entidadeId);

    interacoesFiltradas.forEach(interacao => {
      const dataOriginal = interacao.created_date;
      const dataInteracao = parseDataSegura(dataOriginal);
      if (isAfter(dataInteracao, dataInicioFiltro) && isBefore(dataInteracao, dataFimFiltro)) {
        // Montar descrição mais completa
        let descricao = `${interacao.area_responsavel} - ${interacao.clima}`;
        if (interacao.sacado_nome && tipoEntidade === 'Cedente') {
          descricao = `Sacado: ${interacao.sacado_nome} | ${descricao}`;
        }
        if (interacao.observacao) {
          descricao += ` | ${interacao.observacao.substring(0, 60)}...`;
        }
        
        atividades.push({
          tipo: 'interacao',
          icone: MessageSquare,
          cor: interacao.e_positiva ? 'text-green-600' : (interacao.e_critica ? 'text-red-600' : 'text-purple-600'),
          corBg: interacao.e_positiva ? 'bg-green-100' : (interacao.e_critica ? 'bg-red-100' : 'bg-purple-100'),
          titulo: interacao.e_positiva ? `✅ ${interacao.tipos_interacao?.[0] || 'Interação positiva'}` : `Interação registrada`,
          descricao: descricao,
          data: dataInteracao,
          dataOriginal: dataOriginal,
          badge: { 
            text: interacao.e_positiva ? 'Positiva' : (interacao.e_critica ? 'Crítica' : 'Interação'), 
            color: interacao.e_positiva ? 'bg-green-100 text-green-800' : (interacao.e_critica ? 'bg-red-100 text-red-800' : 'bg-purple-100 text-purple-800')
          }
        });
      }
    });

    // Alertas - para Cedente, mostrar TODOS os alertas (mesmo os de sacados deste cedente)
    const alertasFiltrados = tipoEntidade === 'Cedente'
      ? alertas.filter(a => a.cedente_id === entidadeId)
      : alertas.filter(a => a.sacado_id === entidadeId);

    alertasFiltrados.forEach(alerta => {
      const dataOriginal = alerta.created_date;
      const dataAlerta = parseDataSegura(dataOriginal);
      if (isAfter(dataAlerta, dataInicioFiltro) && isBefore(dataAlerta, dataFimFiltro)) {
        atividades.push({
          tipo: 'alerta',
          icone: Bell,
          cor: 'text-orange-600',
          corBg: 'bg-orange-100',
          titulo: alerta.tipo,
          descricao: alerta.descricao?.substring(0, 80) + '...',
          data: dataAlerta,
          dataOriginal: dataOriginal,
          badge: { text: alerta.prioridade, color: 'bg-orange-100 text-orange-800' }
        });
      }
    });

    // Tarefas
    const tarefasFiltradas = tarefas.filter(t => 
      t.entidade_id === entidadeId && t.tipo_entidade === tipoEntidade
    );

    tarefasFiltradas.slice(0, 10).forEach(tarefa => {
      const dataOriginal = tarefa.created_date;
      const dataTarefa = parseDataSegura(dataOriginal);
      if (isAfter(dataTarefa, dataInicioFiltro) && isBefore(dataTarefa, dataFimFiltro)) {
        atividades.push({
          tipo: 'tarefa',
          icone: CheckCircle,
          cor: 'text-cyan-600',
          corBg: 'bg-cyan-100',
          titulo: tarefa.titulo,
          descricao: `Status: ${tarefa.status} - ${tarefa.prioridade}`,
          data: dataTarefa,
          dataOriginal: dataOriginal,
          badge: { text: 'Tarefa', color: 'bg-cyan-100 text-cyan-800' }
        });
      }
    });

    // Notas
    const notasFiltradas = notas.filter(n => 
      n.entidade_id === entidadeId && n.tipo_entidade === tipoEntidade
    );

    notasFiltradas.slice(0, 10).forEach(nota => {
      const dataOriginal = nota.created_date;
      const dataNota = parseDataSegura(dataOriginal);
      if (isAfter(dataNota, dataInicioFiltro) && isBefore(dataNota, dataFimFiltro)) {
        atividades.push({
          tipo: 'nota',
          icone: MessageSquare,
          cor: 'text-slate-600',
          corBg: 'bg-slate-100',
          titulo: nota.tipo_nota,
          descricao: nota.conteudo?.substring(0, 80) + '...',
          data: dataNota,
          dataOriginal: dataOriginal,
          badge: { text: 'Nota', color: 'bg-slate-100 text-slate-800' }
        });
      }
    });

    // Ordenar por data (mais recente primeiro)
    atividades.sort((a, b) => b.data - a.data);

    // Filtrar por tipo de evento
    if (tipoEvento !== 'todos') {
      return atividades.filter(a => a.tipo === tipoEvento);
    }

    return atividades.slice(0, 50);
  }, [titulos, interacoes, alertas, tarefas, notas, parcelas, entidadeId, tipoEntidade, periodo, tipoEvento, dataInicio, dataFim]);

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Histórico de Atividades ({feed.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-5">
        {/* Filtros */}
        <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-slate-600" />
            <span className="font-semibold text-slate-900">Filtros</span>
          </div>
          
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <Label className="text-sm text-slate-700 mb-1">Período</Label>
              <Select value={periodo} onValueChange={setPeriodo}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hoje">Hoje</SelectItem>
                  <SelectItem value="ultimos7">Últimos 7 dias</SelectItem>
                  <SelectItem value="ultimos30">Últimos 30 dias</SelectItem>
                  <SelectItem value="personalizado">Período personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm text-slate-700 mb-1">Tipo de Evento</Label>
              <Select value={tipoEvento} onValueChange={setTipoEvento}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os eventos</SelectItem>
                  <SelectItem value="titulo_criado">Criação de título</SelectItem>
                  <SelectItem value="parcela_paga">Parcela paga</SelectItem>
                  <SelectItem value="interacao">Interações</SelectItem>
                  <SelectItem value="alerta">Alertas</SelectItem>
                  <SelectItem value="tarefa">Tarefas</SelectItem>
                  <SelectItem value="nota">Notas</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {periodo === "personalizado" && (
              <div className="md:col-span-2 grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-slate-700 mb-1">Data Início</Label>
                  <Input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
                </div>
                <div>
                  <Label className="text-sm text-slate-700 mb-1">Data Fim</Label>
                  <Input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Feed */}
        {feed.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-8">Nenhuma atividade encontrada para os filtros selecionados</p>
        ) : (
          <div className="space-y-4 max-h-[600px] overflow-y-auto">
            {feed.map((atividade, idx) => {
              const Icone = atividade.icone;
              return (
                <div key={idx} className="flex gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors">
                  <div className={`w-10 h-10 rounded-full ${atividade.corBg} flex items-center justify-center flex-shrink-0`}>
                    <Icone className={`w-5 h-5 ${atividade.cor}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="font-semibold text-slate-900">{atividade.titulo}</p>
                      <Badge className={`${atividade.badge.color} text-xs flex-shrink-0`}>
                        {atividade.badge.text}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-600 mb-2">{atividade.descricao}</p>
                    <p className="text-xs text-slate-500 font-medium">
                      {formatarDataEvento(atividade.dataOriginal)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}