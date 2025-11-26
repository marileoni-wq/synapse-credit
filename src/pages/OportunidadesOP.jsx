import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { TrendingUp, Calendar, DollarSign, AlertCircle, Sparkles, ChevronRight, Target, Activity, Crosshair, Brain } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatarValor } from "@/components/utils/formatters";

const prioridadeColors = {
  'Alta': 'bg-red-600 text-white',
  'Média': 'bg-amber-600 text-white',
  'Baixa': 'bg-slate-600 text-white',
};

const statusColors = {
  'Nova': 'bg-emerald-700/80 text-white',
  'Em análise': 'bg-blue-700/80 text-white',
  'Proposta enviada': 'bg-purple-700/80 text-white',
  'Contato realizado': 'bg-cyan-700/80 text-white',
  'Convertida': 'bg-green-700/80 text-white',
  'Arquivada': 'bg-slate-700/80 text-white',
};

// Componente para exibir Janela de Oportunidade OU Situação de Cobrança (para atrasos)
function JanelaOportunidadeOuCobranca({ cedente, titulos, oportunidadesProximas, oportunidadeFoco }) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  
  // Verificar títulos em atraso do cedente
  const titulosCedente = titulos.filter(t => t.cedente_id === cedente?.id);
  const titulosEmAtraso = titulosCedente.filter(t => t.status === 'Em Atraso');
  const valorEmAtraso = titulosEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
  
  // Calcular dias de atraso
  let diasAtrasoMaisAntigo = 0;
  let tituloMaisAtrasado = null;
  titulosEmAtraso.forEach(t => {
    if (t.data_vencimento) {
      const dataVenc = new Date(t.data_vencimento + 'T00:00:00');
      const diasAtraso = Math.ceil((hoje - dataVenc) / (1000 * 60 * 60 * 24));
      if (diasAtraso > diasAtrasoMaisAntigo) {
        diasAtrasoMaisAntigo = diasAtraso;
        tituloMaisAtrasado = t;
      }
    }
  });
  
  // Se há títulos em atraso, mostrar situação de cobrança
  if (titulosEmAtraso.length > 0 && valorEmAtraso > 0) {
    return (
      <div className="space-y-3">
        <h4 className="text-red-400 uppercase tracking-wide text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          Situação de Cobrança
        </h4>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm p-2 rounded bg-red-900/30 border border-red-700/50">
            <span className="text-red-300">Títulos em atraso</span>
            <span className="text-red-200 font-bold">{titulosEmAtraso.length}</span>
          </div>
          <div className="flex items-center justify-between text-sm p-2 rounded bg-red-900/30 border border-red-700/50">
            <span className="text-red-300">Valor total atrasado</span>
            <span className="text-red-200 font-bold">{formatarValor(valorEmAtraso)}</span>
          </div>
          <div className="flex items-center justify-between text-sm p-2 rounded bg-red-900/30 border border-red-700/50">
            <span className="text-red-300">Maior atraso</span>
            <span className="text-red-200 font-bold">{diasAtrasoMaisAntigo} dias</span>
          </div>
        </div>
        <p className="text-sm text-red-400 font-medium mt-4">
          🚨 Prioridade: Cobrança urgente antes de novas operações
        </p>
      </div>
    );
  }
  
  // Caso contrário, mostrar janela de oportunidade normal
  return (
    <div className="space-y-3">
      <h4 className="text-slate-300 uppercase tracking-wide text-xs font-semibold">Janela de Oportunidade</h4>
      <div className="space-y-2">
        {oportunidadesProximas.slice(0, 3).map((op, idx) => (
          <div 
            key={idx} 
            className={`flex items-center justify-between text-sm p-2 rounded ${
              oportunidadeFoco?.id === op.id 
                ? 'bg-[#F97316]/20 border border-[#F97316]/50' 
                : ''
            }`}
          >
            <span className="text-slate-400">{op.periodo_relevante}</span>
            <span className="text-slate-200 font-medium">{formatarValor(op.valor_potencial)}</span>
          </div>
        ))}
      </div>
      {oportunidadeFoco && (
        <p className="text-sm text-[#F97316] font-medium mt-4">
          Janela em foco: {oportunidadeFoco.periodo_relevante}
          {oportunidadeFoco.sacado_nome && ` – com ${oportunidadeFoco.sacado_nome}`}
        </p>
      )}
    </div>
  );
}

