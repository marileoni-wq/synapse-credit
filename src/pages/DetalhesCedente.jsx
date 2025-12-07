import React, { useState, useMemo, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Building2, Mail, Phone, User, Calendar, Target, Factory, Check, X, Edit2, TrendingUp, MessageSquare, FileText, Users, AlertTriangle, TrendingDown, CheckCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import InsightCedente from "../components/cedentes/InsightCedente";
import SacadosCedente from "../components/cedentes/SacadosCedente";
import SacadosCriticosCedente from "../components/cedentes/SacadosCriticosCedente";
import KPIsCedente from "../components/cedentes/KPIsCedente";
import AcoesDinamicas from "../components/alertas/AcoesDinamicas";
import NotasTimeline from "../components/comunicacao/NotasTimeline";
import TarefasCard from "../components/comunicacao/TarefasCard";
import CardDadosSerasa from "../components/serasa/CardDadosSerasa";
import GerenciadorArquivos from "../components/arquivos/GerenciadorArquivos";
import ValorComTooltip from "../components/detalhes/ValorComTooltip";
import IndicadorCompletude from "../components/detalhes/IndicadorCompletude";
import BotoesAcaoContextuais from "../components/detalhes/BotoesAcaoContextuais";
import FeedAtividadesFiltrado from "../components/detalhes/FeedAtividadesFiltrado";
import ListaParcelasEntidade from "../components/parcelas/ListaParcelasEntidade";
import EditarCedenteModal from "../components/cedentes/EditarCedenteModal";
import { formatarValor } from "@/components/utils/formatters";

import { toast } from "sonner";

const healthColors = {
  'Saudável': 'bg-emerald-500 text-white shadow-emerald-500/20',
  'Atenção': 'bg-amber-500 text-white shadow-amber-500/20',
  'Crítico': 'bg-rose-500 text-white shadow-rose-500/20',
};

export default function DetalhesCedente() {
  const navigate = useNavigate();
  const urlParams = new URLSearchParams(window.location.search);
  const cedenteId = urlParams.get('id');
  const [setorSelecionado, setSetorSelecionado] = useState('CS');
  const [mostrarAcoes, setMostrarAcoes] = useState(false);
  const [editandoSegmento, setEditandoSegmento] = useState(false);
  const [segmentoSelecionado, setSegmentoSelecionado] = useState('');
  const [editandoCedente, setEditandoCedente] = useState(false);
  const [dadosBasicosAberto, setDadosBasicosAberto] = useState(true);

  const { data: cedente, isLoading, refetch } = useQuery({
    queryKey: ['cedente', cedenteId],
    queryFn: async () => {
      const cedentes = await base44.entities.Cedente.list();
      return cedentes.find(c => c.id === cedenteId);
    },
    enabled: !!cedenteId,
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados', cedenteId],
    queryFn: () => base44.entities.Sacado.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId,
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list(),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos', cedenteId],
    queryFn: () => base44.entities.Titulo.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId,
  });

  const { data: todasParcelas = [] } = useQuery({
    queryKey: ['parcelas'],
    queryFn: () => base44.entities.Parcela.list(),
  });

  const sacadosCriticosInfo = useMemo(() => {
    const totalSacados = sacados.length;
    const sacadosCriticos = sacados.filter(sacado => {
      const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
      const interacoesCriticas = interacoesSacado.filter(i => i.e_critica).length;
      return interacoesCriticas > 2 || sacado.flag_critico || sacado.flag_sacado_critico;
    }).length;
    
    const percentual = totalSacados > 0 ? (sacadosCriticos / totalSacados) * 100 : 0;
    
    return {
      total: sacadosCriticos,
      percentual,
      totalSacados
    };
  }, [sacados, interacoes]);

  useEffect(() => {
    if (cedente?.segmento_cedente) {
      setSegmentoSelecionado(cedente.segmento_cedente);
    }
  }, [cedente]);

  const handleSalvarSegmento = async () => {
    try {
      await base44.entities.Cedente.update(cedenteId, { segmento_cedente: segmentoSelecionado });
      setEditandoSegmento(false);
      refetch();
    } catch (error) {
      alert('Erro ao atualizar segmento: ' + error.message);
    }
  };

  const handleCancelarEdicao = () => {
    setSegmentoSelecionado(cedente?.segmento_cedente || '');
    setEditandoSegmento(false);
  };

  const handleSincronizarHealth = async () => {
    try {
      await base44.functions.invoke('metricsEngine', {
        evento: 'recalcular_manual',
        entidade_tipo: 'cedente',
        entidade_id: cedenteId
      });
      await base44.functions.invoke('healthEngine', {
        tipo: 'cedente',
        entidade_id: cedenteId
      });
      toast.success('Health sincronizado! Recarregando...');
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      toast.error('Erro ao sincronizar: ' + error.message);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 bg-slate-50 min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Carregando dados do cedente...</p>
      </div>
    );
  }

  if (!cedente) {
    return (
      <div className="p-8 bg-slate-50 min-h-screen">
        <p className="text-slate-400">Cedente não encontrado</p>
      </div>
    );
  }

  // Calcular completude do cadastro
  const camposCompletude = [
    cedente.documento,
    cedente.razao_social,
    cedente.email_contato,
    cedente.telefone_contato,
    cedente.endereco_logradouro,
    cedente.endereco_cidade,
    cedente.endereco_uf,
    cedente.limite_credito,
    cedente.faturamento_mensal
  ];
  const camposPreenchidos = camposCompletude.filter(c => c && c.toString().trim() !== '').length;
  const percentualCompletude = Math.round((camposPreenchidos / camposCompletude.length) * 100);

  const titulosEmAberto = titulos.filter(t => ['Aberto', 'Em Atraso'].includes(t.status));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/30 to-slate-100">
      <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        
        {/* HEADER FORTE DO CEDENTE */}
        <Card className="bg-white border-0 shadow-2xl overflow-hidden">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
              
              {/* Lado Esquerdo: Informações Principais */}
              <div className="flex-1 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl flex items-center justify-center shadow-xl">
                    <Building2 className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">{cedente.nome}</h1>
                    <p className="text-lg text-slate-600 mb-3">{cedente.documento || 'CNPJ/CPF não informado'}</p>
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge className={`${healthColors[cedente.health_cedente]} border-0 text-base px-4 py-2 shadow-lg`}>
                        {cedente.health_cedente}
                      </Badge>
                      {cedente.limite_bloqueado && (
                        <Badge className="bg-red-600 text-white border-0 shadow-lg px-4 py-2">
                          🔒 Limite Bloqueado
                        </Badge>
                      )}
                      <Badge variant="outline" className="border-2 border-slate-300 text-slate-700 px-4 py-2">
                        {cedente.arquetipo_sugerido}
                      </Badge>
                    </div>

                    {/* Mensagem contextual do health */}
                    {cedente.health_cedente === 'Atenção' && cedente.sacados_criticos === 1 && (
                      <p className="text-sm text-amber-700 bg-amber-50 px-3 py-2 rounded-lg mt-3 border border-amber-200">
                        ⚠️ Cedente em Atenção por conta de 1 Sacado em situação crítica
                      </p>
                    )}
                    {cedente.health_cedente === 'Crítico' && cedente.sacados_criticos > 1 && (
                      <p className="text-sm text-red-700 bg-red-50 px-3 py-2 rounded-lg mt-3 border border-red-200">
                        🚨 Cedente Crítico por concentração de atrasos em {cedente.sacados_criticos} Sacados
                      </p>
                    )}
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
                      className="bg-gradient-to-r from-blue-600 to-purple-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${percentualCompletude}%` }}
                    />
                  </div>
                </div>

                {/* Chips de Resumo Rápido */}
                <div className="flex flex-wrap gap-3">
                  <div className="bg-blue-50 rounded-lg px-4 py-2 border border-blue-200">
                    <p className="text-xs text-blue-600 mb-1">Limite de Crédito</p>
                    <p className="text-lg font-bold text-blue-900">{formatarValor(cedente.limite_credito || 0)}</p>
                  </div>
                  <div className="bg-amber-50 rounded-lg px-4 py-2 border border-amber-200">
                    <p className="text-xs text-amber-600 mb-1">Valor em Aberto</p>
                    <p className="text-lg font-bold text-amber-900">{formatarValor(cedente.valor_em_aberto || 0)}</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg px-4 py-2 border border-purple-200">
                    <p className="text-xs text-purple-600 mb-1">Sacados</p>
                    <p className="text-lg font-bold text-purple-900">{cedente.quantidade_sacados || 0}</p>
                  </div>
                  <div className="bg-rose-50 rounded-lg px-4 py-2 border border-rose-200">
                    <p className="text-xs text-rose-600 mb-1">Sacados Críticos</p>
                    <p className="text-lg font-bold text-rose-900">{cedente.sacados_criticos || 0}</p>
                  </div>
                </div>
              </div>

              {/* Lado Direito: Ações Rápidas */}
              <div className="flex flex-col gap-3 lg:min-w-[240px]">
                <Button 
                  className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg w-full justify-start"
                  onClick={() => navigate(`${createPageUrl('NovaInteracao')}?cedente_id=${cedenteId}&cedente_nome=${encodeURIComponent(cedente.nome)}`)}
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Registrar Interação
                </Button>
                <Button 
                  variant="outline"
                  className="border-purple-300 hover:bg-purple-50 w-full justify-start"
                  onClick={() => navigate(`${createPageUrl('Sacados')}?cedente_id=${cedenteId}`)}
                >
                  <Users className="w-4 h-4 mr-2" />
                  Ver Sacados
                </Button>
                <Button 
                  variant="outline"
                  className="border-blue-300 hover:bg-blue-50 w-full justify-start"
                  onClick={() => navigate(`${createPageUrl('Titulos')}?cedente_id=${cedenteId}`)}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Ver Títulos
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
                  onClick={() => setEditandoCedente(true)}
                  className="border-slate-300 hover:bg-slate-50 w-full justify-start mt-4"
                >
                  <Edit2 className="w-4 h-4 mr-2" />
                  Editar Cedente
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
                <Building2 className="w-5 h-5 text-slate-600" />
                Dados Básicos do Cedente
              </CardTitle>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditandoCedente(true);
                  }}
                  className="hover:bg-slate-50 border-slate-300"
                >
                  <Edit2 className="w-4 h-4 mr-2" />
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
                    <p className="text-lg font-semibold text-slate-900">{cedente.documento || '-'}</p>
                  </div>
                  {cedente.razao_social && (
                    <div>
                      <p className="text-sm text-slate-600 mb-1 font-medium">Razão Social</p>
                      <p className="text-lg font-semibold text-slate-900">{cedente.razao_social}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-slate-600 mb-1 font-medium">Faturamento Mensal</p>
                    <p className="text-lg font-semibold text-purple-900">
                      {cedente.faturamento_mensal ? formatarValor(cedente.faturamento_mensal) : 'Não informado'}
                    </p>
                  </div>
                  {cedente.cnae_principal && (
                    <div>
                      <p className="text-sm text-slate-600 mb-1 font-medium">CNAE</p>
                      <p className="text-base font-medium text-slate-900">{cedente.cnae_principal} - {cedente.cnae_descricao}</p>
                    </div>
                  )}
                </div>

                {/* Coluna 2 */}
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-slate-600 mb-1 font-medium">E-mail</p>
                    <p className="text-lg font-semibold text-slate-900">{cedente.email_contato || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600 mb-1 font-medium">Telefone</p>
                    <p className="text-lg font-semibold text-slate-900">{cedente.telefone_contato || '-'}</p>
                  </div>
                  {cedente.endereco_cidade && (
                    <div>
                      <p className="text-sm text-slate-600 mb-1 font-medium">Cidade / UF</p>
                      <p className="text-lg font-semibold text-slate-900">
                        {cedente.endereco_cidade}/{cedente.endereco_uf}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-slate-600 mb-1 font-medium">Gestor Responsável</p>
                    <p className="text-lg font-semibold text-slate-900">{cedente.gestor_responsavel || 'Não atribuído'}</p>
                  </div>
                </div>
              </div>

              {/* Segmento do Cedente */}
              <div className="mt-6 pt-6 border-t border-slate-200">
                <div className="flex items-start gap-3">
                  <Factory className="w-5 h-5 text-blue-600 mt-1" />
                  <div className="flex-1">
                    <p className="text-sm text-slate-500 mb-2">Segmento do Cedente</p>
                    {editandoSegmento ? (
                      <div className="flex items-center gap-2">
                        <Select value={segmentoSelecionado} onValueChange={setSegmentoSelecionado}>
                          <SelectTrigger className="w-64">
                            <SelectValue placeholder="Selecione o segmento" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Fabricante">Fabricante</SelectItem>
                            <SelectItem value="Distribuidor">Distribuidor</SelectItem>
                            <SelectItem value="Serviço">Serviço</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button size="sm" onClick={handleSalvarSegmento} className="bg-green-600 hover:bg-green-700">
                          <Check className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={handleCancelarEdicao}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="text-base px-3 py-1 bg-blue-50 text-blue-700 border-blue-200">
                          {cedente.segmento_cedente || 'Não informado'}
                        </Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditandoSegmento(true)}
                          className="text-slate-500 hover:text-slate-700"
                        >
                          <Edit2 className="w-3 h-3 mr-1" />
                          Editar
                        </Button>
                      </div>
                    )}
                    <p className="text-xs text-slate-400 mt-1">
                      {segmentoSelecionado === 'Fabricante' && 'Produz bens físicos. Maior previsibilidade de faturamento.'}
                      {segmentoSelecionado === 'Distribuidor' && 'Compra e revende produtos. Risco e margem intermediários.'}
                      {segmentoSelecionado === 'Serviço' && 'Presta serviços. Mais sensível a cancelamentos de notas.'}
                      {!segmentoSelecionado && cedente.segmento_cedente === 'Fabricante' && 'Produz bens físicos. Maior previsibilidade de faturamento.'}
                      {!segmentoSelecionado && cedente.segmento_cedente === 'Distribuidor' && 'Compra e revende produtos. Risco e margem intermediários.'}
                      {!segmentoSelecionado && cedente.segmento_cedente === 'Serviço' && 'Presta serviços. Mais sensível a cancelamentos de notas.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Endereço Completo */}
              {cedente.endereco_logradouro && (
                <div className="border-t border-slate-100 pt-6 mt-6">
                  <p className="text-sm text-slate-600 mb-4 font-semibold">Endereço Completo</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="col-span-2">
                      <p className="text-xs text-slate-500 mb-1">Logradouro</p>
                      <p className="font-medium text-slate-900">
                        {cedente.endereco_logradouro}{cedente.endereco_numero ? `, ${cedente.endereco_numero}` : ''}
                      </p>
                    </div>
                    {cedente.endereco_complemento && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Complemento</p>
                        <p className="font-medium text-slate-900">{cedente.endereco_complemento}</p>
                      </div>
                    )}
                    {cedente.endereco_bairro && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Bairro</p>
                        <p className="font-medium text-slate-900">{cedente.endereco_bairro}</p>
                      </div>
                    )}
                    {cedente.endereco_cep && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">CEP</p>
                        <p className="font-medium text-slate-900">{cedente.endereco_cep}</p>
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
            Visão Rápida do Cedente
          </h2>
          <KPIsCedente 
            cedente={cedente} 
            sacadosCriticosCalculado={sacadosCriticosInfo}
          />
        </div>

        {/* SACADOS CRÍTICOS */}
        <SacadosCriticosCedente sacados={sacados} titulos={titulos} parcelas={todasParcelas} />

        {/* SACADOS DO CEDENTE */}
        <SacadosCedente sacados={sacados} cedente={cedente} />

        {/* PARCELAS */}
        <ListaParcelasEntidade tipo="Cedente" entidadeId={cedenteId} entidadeNome={cedente.nome} />

        {/* HISTÓRICO DE ATIVIDADES */}
        <FeedAtividadesFiltrado entidadeId={cedenteId} tipoEntidade="Cedente" />

        {/* AÇÕES DINÂMICAS (OPCIONAL) */}
        {mostrarAcoes && (
          <Card className="bg-white border-0 shadow-xl">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50 to-transparent">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold text-slate-900">
                  Ações Recomendadas por Setor
                </CardTitle>
                <Select value={setorSelecionado} onValueChange={setSetorSelecionado}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CS">CS</SelectItem>
                    <SelectItem value="Cobrança">Cobrança</SelectItem>
                    <SelectItem value="Operacional">Operacional</SelectItem>
                    <SelectItem value="Crédito">Crédito</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="pt-5">
              <AcoesDinamicas cedenteId={cedenteId} setorUsuario={setorSelecionado} />
            </CardContent>
          </Card>
        )}

        {/* GESTÃO DO RELACIONAMENTO */}
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-purple-600" />
            Gestão do Relacionamento
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div id="tarefas-section">
              <TarefasCard 
                tipoEntidade="Cedente" 
                entidadeId={cedenteId} 
                entidadeNome={cedente.nome} 
              />
            </div>
            <div id="notas-section">
              <NotasTimeline 
                tipoEntidade="Cedente" 
                entidadeId={cedenteId} 
                entidadeNome={cedente.nome} 
              />
            </div>
          </div>
        </div>

        {/* INSIGHT CEDENTE */}
        <InsightCedente cedente={cedente} />

        {/* DADOS SERASA */}
        <CardDadosSerasa tipoEntidade="Cedente" entidadeId={cedenteId} />

        {/* ARQUIVOS E DOCUMENTOS */}
        <GerenciadorArquivos 
          tipoEntidade="Cedente" 
          entidadeId={cedenteId} 
          entidadeNome={cedente.nome}
        />
      </div>

      {/* Modal de Edição */}
      {editandoCedente && (
        <EditarCedenteModal
          cedente={cedente}
          onClose={() => setEditandoCedente(false)}
          onSuccess={() => {
            setEditandoCedente(false);
            refetch();
          }}
        />
      )}
    </div>
  );
}