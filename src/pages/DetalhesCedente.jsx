
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Building2, Mail, Phone, User, Calendar, Target } from "lucide-react";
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

  const { data: cedente, isLoading } = useQuery({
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

        {/* Dados básicos */}
        <Card className="bg-white border-slate-200">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-bold text-slate-900">Informações Básicas</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid md:grid-cols-3 gap-6">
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
          </CardContent>
        </Card>

        {/* KPIs */}
        <KPIsCedente 
          cedente={cedente} 
          sacadosCriticosCalculado={sacadosCriticosInfo}
        />

        {/* Dados Serasa */}
        <CardDadosSerasa tipoEntidade="Cedente" entidadeId={cedenteId} />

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

        {/* Insight */}
        <InsightCedente cedente={cedente} />

        {/* Sacados */}
        <SacadosCedente sacados={sacados} cedente={cedente} />
      </div>
    </div>
  );
}