// Componente para gerar justificativa dinâmica baseada nos dados reais
function JustificativaDinamica({ oportunidade, cedente, titulos, valorTotal, sacadoPrincipal, valorSacadoPrincipal, oportunidadesProximas }) {
  
  // Calcular dados reais do cedente/sacado/oportunidade
  const gerarJustificativa = () => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    // Calcular dados específicos do cedente
    const titulosCedente = titulos.filter(t => t.cedente_id === (oportunidade?.cedente_id || cedente?.id));
    const titulosEmAtraso = titulosCedente.filter(t => t.status === 'Em Atraso');
    const titulosAbertos = titulosCedente.filter(t => t.status === 'Aberto');
    const valorEmAtraso = titulosEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    const valorAberto = titulosAbertos.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    // Calcular dias de atraso do título mais antigo
    let diasAtrasoMaisAntigo = 0;
    let tituloMaisAtrasado = null;
    titulosEmAtraso.forEach(t => {
      if (t.data_vencimento) {
        const dataVenc = new Date(t.data_vencimento + 'T00:00:00');
        const diasAtraso = Math.ceil((hoje - dataVenc) / (1000 * 60 * 60 * 24));
        if (diasAtraso > diasAtrasoMaisAntigo) {
          diasAtrasoMaisAntigo = diasAtraso;
          tituloMaisAtrasado = t;
        }
      }
    });
    
    // Se há títulos em atraso, priorizar essa informação
    if (titulosEmAtraso.length > 0 && valorEmAtraso > 0) {
      const pontos = [];
      
      // ALERTA DE ATRASO
      pontos.push(
        `🚨 ATENÇÃO: ${titulosEmAtraso.length} título(s) em atraso totalizando ${formatarValor(valorEmAtraso)}.`
      );
      
      if (diasAtrasoMaisAntigo > 0) {
        pontos.push(
          `O título mais antigo está em atraso há ${diasAtrasoMaisAntigo} dias. Ação de cobrança urgente necessária.`
        );
      }
      
      // Sacado do título em atraso
      if (tituloMaisAtrasado?.sacado_id) {
        const sacadoAtrasado = oportunidade?.sacado_nome || 'sacado identificado';
        pontos.push(
          `Sacado responsável pelo atraso: ${sacadoAtrasado}. Priorizar contato imediato.`
        );
      }
      
      // Ação recomendada para atraso
      if (diasAtrasoMaisAntigo > 90) {
        pontos.push(
          `⚠️ Atraso superior a 90 dias. Avaliar protesto, renegociação ou acionamento jurídico.`
        );
      } else if (diasAtrasoMaisAntigo > 30) {
        pontos.push(
          `Recomendação: Ligação de cobrança + proposta de renegociação com condições especiais.`
        );
      } else {
        pontos.push(
          `Recomendação: Contato imediato para entender motivo do atraso e alinhar pagamento.`
        );
      }
      
      return (
        <div className="text-sm text-slate-300 leading-relaxed space-y-3">
          {pontos.map((ponto, idx) => (
            <p key={idx} className="flex items-start gap-2">
              <ChevronRight className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <span>{ponto}</span>
            </p>
          ))}
        </div>
      );
    }
    
    if (!oportunidade) {
      // Fallback quando não há oportunidade em foco
      return (
        <ul className="space-y-2 text-sm text-slate-300">
          <li className="flex items-start gap-2">
            <ChevronRight className="w-4 h-4 text-[#F97316] flex-shrink-0 mt-0.5" />
            <span>{formatarValor(valorTotal)} em oportunidades totais identificadas</span>
          </li>
          {sacadoPrincipal && (
            <li className="flex items-start gap-2">
              <ChevronRight className="w-4 h-4 text-[#F97316] flex-shrink-0 mt-0.5" />
              <span>Sacado {sacadoPrincipal} representa {formatarValor(valorSacadoPrincipal)} do volume</span>
            </li>
          )}
          <li className="flex items-start gap-2">
            <ChevronRight className="w-4 h-4 text-[#F97316] flex-shrink-0 mt-0.5" />
            <span>{oportunidadesProximas?.length || 0} janelas identificadas nos próximos 90 dias</span>
          </li>
        </ul>
      );
    }

    // Calcular dias até o vencimento (para títulos futuros)
    const dataVencimento = oportunidade.mes_inicio ? new Date(oportunidade.mes_inicio + 'T00:00:00') : null;
    const diasAteVencimento = dataVencimento ? Math.ceil((dataVencimento - hoje) / (1000 * 60 * 60 * 24)) : 0;
    
    // Calcular meses até o vencimento
    const mesesAteVencimento = Math.ceil(diasAteVencimento / 30);
    
    // Calcular % do limite utilizado
    const percentualUtilizado = cedente?.limite_credito > 0 
      ? ((cedente?.valor_em_aberto || 0) / cedente.limite_credito * 100).toFixed(0)
      : 0;
    
    // Montar justificativa contextualizada
    const pontos = [];
    
    // Ponto 1: Volume e período específico
    if (oportunidade.valor_potencial && oportunidade.periodo_relevante) {
      pontos.push(
        `O cedente ${cedente?.nome || oportunidade.cedente_nome} possui ${formatarValor(oportunidade.valor_potencial)} em títulos com vencimento previsto para ${oportunidade.periodo_relevante}.`
      );
    }
    
    // Ponto 2: Timing da abordagem
    if (diasAteVencimento > 0) {
      const urgencia = diasAteVencimento <= 30 ? 'urgente' : diasAteVencimento <= 60 ? 'oportuno' : 'planejado';
      pontos.push(
        `Faltam aproximadamente ${mesesAteVencimento} ${mesesAteVencimento === 1 ? 'mês' : 'meses'} (${diasAteVencimento} dias) até o vencimento – momento ${urgencia} para abordagem proativa.`
      );
    }
    
    // Ponto 3: Sacado específico se houver
    if (oportunidade.sacado_nome) {
      pontos.push(
        `O sacado em foco é ${oportunidade.sacado_nome}, concentrando este volume de operação.`
      );
    }
    
    // Ponto 4: Situação do limite
    if (cedente?.limite_credito > 0) {
      if (percentualUtilizado > 80) {
        pontos.push(
          `⚠️ O cedente está com ${percentualUtilizado}% do limite utilizado (${formatarValor(cedente?.valor_em_aberto || 0)} de ${formatarValor(cedente.limite_credito)}). Avaliar aumento de limite antes da nova operação.`
        );
      } else if (percentualUtilizado > 50) {
        pontos.push(
          `Limite de crédito com ${percentualUtilizado}% utilizado – margem disponível para a operação.`
        );
      }
    }
    
    // Ponto 5: Recomendação final
    pontos.push(
      `Uma abordagem antecipada permite negociar melhores condições e evitar inadimplência.`
    );

    return (
      <div className="text-sm text-slate-300 leading-relaxed space-y-3">
        {pontos.map((ponto, idx) => (
          <p key={idx} className="flex items-start gap-2">
            <ChevronRight className="w-4 h-4 text-[#F97316] flex-shrink-0 mt-0.5" />
            <span>{ponto}</span>
          </p>
        ))}
      </div>
    );
  };

  return gerarJustificativa();
}

