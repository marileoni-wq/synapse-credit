import React, { useState, useMemo, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Users,
  Building2,
  TrendingDown,
  AlertTriangle,
  FileText,
  Calendar,
  MessageSquare,
  TrendingUp,
  CheckCircle,
  Edit,
  Trash2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import PageHeader from "../components/navigation/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { recalcularValoresAberto } from "@/components/utils/recalcularValorAberto";
import { calcularHealthSacado } from "@/components/utils/healthCalculator";
import { formatarValor } from "@/components/utils/formatters";
import CardDadosSerasa from "../components/serasa/CardDadosSerasa";
import GerenciadorArquivos from "../components/arquivos/GerenciadorArquivos";
import TarefasCard from "../components/comunicacao/TarefasCard";
import NotasTimeline from "../components/comunicacao/NotasTimeline";
import EditarSacadoModal from "../components/sacados/EditarSacadoModal";
import ValorComTooltip from "../components/detalhes/ValorComTooltip";
import IndicadorCompletude from "../components/detalhes/IndicadorCompletude";
import BotoesAcaoContextuais from "../components/detalhes/BotoesAcaoContextuais";
import FeedAtividadesFiltrado from "../components/detalhes/FeedAtividadesFiltrado";
import ListaParcelasEntidade from "../components/parcelas/ListaParcelasEntidade";
import { excluirSacadoComConsistencia, recalcularMetricasSacado, recalcularMetricasCedente } from "@/components/utils/consistenciaDados";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const healthColors = {
  Saudável: "bg-emerald-500 text-white shadow-emerald-500/30",
  Atenção: "bg-amber-500 text-white shadow-amber-500/30",
  Crítico: "bg-rose-500 text-white shadow-rose-500/30",
};

const statusColors = {
  Pago: "bg-green-100 text-green-800 border-green-200",
  Aberto: "bg-blue-100 text-blue-800 border-blue-200",
  "Em Atraso": "bg-red-100 text-red-800 border-red-200",
};

export default function DetalhesSacado() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const sacadoId = urlParams.get("id");
  const origem = urlParams.get('origem');
  const cedenteOrigemId = urlParams.get('cedenteId');
  const [health, setHealth] = useState("Atenção");
  const [editandoSacado, setEditandoSacado] = useState(false);
  const [mostrarConfirmacaoExcluir, setMostrarConfirmacaoExcluir] = useState(false);
  const [dadosBasicosAberto, setDadosBasicosAberto] = useState(true);
  const [abaParcelasAtiva, setAbaParcelasAtiva] = useState("abertas");

  const { data: sacadoRaw, isLoading } = useQuery({
    queryKey: ["sacado", sacadoId],
    queryFn: async () => {
      const sacados = await base44.entities.Sacado.list();
      return sacados.find((s) => s.id === sacadoId);
    },
    enabled: !!sacadoId,
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ["titulos", sacadoId],
    queryFn: () => base44.entities.Titulo.filter({ sacado_id: sacadoId }),
    enabled: !!sacadoId,
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ["interacoes", sacadoId],
    queryFn: () =>
      base44.entities.Interacao.filter(
        { sacado_id: sacadoId },
        "-created_date"
      ),
    enabled: !!sacadoId,
  });

  const { data: todasParcelas = [] } = useQuery({
    queryKey: ['parcelas'],
    queryFn: () => base44.entities.Parcela.list(),
  });

  const excluirSacadoMutation = useMutation({
    mutationFn: () => excluirSacadoComConsistencia(sacado),
    onSuccess: () => {
      toast.success('Sacado e todos os dados relacionados foram excluídos!');
      navigate(createPageUrl('Sacados'));
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao excluir sacado');
    },
  });

  const marcarParcelaComoPagaMutation = useMutation({
    mutationFn: async (parcela) => {
      const hoje = new Date();
      const ano = hoje.getFullYear();
      const mes = String(hoje.getMonth() + 1).padStart(2, '0');
      const dia = String(hoje.getDate()).padStart(2, '0');
      const dataHoje = `${ano}-${mes}-${dia}`;
      
      await base44.entities.Parcela.update(parcela.id, { 
        status: 'Paga',
        data_pagamento: dataHoje
      });
      
      // Recalcular health do sacado
      await recalcularMetricasSacado(sacadoId);
      
      // Recalcular health do cedente
      if (sacado.cedente_id) {
        await recalcularMetricasCedente(sacado.cedente_id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      queryClient.invalidateQueries({ queryKey: ['sacado', sacadoId] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      toast.success('Parcela paga! Health recalculado.');
      setTimeout(() => window.location.reload(), 1000);
    },
    onError: (error) => {
      toast.error('Erro ao marcar parcela: ' + error.message);
    }
  });

  const handleSincronizarHealth = async () => {
    try {
      await recalcularMetricasSacado(sacadoId);
      toast.success('Health sincronizado! Recarregando...');
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      toast.error('Erro ao sincronizar: ' + error.message);
    }
  };

  const sacado = useMemo(() => {
    if (!sacadoRaw) return null;
    const recalculado = recalcularValoresAberto([sacadoRaw], titulos, "sacado");
    return recalculado[0];
  }, [sacadoRaw, titulos]);

  const interacoesSacado = useMemo(
    () => interacoes.filter((i) => i.sacado_id === sacadoId),
    [interacoes, sacadoId]
  );

  const interacoesRecentes = useMemo(
    () =>
      interacoesSacado.filter((i) => {
        const dias =
          (new Date().getTime() - new Date(i.created_date).getTime()) /
          (1000 * 60 * 60 * 24);
        return dias <= 30;
      }),
    [interacoesSacado]
  );

  const metricasInteracoes = useMemo(() => {
    const total = interacoesSacado.length;
    const recentes = interacoesRecentes.length;

    const criticas = interacoesRecentes.filter((i) => i.e_critica).length;
    const positivas = interacoesRecentes.filter((i) => i.e_positiva).length;

    const percCriticas =
      recentes > 0 ? Math.round((criticas / recentes) * 100) : 0;
    const percPositivas =
      recentes > 0 ? Math.round((positivas / recentes) * 100) : 0;

    return {
      total,
      recentes,
      criticas,
      positivas,
      percCriticas,
      percPositivas,
    };
  }, [interacoesRecentes, interacoesSacado]);

  useEffect(() => {
    if (!sacado) return;
    
    const resultado = calcularHealthSacado(sacado, interacoesSacado, titulos, todasParcelas);
    setHealth(resultado);
  }, [sacado, interacoesSacado, titulos, todasParcelas]);

  if (isLoading) {
    return (
      <div className="p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Carregando dados do sacado...</p>
      </div>
    );
  }

  if (!sacado) {
    return (
      <div className="p-8 bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-50 min-h-screen">
        <p className="text-slate-400">Sacado não encontrado</p>
      </div>
    );
  }

  const titulosEmAberto = titulos.filter((t) =>
    ["Aberto", "Em Atraso"].includes(t.status)
  );

  const cedente = cedentes.find(c => c.id === sacado.cedente_id);
  
  const breadcrumbs = origem === 'cedente' && cedenteOrigemId
    ? [
        { label: "Cedentes", url: createPageUrl("Cedentes") },
        { label: cedente?.nome || "Cedente", url: `${createPageUrl("DetalhesCedente")}?id=${cedenteOrigemId}` },
        { label: sacado.nome }
      ]
    : [
        { label: "Sacados", url: createPageUrl("Sacados") },
        { label: sacado.nome }
      ];

  const voltarPara = origem === 'cedente' && cedenteOrigemId
    ? `${createPageUrl("DetalhesCedente")}?id=${cedenteOrigemId}`
    : createPageUrl("Sacados");

  const voltarLabel = origem === 'cedente' && cedenteOrigemId
    ? `Voltar para ${cedente?.nome || 'Cedente'}`
    : "Voltar para Sacados";

  // Calcular completude do cadastro
  const camposCompletude = [
    sacado.documento,
    sacado.razao_social,
    sacado.email_contato,
    sacado.telefone_contato,
    sacado.endereco_logradouro,
    sacado.endereco_cidade,
    sacado.endereco_uf
  ];
  const camposPreenchidos = camposCompletude.filter(c => c && c.toString().trim() !== '').length;
  const percentualCompletude = Math.round((camposPreenchidos / camposCompletude.length) * 100);

  // Filtrar parcelas
  const tituloIds = titulos.map(t => t.id);
  const parcelasSacado = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  
  const parcelasAbertas = parcelasSacado.filter(p => 
    p.status !== 'Paga' && p.status !== 'Cancelada'
  );
  const parcelasPagas = parcelasSacado.filter(p => p.status === 'Paga');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/30 to-slate-100">
      <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        
        {/* HEADER FORTE DO SACADO */}
        <Card className="bg-white border-0 shadow-2xl overflow-hidden">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
              
              {/* Lado Esquerdo: Informações Principais */}
              <div className="flex-1 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-purple-700 rounded-2xl flex items-center justify-center shadow-xl">
                    <Users className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">{sacado.nome}</h1>
                    <p className="text-lg text-slate-600 mb-3">{sacado.documento || 'CNPJ/CPF não informado'}</p>

                    {/* Aviso de bloqueio por parcela em atraso */}
                    {sacado.bloqueado && (
                      <div className="bg-red-100 border-2 border-red-300 rounded-xl p-4 mb-4">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <h3 className="font-bold text-red-900 mb-1">Sacado Bloqueado para Novas Operações</h3>
                            <p className="text-sm text-red-800">
                              Este sacado possui parcelas em atraso e está temporariamente bloqueado. 
                              Não pode realizar novas operações até a regularização de todas as pendências.
                            </p>
                            {sacado.motivo_bloqueio && (
                              <p className="text-sm text-red-700 mt-2 font-medium">
                                Motivo: {sacado.motivo_bloqueio}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge className={`${healthColors[health]} border-0 text-base px-4 py-2 shadow-lg`}>
                        {health}
                      </Badge>
                      {sacado.bloqueado && (
                        <Badge className="bg-red-600 text-white border-0 shadow-lg px-4 py-2">
                          🔒 Bloqueado
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Barra de Completude */}
                <div className="bg-slate-50 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-slate-700">Completude do Cadastro</span>
                    <span className="text-sm font-bold text-slate-900">{percentualCompletude}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-purple-600 to-blue-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${percentualCompletude}%` }}
                    />
                  </div>
                </div>

                {/* Chips de Resumo Rápido */}
                <div className="flex flex-wrap gap-3">
                  <div className="bg-blue-50 rounded-lg px-4 py-2 border border-blue-200">
                    <p className="text-xs text-blue-600 mb-1">Valor em Aberto</p>
                    <p className="text-lg font-bold text-blue-900">{formatarValor(sacado.valor_em_aberto || 0)}</p>
                  </div>
                  <div className="bg-slate-50 rounded-lg px-4 py-2 border border-slate-200">
                    <p className="text-xs text-slate-600 mb-1">Títulos</p>
                    <p className="text-lg font-bold text-slate-900">{titulos.length}</p>
                  </div>
                  <div className="bg-rose-50 rounded-lg px-4 py-2 border border-rose-200">
                    <p className="text-xs text-rose-600 mb-1">% Problemáticos</p>
                    <p className="text-lg font-bold text-rose-900">{(sacado.percentual_problematicos || 0).toFixed(0)}%</p>
                  </div>
                </div>
              </div>

              {/* Lado Direito: Ações Rápidas */}
              <div className="flex flex-col gap-3 lg:min-w-[240px]">
                <Button 
                  className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white shadow-lg w-full justify-start"
                  onClick={() => navigate(`${createPageUrl('NovaInteracao')}?sacado_id=${sacadoId}&sacado_nome=${encodeURIComponent(sacado.nome)}`)}
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Registrar Cobrança
                </Button>
                <Button 
                  variant="outline"
                  className="border-blue-300 hover:bg-blue-50 w-full justify-start"
                  onClick={() => navigate(`${createPageUrl('Titulos')}?sacado_id=${sacadoId}`)}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Ver Títulos do Sacado
                </Button>
                <Button 
                  variant="outline"
                  className="border-slate-300 hover:bg-slate-50 w-full justify-start"
                  onClick={() => document.getElementById('notas-section')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Nova Nota/Comentário
                </Button>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={handleSincronizarHealth}
                  className="border-blue-300 hover:bg-blue-50 w-full justify-start"
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Sincronizar Health
                </Button>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setMostrarConfirmacaoExcluir(true)}
                  className="border-red-300 text-red-700 hover:bg-red-50 w-full justify-start mt-4"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir Sacado
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* DADOS BÁSICOS (COLAPSÁVEL) */}
        <Card className="bg-white border-0 shadow-xl">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent cursor-pointer hover:bg-slate-50/50 transition-colors"
            onClick={() => setDadosBasicosAberto(!dadosBasicosAberto)}
          >
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-3">
                <Users className="w-5 h-5 text-slate-600" />
                Dados Básicos do Sacado
              </CardTitle>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditandoSacado(true);
                  }}
                  className="hover:bg-slate-50 border-slate-300"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDadosBasicosAberto(!dadosBasicosAberto);
                  }}
                  className="text-slate-600 hover:text-slate-900"
                >
                  {dadosBasicosAberto ? 'Esconder dados básicos' : 'Mostrar dados básicos'}
                </Button>
              </div>
            </div>
          </CardHeader>
          
          {dadosBasicosAberto && (
            <CardContent className="pt-6">
              <div className="grid md:grid-cols-2 gap-8">
                {/* Coluna 1 */}
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-slate-600 mb-1 font-medium">CNPJ/CPF</p>
                    <p className="text-lg font-semibold text-slate-900">{sacado.documento || '-'}</p>
                  </div>
                  {sacado.razao_social && (
                    <div>
                      <p className="text-sm text-slate-600 mb-1 font-medium">Razão Social</p>
                      <p className="text-lg font-semibold text-slate-900">{sacado.razao_social}</p>
                    </div>
                  )}
                  <Link to={`${createPageUrl("DetalhesCedente")}?id=${sacado.cedente_id}`}>
                    <div className="bg-gradient-to-r from-blue-50 to-blue-100/50 rounded-xl p-4 hover:shadow-md transition-all border border-blue-200">
                      <p className="text-sm text-blue-700 mb-2 font-semibold flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        Cedente Vinculado
                      </p>
                      <p className="text-lg font-bold text-blue-900">{sacado.cedente_nome}</p>
                    </div>
                  </Link>
                </div>

                {/* Coluna 2 */}
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-slate-600 mb-1 font-medium">E-mail</p>
                    <p className="text-lg font-semibold text-slate-900">{sacado.email_contato || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600 mb-1 font-medium">Telefone</p>
                    <p className="text-lg font-semibold text-slate-900">{sacado.telefone_contato || '-'}</p>
                  </div>
                  {sacado.endereco_cidade && (
                    <div>
                      <p className="text-sm text-slate-600 mb-1 font-medium">Cidade / UF</p>
                      <p className="text-lg font-semibold text-slate-900">
                        {sacado.endereco_cidade}/{sacado.endereco_uf}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Endereço Completo (se houver) */}
              {sacado.endereco_logradouro && (
                <div className="border-t border-slate-100 pt-6 mt-6">
                  <p className="text-sm text-slate-600 mb-4 font-semibold">Endereço Completo</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="col-span-2">
                      <p className="text-xs text-slate-500 mb-1">Logradouro</p>
                      <p className="font-medium text-slate-900">
                        {sacado.endereco_logradouro}{sacado.endereco_numero ? `, ${sacado.endereco_numero}` : ''}
                      </p>
                    </div>
                    {sacado.endereco_complemento && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Complemento</p>
                        <p className="font-medium text-slate-900">{sacado.endereco_complemento}</p>
                      </div>
                    )}
                    {sacado.endereco_bairro && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Bairro</p>
                        <p className="font-medium text-slate-900">{sacado.endereco_bairro}</p>
                      </div>
                    )}
                    {sacado.endereco_cep && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">CEP</p>
                        <p className="font-medium text-slate-900">{sacado.endereco_cep}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>

        {/* VISÃO RÁPIDA / MÉTRICAS-CHAVE */}
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-blue-600" />
            Visão Rápida do Sacado
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative hover:shadow-2xl transition-shadow">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <CardContent className="p-6 relative z-10">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-4">
                  <TrendingDown className="w-6 h-6 text-white" />
                </div>
                <p className="text-blue-100 text-sm font-medium mb-2">Valor em Aberto</p>
                <p className="text-3xl font-bold mb-1">{formatarValor(sacado.valor_em_aberto || 0)}</p>
                <p className="text-blue-100 text-xs">{titulosEmAberto.length} títulos</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative hover:shadow-2xl transition-shadow">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <CardContent className="p-6 relative z-10">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-4">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <p className="text-orange-100 text-sm font-medium mb-2">Índice de Atrito</p>
                <p className="text-3xl font-bold mb-1">{(sacado.indice_atrito || 0).toFixed(0)}</p>
                <p className="text-orange-100 text-xs">Escala 0-100</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-rose-500 to-red-600 text-white overflow-hidden relative hover:shadow-2xl transition-shadow">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <CardContent className="p-6 relative z-10">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-4">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <p className="text-red-100 text-sm font-medium mb-2">% Problemáticos</p>
                <p className="text-3xl font-bold mb-1">{(sacado.percentual_problematicos || 0).toFixed(0)}%</p>
                <p className="text-red-100 text-xs">{sacado.titulos_aberto_atrasados || 0} atrasados</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-slate-700 to-slate-800 text-white overflow-hidden relative hover:shadow-2xl transition-shadow">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <CardContent className="p-6 relative z-10">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-4">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <p className="text-slate-100 text-sm font-medium mb-2">Total de Títulos</p>
                <p className="text-3xl font-bold mb-1">{sacado.quantidade_titulos_total || 0}</p>
                <p className="text-slate-100 text-xs">{titulosEmAberto.length} em aberto</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* TÍTULOS EM ABERTO */}
        <Card className="bg-white border-0 shadow-xl">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50 to-transparent">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-3">
                <FileText className="w-6 h-6 text-blue-600" />
                Títulos em Aberto
              </CardTitle>
              <div className="flex items-center gap-3">
                <Badge className="bg-blue-100 text-blue-800 text-base px-4 py-1.5">
                  {titulosEmAberto.length} título{titulosEmAberto.length !== 1 ? "s" : ""}
                </Badge>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`${createPageUrl('Titulos')}?sacado_id=${sacadoId}`)}
                  className="border-blue-300 hover:bg-blue-50"
                >
                  Ver todos os títulos
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            {titulosEmAberto.length > 0 ? (
              <div className="space-y-3">
                {titulosEmAberto.slice(0, 5).map((titulo) => {
                  const cedenteVinculado = cedentes.find((c) => c.id === titulo.cedente_id);
                  return (
                    <Card
                      key={titulo.id}
                      className="p-4 bg-slate-50 border-slate-200 hover:bg-white hover:shadow-lg transition-all"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <p className="font-bold text-lg text-slate-900">{titulo.numero_titulo}</p>
                            <Badge className={`${statusColors[titulo.status]} border`}>
                              {titulo.status}
                            </Badge>
                          </div>
                          <div className="grid md:grid-cols-3 gap-4">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-slate-400" />
                              <div>
                                <p className="text-xs text-slate-500">Cedente</p>
                                <p className="font-semibold text-slate-900">{cedenteVinculado?.nome || "N/A"}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-slate-400" />
                              <div>
                                <p className="text-xs text-slate-500">Vencimento</p>
                                <p className="font-semibold text-slate-900">
                                  {format(new Date(titulo.data_vencimento), "dd/MM/yyyy", { locale: ptBR })}
                                </p>
                              </div>
                            </div>
                            <div>
                              <p className="text-xs text-slate-500">Valor</p>
                              <p className="font-bold text-xl text-slate-900">
                                {formatarValor(titulo.valor_nominal || 0)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16">
                <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-400 text-lg">Nenhum título em aberto para este sacado</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* PARCELAS - FOCO FORTE */}
        <Card className="bg-white border-0 shadow-xl">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-purple-50 to-transparent">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-3 mb-2">
                  <Calendar className="w-6 h-6 text-purple-600" />
                  Parcelas
                </CardTitle>
                <p className="text-sm text-slate-600">Abertas e pagas para este sacado</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={abaParcelasAtiva === "abertas" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setAbaParcelasAtiva("abertas")}
                  className={abaParcelasAtiva === "abertas" ? "bg-purple-600 hover:bg-purple-700" : ""}
                >
                  Em Aberto ({parcelasAbertas.length})
                </Button>
                <Button
                  variant={abaParcelasAtiva === "pagas" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setAbaParcelasAtiva("pagas")}
                  className={abaParcelasAtiva === "pagas" ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                >
                  Pagas ({parcelasPagas.length})
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            {abaParcelasAtiva === "abertas" ? (
              parcelasAbertas.length > 0 ? (
                <div className="space-y-3">
                  {parcelasAbertas.map((parcela) => {
                    const titulo = titulos.find(t => t.id === parcela.titulo_id);
                    const vencimento = new Date(parcela.data_vencimento);
                    const estaVencida = vencimento < hoje;
                    return (
                      <Card key={parcela.id} className={`p-4 ${estaVencida ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-200'} hover:shadow-md transition-all`}>
                        <div className="flex items-center gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <p className="font-bold text-slate-900">{titulo?.numero_titulo} - Parcela {parcela.numero_parcela}</p>
                              {estaVencida && <Badge className="bg-red-600 text-white">Vencida</Badge>}
                            </div>
                            <div className="grid md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <p className="text-xs text-slate-500">Vencimento</p>
                                <p className="font-semibold text-slate-900">{format(vencimento, "dd/MM/yyyy", { locale: ptBR })}</p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">Valor</p>
                                <p className="font-bold text-lg text-slate-900">{formatarValor(parcela.valor || 0)}</p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">Status</p>
                                <Badge className={`${statusColors[parcela.status] || 'bg-slate-100 text-slate-800'}`}>{parcela.status}</Badge>
                              </div>
                            </div>
                          </div>
                          <Button 
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() => marcarParcelaComoPagaMutation.mutate(parcela)}
                            disabled={marcarParcelaComoPagaMutation.isPending}
                          >
                            {marcarParcelaComoPagaMutation.isPending ? 'Processando...' : 'Marcar Paga'}
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-16">
                  <CheckCircle className="w-16 h-16 text-emerald-300 mx-auto mb-4" />
                  <p className="text-slate-400 text-lg">Nenhuma parcela em aberto</p>
                </div>
              )
            ) : (
              parcelasPagas.length > 0 ? (
                <div className="space-y-3">
                  {parcelasPagas.map((parcela) => {
                    const titulo = titulos.find(t => t.id === parcela.titulo_id);
                    return (
                      <Card key={parcela.id} className="p-4 bg-emerald-50 border-emerald-200">
                        <div className="flex items-center gap-4">
                          <CheckCircle className="w-5 h-5 text-emerald-600" />
                          <div className="flex-1">
                            <p className="font-bold text-slate-900 mb-2">{titulo?.numero_titulo} - Parcela {parcela.numero_parcela}</p>
                            <div className="grid md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <p className="text-xs text-slate-500">Vencimento</p>
                                <p className="font-semibold text-slate-900">{format(new Date(parcela.data_vencimento), "dd/MM/yyyy", { locale: ptBR })}</p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">Pagamento</p>
                                <p className="font-semibold text-emerald-900">
                                  {parcela.data_pagamento ? format(new Date(parcela.data_pagamento), "dd/MM/yyyy", { locale: ptBR }) : '-'}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">Valor</p>
                                <p className="font-bold text-lg text-slate-900">{formatarValor(parcela.valor || 0)}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-16">
                  <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-400 text-lg">Nenhuma parcela paga ainda</p>
                </div>
              )
            )}
          </CardContent>
        </Card>

        {/* HISTÓRICO DE ATIVIDADES */}
        <FeedAtividadesFiltrado entidadeId={sacadoId} tipoEntidade="Sacado" />

        {/* GESTÃO DO RELACIONAMENTO */}
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-purple-600" />
            Gestão do Relacionamento
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div id="tarefas-section">
              <TarefasCard 
                tipoEntidade="Sacado" 
                entidadeId={sacadoId} 
                entidadeNome={sacado.nome} 
              />
            </div>
            <div id="notas-section">
              <NotasTimeline 
                tipoEntidade="Sacado" 
                entidadeId={sacadoId} 
                entidadeNome={sacado.nome} 
              />
            </div>
          </div>
        </div>

        {/* DADOS SERASA */}
        <CardDadosSerasa tipoEntidade="Sacado" entidadeId={sacadoId} />

        {/* ARQUIVOS E DOCUMENTOS */}
        <GerenciadorArquivos 
          tipoEntidade="Sacado" 
          entidadeId={sacadoId} 
          entidadeNome={sacado.nome}
        />
      </div>

      {/* Modal de Edição */}
      {editandoSacado && (
        <EditarSacadoModal
          sacado={sacado}
          onClose={() => setEditandoSacado(false)}
          onSuccess={() => {
            setEditandoSacado(false);
            window.location.reload();
          }}
        />
      )}

      {/* Modal de Confirmação de Exclusão */}
      <AlertDialog open={mostrarConfirmacaoExcluir} onOpenChange={setMostrarConfirmacaoExcluir}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão do sacado</AlertDialogTitle>
            <AlertDialogDescription>
              Você está prestes a excluir o sacado <strong>{sacado.nome}</strong>.
              <br /><br />
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="font-semibold text-amber-900 mb-2">⚠️ Esta ação é irreversível e irá excluir:</p>
                <ul className="list-disc list-inside text-sm text-amber-800 space-y-1">
                  <li>{titulos.length} título(s)</li>
                  <li>{todasParcelas.filter(p => titulos.map(t => t.id).includes(p.titulo_id)).length} parcela(s)</li>
                  <li>Todas as interações, notas e tarefas vinculadas</li>
                </ul>
              </div>
              <br />
              O cedente terá suas métricas recalculadas automaticamente.
              <br />
              Tem certeza que deseja continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => excluirSacadoMutation.mutate()}
              className="bg-red-600 hover:bg-red-700"
              disabled={excluirSacadoMutation.isPending}
            >
              {excluirSacadoMutation.isPending ? 'Excluindo...' : 'Excluir Sacado'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}