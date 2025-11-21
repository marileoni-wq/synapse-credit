import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Building2, Mail, Phone, User, Calendar, Target, Factory, Check, X, Edit2, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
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
import KPIsCedente from "../components/cedentes/KPIsCedente";
import AcoesDinamicas from "../components/alertas/AcoesDinamicas";
import NotasTimeline from "../components/comunicacao/NotasTimeline";
import TarefasCard from "../components/comunicacao/TarefasCard";
import CardDadosSerasa from "../components/serasa/CardDadosSerasa";
import GerenciadorArquivos from "../components/arquivos/GerenciadorArquivos";
import ValorComTooltip from "../components/detalhes/ValorComTooltip";
import IndicadorCompletude from "../components/detalhes/IndicadorCompletude";
import BotoesAcaoContextuais from "../components/detalhes/BotoesAcaoContextuais";
import FeedAtividades from "../components/detalhes/FeedAtividades";
import EditarCedenteModal from "../components/cedentes/EditarCedenteModal";
import CardAnaliseCredito from "../components/credito/CardAnaliseCredito";

const healthColors = {
  'Saudável': 'bg-green-100 text-green-800 border-green-200',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-red-100 text-red-800 border-red-200',
};

export default function DetalhesCedente() {
  const urlParams = new URLSearchParams(window.location.search);
  const cedenteId = urlParams.get('id');
  const [setorSelecionado, setSetorSelecionado] = useState('CS');
  const [mostrarAcoes, setMostrarAcoes] = useState(false);
  const [editandoSegmento, setEditandoSegmento] = useState(false);
  const [segmentoSelecionado, setSegmentoSelecionado] = useState('');
  const [editandoCedente, setEditandoCedente] = useState(false);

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

  const sacadosCriticosInfo = React.useMemo(() => {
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

  React.useEffect(() => {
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

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to={createPageUrl('Cedentes')}>
            <Button variant="outline" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{cedente.nome}</h1>
            <p className="text-slate-600 mt-1">{cedente.documento}</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => setEditandoCedente(true)}
              className="flex items-center gap-2"
            >
              <Edit2 className="w-4 h-4" />
              Editar
            </Button>
            <Button
              variant={mostrarAcoes ? "default" : "outline"}
              onClick={() => setMostrarAcoes(!mostrarAcoes)}
              className="flex items-center gap-2"
            >
              <Target className="w-4 h-4" />
              {mostrarAcoes ? 'Ocultar' : 'Ver'} Ações
            </Button>
            <Badge className={`${healthColors[cedente.health_cedente]} border text-base px-4 py-1.5`}>
              {cedente.health_cedente}
            </Badge>
          </div>
        </div>

        {/* Indicador de Completude */}
        <IndicadorCompletude entidade={cedente} tipo="Cedente" />

        {/* Botões de Ação Contextuais */}
        <BotoesAcaoContextuais entidade={cedente} tipo="Cedente" />

        {/* Dados básicos */}
        <Card className="bg-white border-slate-200">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold text-slate-900">Informações Básicas</CardTitle>
          </CardHeader>
          <CardContent className="pt-5 space-y-6">
            <div className="grid md:grid-cols-4 gap-6">
              {cedente.razao_social && (
                <div className="flex items-center gap-3 col-span-2">
                  <Building2 className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500">Razão Social</p>
                    <p className="font-medium text-slate-900">{cedente.razao_social}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3">
                <TrendingUp className="w-5 h-5 text-purple-500" />
                <div>
                  <p className="text-sm text-slate-500">Faturamento Mensal</p>
                  <p className="font-medium text-purple-900">
                    {cedente.faturamento_mensal ? (
                      <ValorComTooltip valor={cedente.faturamento_mensal} tipo="moeda" />
                    ) : (
                      'Não informado'
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-sm text-slate-500">Gestor Responsável</p>
                  <p className="font-medium text-slate-900">{cedente.gestor_responsavel || 'Não atribuído'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-sm text-slate-500">E-mail</p>
                  <p className="font-medium text-slate-900">{cedente.email_contato || '-'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-sm text-slate-500">Telefone</p>
                  <p className="font-medium text-slate-900">{cedente.telefone_contato || '-'}</p>
                </div>
              </div>
              {cedente.telefone_contato_2 && (
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500">Telefone 2</p>
                    <p className="font-medium text-slate-900">{cedente.telefone_contato_2}</p>
                  </div>
                </div>
              )}
              {cedente.cnae_principal && (
                <div className="flex items-center gap-3 col-span-2">
                  <Factory className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm text-slate-500">CNAE</p>
                    <p className="font-medium text-slate-900">{cedente.cnae_principal} - {cedente.cnae_descricao}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-sm text-slate-500">Última Operação</p>
                  <p className="font-medium text-slate-900">
                    {cedente.data_ultima_operacao 
                      ? format(new Date(cedente.data_ultima_operacao), 'dd/MM/yyyy', { locale: ptBR })
                      : '-'
                    }
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Building2 className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="text-sm text-slate-500">Status</p>
                  <Badge variant="outline">{cedente.status_atividade}</Badge>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5" />
                <div>
                  <p className="text-sm text-slate-500">Arquétipo</p>
                  <p className="font-medium text-slate-900 text-sm">{cedente.arquetipo_sugerido}</p>
                </div>
              </div>
            </div>

            {(cedente.endereco_logradouro || cedente.endereco_cidade) && (
              <div className="border-t border-slate-100 pt-6">
                <p className="text-sm text-slate-600 mb-3 font-semibold">Endereço</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {cedente.endereco_logradouro && (
                    <div className="col-span-2">
                      <p className="text-sm text-slate-500 mb-1">Logradouro</p>
                      <p className="font-medium text-slate-900">
                        {cedente.endereco_logradouro}{cedente.endereco_numero ? `, ${cedente.endereco_numero}` : ''}
                      </p>
                    </div>
                  )}
                  {cedente.endereco_complemento && (
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Complemento</p>
                      <p className="font-medium text-slate-900">{cedente.endereco_complemento}</p>
                    </div>
                  )}
                  {cedente.endereco_bairro && (
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Bairro</p>
                      <p className="font-medium text-slate-900">{cedente.endereco_bairro}</p>
                    </div>
                  )}
                  {cedente.endereco_cidade && (
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Cidade</p>
                      <p className="font-medium text-slate-900">{cedente.endereco_cidade}/{cedente.endereco_uf}</p>
                    </div>
                  )}
                  {cedente.endereco_cep && (
                    <div>
                      <p className="text-sm text-slate-500 mb-1">CEP</p>
                      <p className="font-medium text-slate-900">{cedente.endereco_cep}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Segmento do Cedente - Destaque */}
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
          </CardContent>
        </Card>

        {/* KPIs */}
        <KPIsCedente 
          cedente={cedente} 
          sacadosCriticosCalculado={sacadosCriticosInfo}
        />

        {/* Dados Serasa */}
        <CardDadosSerasa tipoEntidade="Cedente" entidadeId={cedenteId} />

        {/* Análise de Crédito Externa */}
        {cedente.documento && (
          <CardAnaliseCredito 
            documento={cedente.documento} 
            entidadeNome={cedente.nome} 
          />
        )}

        {/* Gerenciador de Arquivos */}
        <GerenciadorArquivos 
          tipoEntidade="Cedente" 
          entidadeId={cedenteId} 
          entidadeNome={cedente.nome}
        />

        {/* Ações Dinâmicas */}
        {mostrarAcoes && (
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-bold text-slate-900">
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

        {/* Comunicação Interna */}
        <div className="grid md:grid-cols-2 gap-6">
          <TarefasCard 
            tipoEntidade="Cedente" 
            entidadeId={cedenteId} 
            entidadeNome={cedente.nome} 
          />
          <NotasTimeline 
            tipoEntidade="Cedente" 
            entidadeId={cedenteId} 
            entidadeNome={cedente.nome} 
          />
        </div>

        {/* Feed de Atividades Unificado */}
        <FeedAtividades entidadeId={cedenteId} tipoEntidade="Cedente" />

        {/* Insight */}
        <InsightCedente cedente={cedente} />

        {/* Sacados */}
        <SacadosCedente sacados={sacados} cedente={cedente} />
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