export default function OportunidadesOP() {
  const queryClient = useQueryClient();
  const [selectedCedente, setSelectedCedente] = useState(null);
  const [selectedOportunidade, setSelectedOportunidade] = useState(null);
  const [showAirviewDialog, setShowAirviewDialog] = useState(true);

  const gerarOportunidadesMutation = useMutation({
    mutationFn: async () => {
      // Primeiro limpar oportunidades obsoletas
      const todasOportunidades = await base44.entities.Oportunidade.list();
      const todosCedentes = await base44.entities.Cedente.list();
      const cedenteIdsValidos = new Set(todosCedentes.map(c => c.id));
      
      const oportunidadesInvalidas = todasOportunidades.filter(op => !cedenteIdsValidos.has(op.cedente_id));
      
      if (oportunidadesInvalidas.length > 0) {
        await Promise.all(oportunidadesInvalidas.map(op => base44.entities.Oportunidade.delete(op.id)));
      }
      
      // Depois gerar novas
      return base44.functions.invoke('gerarOportunidadesComerciais', {});
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['oportunidades'] });
      toast.success(response.data.mensagem || 'Oportunidades atualizadas!');
    },
    onError: () => {
      toast.error('Erro ao gerar oportunidades');
    },
  });

  const { data: oportunidades = [], isLoading } = useQuery({
    queryKey: ['oportunidades'],
    queryFn: () => base44.entities.Oportunidade.list('-data_geracao'),
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  // Calcular dados para os chips da Command Bar
  const commandBarData = useMemo(() => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const data60Dias = new Date();
    data60Dias.setDate(hoje.getDate() + 60);
    data60Dias.setHours(23, 59, 59, 999);

    const cedentesComJanela = new Set();
    let volumePotencial60Dias = 0;
    let acoesHoje = 0;

    oportunidades.forEach(op => {
      if (op.mes_inicio) {
        const dataInicio = new Date(op.mes_inicio + 'T00:00:00');
        // Só contar oportunidades futuras (>= hoje) e dentro dos 60 dias
        if (dataInicio >= hoje && dataInicio <= data60Dias) {
          cedentesComJanela.add(op.cedente_id);
          volumePotencial60Dias += op.valor_potencial || 0;
        }
      }
      
      // Contar ações para hoje (oportunidades com status Nova ou Em análise)
      if (op.status === 'Nova' || op.status === 'Em análise') {
        acoesHoje++;
      }
    });

    return {
      cedentesComJanela: cedentesComJanela.size,
      volumePotencial60Dias,
      acoesHoje
    };
  }, [oportunidades]);

  // Preparar dados do heatmap (Mapa temporal)
  const heatmapData = useMemo(() => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const proximos6Meses = Array.from({ length: 6 }, (_, i) => {
      const mes = new Date(hoje.getFullYear(), hoje.getMonth() + i, 1);
      return {
        mesLabel: mes.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
        mesNumero: mes.getMonth(),
        ano: mes.getFullYear()
      };
    });

    // Agregar oportunidades por cedente (excluir oportunidades vencidas)
    const cedentesMap = {};
    oportunidades.forEach(op => {
      // Verificar se a oportunidade não está vencida
      if (op.mes_inicio) {
        const mesInicio = new Date(op.mes_inicio + 'T00:00:00');
        if (mesInicio < hoje) {
          return; // Pular oportunidades vencidas no heatmap
        }
      }
      
      if (!cedentesMap[op.cedente_id]) {
        cedentesMap[op.cedente_id] = {
          cedente_id: op.cedente_id,
          cedente_nome: op.cedente_nome,
          valorTotal: 0,
          meses: {}
        };
      }
      
      if (op.mes_inicio) {
        const mesInicio = new Date(op.mes_inicio + 'T00:00:00');
        const mesKey = `${mesInicio.getFullYear()}-${mesInicio.getMonth()}`;
        
        if (!cedentesMap[op.cedente_id].meses[mesKey]) {
          cedentesMap[op.cedente_id].meses[mesKey] = 0;
        }
        cedentesMap[op.cedente_id].meses[mesKey] += op.valor_potencial || 0;
        cedentesMap[op.cedente_id].valorTotal += op.valor_potencial || 0;
      }
    });

    // Top 5 cedentes por valor total
    const topCedentes = Object.values(cedentesMap)
      .sort((a, b) => b.valorTotal - a.valorTotal)
      .slice(0, 5);

    return { proximos6Meses, topCedentes };
  }, [oportunidades]);

  // Dados do painel tático
  const painelTaticoData = useMemo(() => {
    if (!selectedCedente) return null;

    const cedente = cedentes.find(c => c.id === selectedCedente);
    const oportunidadesCedente = oportunidades.filter(op => op.cedente_id === selectedCedente);
    
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    // Filtrar apenas oportunidades futuras (não vencidas)
    const oportunidadesFuturas = oportunidadesCedente.filter(op => {
      if (!op.mes_inicio) return false;
      const mesInicio = new Date(op.mes_inicio + 'T00:00:00');
      return mesInicio >= hoje;
    });
    
    // Se há uma oportunidade selecionada, verificar se é futura; senão usar a mais próxima futura
    let oportunidadeFoco = null;
    if (selectedOportunidade) {
      const opSelecionada = oportunidades.find(op => op.id === selectedOportunidade);
      if (opSelecionada && opSelecionada.mes_inicio) {
        const mesInicio = new Date(opSelecionada.mes_inicio + 'T00:00:00');
        if (mesInicio >= hoje) {
          oportunidadeFoco = opSelecionada;
        }
      }
    }
    
    // Se não há oportunidade selecionada ou a selecionada está vencida, pegar a próxima futura
    if (!oportunidadeFoco) {
      oportunidadeFoco = oportunidadesFuturas
        .filter(op => new Date(op.mes_inicio + 'T00:00:00') <= new Date(hoje.getTime() + 90 * 24 * 60 * 60 * 1000))
        .sort((a, b) => new Date(a.mes_inicio + 'T00:00:00') - new Date(b.mes_inicio + 'T00:00:00'))[0];
    }
    
    // Janela de oportunidade (próximos vencimentos futuros)
    const oportunidadesProximas = oportunidadesFuturas
      .filter(op => new Date(op.mes_inicio + 'T00:00:00') <= new Date(hoje.getTime() + 90 * 24 * 60 * 60 * 1000))
      .sort((a, b) => new Date(a.mes_inicio + 'T00:00:00') - new Date(b.mes_inicio + 'T00:00:00'));

    const valorTotal = oportunidadesCedente.reduce((sum, op) => sum + (op.valor_potencial || 0), 0);

    // Sacados principais
    const sacadosCount = {};
    oportunidadesCedente.forEach(op => {
      if (op.sacado_nome) {
        sacadosCount[op.sacado_nome] = (sacadosCount[op.sacado_nome] || 0) + (op.valor_potencial || 0);
      }
    });
    const sacadoPrincipal = Object.entries(sacadosCount).sort((a, b) => b[1] - a[1])[0];

    return {
      cedente,
      oportunidadeFoco,
      oportunidadesProximas,
      valorTotal,
      sacadoPrincipal: sacadoPrincipal ? sacadoPrincipal[0] : null,
      valorSacadoPrincipal: sacadoPrincipal ? sacadoPrincipal[1] : 0
    };
  }, [selectedCedente, selectedOportunidade, cedentes, oportunidades]);

  const getHeatmapIntensity = (cedenteId, mesNumero, ano) => {
    const mesKey = `${ano}-${mesNumero}`;
    const cedente = heatmapData.topCedentes.find(c => c.cedente_id === cedenteId);
    if (!cedente || !cedente.meses[mesKey]) return 0;
    
    const valor = cedente.meses[mesKey];
    const maxValor = Math.max(...Object.values(cedente.meses));
    
    return (valor / maxValor) * 100;
  };

  const getHeatmapColor = (intensity) => {
    if (intensity === 0) return 'bg-slate-900';
    if (intensity < 25) return 'bg-orange-900/30';
    if (intensity < 50) return 'bg-orange-800/50';
    if (intensity < 75) return 'bg-orange-700/70';
    return 'bg-orange-600/90';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#05070B] flex items-center justify-center">
        <p className="text-slate-400">Carregando inteligência comercial...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#05070B]">
      {/* Airview Dialog */}
      <Dialog open={showAirviewDialog} onOpenChange={setShowAirviewDialog}>
        <DialogContent className="bg-black border-2 border-orange-500 max-w-md">
          <DialogHeader>
            <div className="flex flex-col items-center justify-center gap-4 py-6">
              <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-2xl">
                <Brain className="w-10 h-10 text-white" />
              </div>
              <DialogTitle className="text-2xl font-bold text-white text-center">
                Ativar Airview da carteira?
              </DialogTitle>
            </div>
          </DialogHeader>
          <div className="flex justify-center gap-3 pb-4">
            <Button
              onClick={() => setShowAirviewDialog(false)}
              className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-black font-bold px-8"
            >
              Ativar
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowAirviewDialog(false)}
              className="border-slate-600 text-slate-300 hover:bg-slate-800"
            >
              Cancelar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Command Bar */}
      <div className="bg-[#0B0F16] border-b border-slate-800 px-6 py-5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
          <div className="flex-shrink-0 flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-lg flex-shrink-0">
              <Crosshair className="w-7 h-7 text-white" />
            </div>
            <div className="flex flex-col justify-center">
              <h1 className="text-3xl font-bold text-slate-100 uppercase tracking-tight leading-none">WAR ROOM</h1>
              <p className="text-sm text-slate-400 mt-1.5 tracking-wide">Inteligência comercial por Cedente – visão futura da carteira</p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Chips */}
            <div className="bg-slate-800 rounded-lg border border-slate-700 px-4 py-3 shadow-md min-w-[140px]">
              <p className="text-xs text-slate-400 mb-1">Cedentes com janela</p>
              <p className="text-2xl font-bold text-[#F97316] leading-none">{commandBarData.cedentesComJanela}</p>
            </div>
            <div className="bg-slate-800 rounded-lg border border-slate-700 px-4 py-3 shadow-md min-w-[180px]">
              <p className="text-xs text-slate-400 mb-1">Volume próximos 60 dias</p>
              <p className="text-xl font-bold text-[#F97316] leading-none">{formatarValor(commandBarData.volumePotencial60Dias)}</p>
            </div>
            <div className="bg-slate-800 rounded-lg border border-slate-700 px-4 py-3 shadow-md min-w-[140px]">
              <p className="text-xs text-slate-400 mb-1">Ações sugeridas hoje</p>
              <p className="text-2xl font-bold text-[#F97316] leading-none">{commandBarData.acoesHoje}</p>
            </div>
            <Button
              onClick={() => gerarOportunidadesMutation.mutate()}
              disabled={gerarOportunidadesMutation.isPending}
              className="bg-[#F97316] hover:bg-[#F97316]/90 text-white px-5 h-[60px]"
            >
              {gerarOportunidadesMutation.isPending ? (
                <>
                  <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                  Analisando
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Atualizar
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Mapa de Guerra + Painel Tático */}
          <div className="space-y-4">
            {/* Bloco A - Mapa temporal */}
            <Card className="bg-[#0B0F16] border-slate-800 animate-in fade-in duration-500">
              <CardHeader>
                <CardTitle className="text-slate-200 uppercase tracking-wide text-sm">Mapa de Oportunidades por Mês</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <div className="min-w-[800px]">
                    {/* Header dos meses */}
                    <div className="grid grid-cols-7 gap-2 mb-2">
                      <div className="text-xs text-slate-500 uppercase tracking-wider">Cedente</div>
                      {heatmapData.proximos6Meses.map((mes, idx) => (
                        <div key={idx} className="text-xs text-slate-400 uppercase tracking-wider text-center">
                          {mes.mesLabel}
                        </div>
                      ))}
                    </div>
                    {/* Linhas dos cedentes */}
                    {heatmapData.topCedentes.map((cedenteData) => (
                      <div key={cedenteData.cedente_id} className="grid grid-cols-7 gap-2 mb-2">
                        <div className="text-sm text-slate-300 truncate pr-2 flex items-center">
                          {cedenteData.cedente_nome}
                        </div>
                        {heatmapData.proximos6Meses.map((mes, idx) => {
                          const intensity = getHeatmapIntensity(cedenteData.cedente_id, mes.mesNumero, mes.ano);
                          const color = getHeatmapColor(intensity);
                          const mesKey = `${mes.ano}-${mes.mesNumero}`;
                          const valor = cedenteData.meses[mesKey] || 0;
                          
                          return (
                            <button
                              key={idx}
                              onClick={() => setSelectedCedente(cedenteData.cedente_id)}
                              className={`h-12 rounded ${color} border border-slate-700 hover:border-[#F97316] transition-all cursor-pointer relative group`}
                              title={valor > 0 ? `${formatarValor(valor)}` : 'Sem oportunidades'}
                            >
                              {valor > 0 && (
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/90 rounded text-xs text-slate-200">
                                  {formatarValor(valor)}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Bloco B - Painel tático */}
            {painelTaticoData && (
              <Card className="bg-[#0B0F16] border-slate-800">
                <CardHeader className="border-b border-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-slate-100 uppercase tracking-tight">
                        {painelTaticoData.cedente?.nome || 'Cedente'}
                      </h3>
                      <p className="text-sm text-slate-400 mt-1">
                        Perfil: {painelTaticoData.cedente?.arquetipo_sugerido || 'N/A'} · 
                        Limite: {formatarValor(painelTaticoData.cedente?.limite_credito || 0)} · 
                        % Utilizado: {(painelTaticoData.cedente?.percentual_limite_utilizado || 0).toFixed(0)}%
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="grid md:grid-cols-3 gap-6">
                    {/* Janela de Oportunidade / Situação de Cobrança */}
                    <JanelaOportunidadeOuCobranca 
                      cedente={painelTaticoData.cedente}
                      titulos={titulos}
                      oportunidadesProximas={painelTaticoData.oportunidadesProximas}
                      oportunidadeFoco={painelTaticoData.oportunidadeFoco}
                    />

                    {/* Ação Recomendada */}
                    <div className="space-y-3">
                      <h4 className="text-slate-300 uppercase tracking-wide text-xs font-semibold">Ação Sugerida</h4>
                      <p className="text-slate-100 font-semibold leading-relaxed text-sm">
                        {painelTaticoData.oportunidadeFoco?.timing_abordagem || 
                         'Agendar contato com o cedente para discutir próximas operações.'}
                      </p>
                    </div>

                    {/* Base de Dados */}
                    <div className="space-y-3">
                      <h4 className="text-slate-300 uppercase tracking-wide text-xs font-semibold">Por que esta ação</h4>
                      <JustificativaDinamica 
                        oportunidade={painelTaticoData.oportunidadeFoco}
                        cedente={painelTaticoData.cedente}
                        titulos={titulos}
                        valorTotal={painelTaticoData.valorTotal}
                        sacadoPrincipal={painelTaticoData.sacadoPrincipal}
                        valorSacadoPrincipal={painelTaticoData.valorSacadoPrincipal}
                        oportunidadesProximas={painelTaticoData.oportunidadesProximas}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Quadro de Oportunidades */}
          <Card className="bg-[#0B0F16] border-slate-800">
            <div className="h-1 bg-[#F97316]"></div>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 hover:bg-transparent">
                    <TableHead className="text-slate-400 uppercase text-xs tracking-wider">Cedente</TableHead>
                    <TableHead className="text-slate-400 uppercase text-xs tracking-wider">Sacado Foco</TableHead>
                    <TableHead className="text-slate-400 uppercase text-xs tracking-wider">Período</TableHead>
                    <TableHead className="text-slate-400 uppercase text-xs tracking-wider">Valor Potencial</TableHead>
                    <TableHead className="text-slate-400 uppercase text-xs tracking-wider">Tipo</TableHead>
                    <TableHead className="text-slate-400 uppercase text-xs tracking-wider">Ação</TableHead>
                    <TableHead className="text-slate-400 uppercase text-xs tracking-wider">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {oportunidades.map((op) => (
                    <TableRow
                      key={op.id}
                      onClick={() => {
                        setSelectedOportunidade(op.id);
                        setSelectedCedente(op.cedente_id);
                      }}
                      className={`border-slate-800 cursor-pointer transition-colors ${
                        selectedOportunidade === op.id 
                          ? 'bg-slate-800/50 border-l-4 border-l-[#F97316]' 
                          : 'hover:bg-slate-900/30'
                      }`}
                    >
                      <TableCell className="text-slate-200 font-medium">{op.cedente_nome}</TableCell>
                      <TableCell className="text-slate-300">{op.sacado_nome || '-'}</TableCell>
                      <TableCell className="text-slate-300">{op.periodo_relevante}</TableCell>
                      <TableCell className="text-slate-200 font-semibold">{formatarValor(op.valor_potencial)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="border-slate-600 text-slate-300 text-xs">
                          {op.tipo_operacao}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-300 text-sm">
                        {op.status === 'Nova' ? 'Contatar' : op.status === 'Em análise' ? 'Acompanhar' : 'Finalizar'}
                      </TableCell>
                      <TableCell>
                        <Badge className={`${statusColors[op.status]} text-xs px-2 py-1`}>
                          {op.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}