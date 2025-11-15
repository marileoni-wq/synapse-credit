import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Building2, Users, AlertTriangle, DollarSign } from "lucide-react";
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

  const { data: evolucao = [] } = useQuery({
    queryKey: ['evolucao'],
    queryFn: () => base44.entities.CamadaTemporal.list('mes_referencia'),
  });

  // Cálculos de KPIs
  const valorTotalAberto = cedentes.reduce((sum, c) => sum + (c.valor_em_aberto || 0), 0);
  const cedentesAtivos = cedentes.filter(c => c.status_atividade === 'Ativo').length;
  const sacadosCriticos = sacados.filter(s => s.flag_critico).length;
  const percentualCriticos = sacados.length > 0 ? (sacadosCriticos / sacados.length) * 100 : 0;

  // Cedentes por risco e oportunidade
  const cedentesRisco = cedentes
    .filter(c => c.health_cedente === 'Crítico' || c.health_cedente === 'Atenção')
    .sort((a, b) => (b.valor_em_aberto || 0) - (a.valor_em_aberto || 0))
    .slice(0, 5);

  const cedentesOportunidade = cedentes
    .filter(c => 
      c.health_cedente === 'Saudável' && 
      c.media_indice_atrito < 30 &&
      (c.valor_em_aberto || 0) > 0
    )
    .sort((a, b) => (b.valor_em_aberto || 0) - (a.valor_em_aberto || 0))
    .slice(0, 5);

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard Executivo</h1>
          <p className="text-slate-600 mt-1">Visão consolidada da carteira de crédito estruturado</p>
        </div>

        {/* KPIs principais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Valor em Aberto"
            value={`R$ ${(valorTotalAberto / 1000000).toFixed(2)}M`}
            icon={DollarSign}
            trend="+8.2% vs mês anterior"
            trendUp={true}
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
        <EvolucaoTemporal data={evolucao} />

        {/* Listas de cedentes */}
        <div className="grid lg:grid-cols-2 gap-6">
          <TopCedentes
            title="Cedentes em Risco"
            subtitle="Maior atenção de relacionamento"
            cedentes={cedentesRisco}
            tipo="risco"
            loading={loadingCedentes}
          />
          <TopCedentes
            title="Oportunidades de Expansão"
            subtitle="Perfil saudável e baixo atrito"
            cedentes={cedentesOportunidade}
            tipo="oportunidade"
            loading={loadingCedentes}
          />
        </div>

        {/* Distribuição de health */}
        <DistribuicaoHealth cedentes={cedentes} sacados={sacados} />
      </div>
    </div>
  );
}