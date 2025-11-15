import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Building2, Users, AlertTriangle, DollarSign, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

import KPICard from "../components/dashboard/KPICard";
import EvolucaoTemporal from "../components/dashboard/EvolucaoTemporal";
import TopCedentes from "../components/dashboard/TopCedentes";
import DistribuicaoHealth from "../components/dashboard/DistribuicaoHealth";

export default function Dashboard() {
  const { data: cedentes = [], isLoading: loadingCedentes } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [], isLoading: loadingSacados } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ['alertas'],
    queryFn: () => base44.entities.Alerta.filter({ status: 'Novo' }),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list('-created_date'),
  });

  // Cálculos de KPIs
  const valorTotalAberto = cedentes.reduce((sum, c) => sum + (c.valor_em_aberto || 0), 0);
  const cedentesAtivos = cedentes.filter(c => c.status_atividade === 'Ativo').length;
  const sacadosCriticos = sacados.filter(s => s.flag_critico).length;
  const percentualCriticos = sacados.length > 0 ? (sacadosCriticos / sacados.length) * 100 : 0;

  // Cedentes por risco
  const cedentesRisco = cedentes
    .filter(c => c.health_cedente === 'Crítico' || c.health_cedente === 'Atenção')
    .sort((a, b) => (b.valor_em_aberto || 0) - (a.valor_em_aberto || 0))
    .slice(0, 5);

  // Cedentes saudáveis para expansão estruturada
  const cedentesExpansao = cedentes
    .filter(c => 
      c.health_cedente === 'Saudável' && 
      c.media_indice_atrito < 30 &&
      (c.valor_em_aberto || 0) > 100000 &&
      c.percentual_sacados_criticos < 10
    )
    .sort((a, b) => (b.valor_em_aberto || 0) - (a.valor_em_aberto || 0))
    .slice(0, 5);

  // NOVO: Cedentes ativos para "puxar operação" - engajados mas com volume baixo
  const cedentesPuxarOperacao = cedentes
    .filter(c => {
      const interacoesCedente = interacoes.filter(i => i.cedente_id === c.id);
      const interacoesRecentes = interacoesCedente.filter(i => {
        const dias = (new Date() - new Date(i.created_date)) / (1000 * 60 * 60 * 24);
        return dias <= 60; // últimos 60 dias
      });
      
      return c.status_atividade === 'Ativo' &&
             c.health_cedente !== 'Crítico' &&
             (c.valor_em_aberto || 0) > 0 &&
             (c.valor_em_aberto || 0) < 100000 && // Limite baixo
             interacoesRecentes.length >= 2 && // Engajado (pelo menos 2 interações recentes)
             c.media_indice_atrito < 50; // Sem alto atrito
    })
    .sort((a, b) => {
      // Priorizar quem tem mais interações recentes e menor valor em aberto (mais espaço pra crescer)
      const interacoesA = interacoes.filter(i => i.cedente_id === a.id).length;
      const interacoesB = interacoes.filter(i => i.cedente_id === b.id).length;
      return interacoesB - interacoesA;
    })
    .slice(0, 5);

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard Executivo</h1>
          <p className="text-slate-600 mt-1">Visão consolidada: Crédito, Relacionamento e Oportunidades</p>
        </div>

        {/* KPIs principais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Valor em Aberto"
            value={`R$ ${(valorTotalAberto / 1000000).toFixed(2)}M`}
            icon={DollarSign}
            subtitle="Exposição total"
            color="blue"
          />
          <KPICard
            title="Cedentes Ativos"
            value={cedentesAtivos}
            icon={Building2}
            subtitle={`${cedentes.length} total`}
            color="slate"
          />
          <KPICard
            title="Sacados Críticos"
            value={`${percentualCriticos.toFixed(1)}%`}
            icon={AlertTriangle}
            subtitle={`${sacadosCriticos} de ${sacados.length}`}
            color="red"
          />
          <KPICard
            title="Alertas Novos"
            value={alertas.length}
            icon={TrendingUp}
            subtitle="Requerem ação"
            color="amber"
          />
        </div>

        {/* Evolução temporal */}
        <EvolucaoTemporal data={interacoes} />

        {/* Listas de cedentes - 3 categorias */}
        <div className="grid lg:grid-cols-3 gap-6">
          <TopCedentes
            title="Cedentes em Risco"
            subtitle="Alta prioridade - atenção imediata"
            cedentes={cedentesRisco}
            tipo="risco"
            loading={loadingCedentes}
          />
          <TopCedentes
            title="Expansão Estruturada"
            subtitle="Saudáveis + alto volume + baixo atrito"
            cedentes={cedentesExpansao}
            tipo="expansao"
            loading={loadingCedentes}
          />
          <TopCedentes
            title="Ativos para Puxar Operação"
            subtitle="Engajados + limite baixo + espaço pra crescer"
            cedentes={cedentesPuxarOperacao}
            tipo="puxar"
            loading={loadingCedentes}
          />
        </div>

        {/* Distribuição de health */}
        <DistribuicaoHealth cedentes={cedentes} sacados={sacados} />
      </div>
    </div>
  );
}