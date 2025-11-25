import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  MessageSquare, 
  AlertTriangle, 
  CheckSquare, 
  StickyNote,
  Calendar,
  TrendingUp
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

// Função para parsear datas corretamente sem problemas de fuso horário
const parseDataSegura = (dataStr) => {
  if (!dataStr) return new Date();
  // Se a data tem horário (ISO com T), usar parseISO
  if (dataStr.includes('T')) {
    return parseISO(dataStr);
  }
  // Se é apenas data (YYYY-MM-DD), criar data local sem fuso
  const [ano, mes, dia] = dataStr.split('-').map(Number);
  return new Date(ano, mes - 1, dia, 12, 0, 0); // Meio-dia para evitar problemas de fuso
};

// Formatar data: se tem horário real mostra em horário local, senão só a data
const formatarDataEvento = (dataStr) => {
  if (!dataStr) return '';
  // Se a data original tem horário (T seguido de hora), mostrar horário local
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
  // Se não tem horário real, mostrar apenas a data
  const data = parseDataSegura(dataStr);
  return format(data, "dd/MM/yyyy", { locale: ptBR });
};
import { formatarValor } from "@/components/utils/formatters";

/**
 * Feed unificado de atividades - Consolida títulos, alertas, interações, notas e tarefas
 * em uma timeline cronológica reversa
 */
export default function FeedAtividades({ entidadeId, tipoEntidade }) {
  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos-feed', entidadeId, tipoEntidade],
    queryFn: async () => {
      if (tipoEntidade === "Cedente") {
        return await base44.entities.Titulo.filter({ cedente_id: entidadeId });
      } else {
        return await base44.entities.Titulo.filter({ sacado_id: entidadeId });
      }
    },
    enabled: !!entidadeId,
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes-feed', entidadeId, tipoEntidade],
    queryFn: async () => {
      if (tipoEntidade === "Cedente") {
        return await base44.entities.Interacao.filter({ cedente_id: entidadeId });
      } else {
        return await base44.entities.Interacao.filter({ sacado_id: entidadeId });
      }
    },
    enabled: !!entidadeId,
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ['alertas-feed', entidadeId, tipoEntidade],
    queryFn: async () => {
      if (tipoEntidade === "Cedente") {
        return await base44.entities.Alerta.filter({ cedente_id: entidadeId });
      } else {
        return await base44.entities.Alerta.filter({ sacado_id: entidadeId });
      }
    },
    enabled: !!entidadeId,
  });

  const { data: tarefas = [] } = useQuery({
    queryKey: ['tarefas-feed', entidadeId, tipoEntidade],
    queryFn: () => base44.entities.Tarefa.filter({ entidade_id: entidadeId, tipo_entidade: tipoEntidade }),
    enabled: !!entidadeId,
  });

  const { data: notas = [] } = useQuery({
    queryKey: ['notas-feed', entidadeId, tipoEntidade],
    queryFn: () => base44.entities.Nota.filter({ entidade_id: entidadeId, tipo_entidade: tipoEntidade }),
    enabled: !!entidadeId,
  });

  const feedUnificado = React.useMemo(() => {
    const items = [];

    // TÍTULOS - Últimos 10 mais recentes
    titulos.slice(0, 10).forEach(titulo => {
      const dataOriginal = titulo.created_date || titulo.data_emissao;
      items.push({
        id: `titulo-${titulo.id}`,
        tipo: 'titulo',
        data: parseDataSegura(dataOriginal),
        dataOriginal: dataOriginal,
        titulo: `Título ${titulo.numero_titulo}`,
        descricao: `${titulo.status} - ${formatarValor(titulo.valor_nominal)}`,
        status: titulo.status,
        icon: FileText,
        cor: titulo.status === 'Em Atraso' ? 'red' : titulo.status === 'Pago' ? 'green' : 'blue'
      });
    });

    // INTERAÇÕES - Últimas 10
    interacoes.slice(0, 10).forEach(interacao => {
      items.push({
        id: `interacao-${interacao.id}`,
        tipo: 'interacao',
        data: parseDataSegura(interacao.created_date),
        dataOriginal: interacao.created_date,
        titulo: `${interacao.area_responsavel} - ${interacao.clima}`,
        descricao: interacao.tipos_interacao?.join(', ') || 'Interação registrada',
        critica: interacao.e_critica,
        icon: MessageSquare,
        cor: interacao.e_critica ? 'red' : interacao.e_positiva ? 'green' : 'gray'
      });
    });

    // ALERTAS - Últimos 5
    alertas.slice(0, 5).forEach(alerta => {
      items.push({
        id: `alerta-${alerta.id}`,
        tipo: 'alerta',
        data: parseDataSegura(alerta.created_date),
        dataOriginal: alerta.created_date,
        titulo: alerta.tipo,
        descricao: alerta.descricao,
        prioridade: alerta.prioridade,
        icon: AlertTriangle,
        cor: alerta.prioridade === 'Alta' ? 'red' : 'amber'
      });
    });

    // TAREFAS - Últimas 5
    tarefas.slice(0, 5).forEach(tarefa => {
      items.push({
        id: `tarefa-${tarefa.id}`,
        tipo: 'tarefa',
        data: parseDataSegura(tarefa.created_date),
        dataOriginal: tarefa.created_date,
        titulo: tarefa.titulo,
        descricao: `${tarefa.status} - ${tarefa.prioridade}`,
        status: tarefa.status,
        icon: CheckSquare,
        cor: tarefa.status === 'Concluída' ? 'green' : tarefa.prioridade === 'Urgente' ? 'red' : 'blue'
      });
    });

    // NOTAS - Últimas 5
    notas.slice(0, 5).forEach(nota => {
      items.push({
        id: `nota-${nota.id}`,
        tipo: 'nota',
        data: parseDataSegura(nota.created_date),
        dataOriginal: nota.created_date,
        titulo: nota.tipo_nota || 'Nota',
        descricao: nota.conteudo?.substring(0, 100) + (nota.conteudo?.length > 100 ? '...' : ''),
        icon: StickyNote,
        cor: 'slate'
      });
    });

    // Ordenar por data decrescente e pegar os 20 mais recentes
    return items.sort((a, b) => b.data - a.data).slice(0, 20);
  }, [titulos, interacoes, alertas, tarefas, notas]);

  const cores = {
    red: "bg-red-100 text-red-700 border-red-200",
    green: "bg-green-100 text-green-700 border-green-200",
    blue: "bg-blue-100 text-blue-700 border-blue-200",
    amber: "bg-amber-100 text-amber-700 border-amber-200",
    gray: "bg-gray-100 text-gray-700 border-gray-200",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <Card className="bg-white border-slate-200 shadow-lg">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-purple-600" />
          Feed de Atividades (Últimos 20 eventos)
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        {feedUnificado.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-400">Nenhuma atividade registrada ainda</p>
          </div>
        ) : (
          <div className="space-y-4">
            {feedUnificado.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="flex gap-4 items-start">
                  <div className="flex-shrink-0">
                    <div className={`w-10 h-10 rounded-full ${cores[item.cor]} border flex items-center justify-center`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="font-semibold text-slate-900 text-sm">{item.titulo}</p>
                        <p className="text-sm text-slate-600 mt-1 line-clamp-2">{item.descricao}</p>
                      </div>
                      <Badge variant="outline" className="text-xs whitespace-nowrap">
                        {item.tipo}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-2">
                      {formatarDataEvento(item.dataOriginal)}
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