import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Building2, Users, AlertTriangle, DollarSign, FileText } from "lucide-react";
import { recalcularHealthCedentes } from "@/components/utils/healthCalculator";

import KPICard from "../components/dashboard/KPICard";
import EvolucaoTemporal from "../components/dashboard/EvolucaoTemporal";
import TopCedentes from "../components/dashboard/TopCedentes";
import DistribuicaoHealth from "../components/dashboard/DistribuicaoHealth";
import TitulosVencer from "../components/dashboard/TitulosVencer";
import AnalisePreditiva from "../components/dashboard/AnalisePreditiva";

export default function Dashboard() {
  const { data: cedentesRaw = [], isLoading: loadingCedentes } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  // Recalcular health em tempo real
  const cedentes = React.useMemo(() => recalcularHealthCedentes(cedentesRaw), [cedentesRaw]);

  const { data: sacados = [] } = useQuery({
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

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list('-data_vencimento'),
  });

  // KPIs reais do sistema
  const valorTotalAbertoTitulos = titulos
    .filter(t => t.status === 'Aberto')
    .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
  
  const valorTotalAbertoSacados = sacados
    .reduce((sum, s) => sum + (s.valor_em_aberto || 0), 0);
  
  const valorTotalAberto = valorTotalAbertoTitulos + valorTotalAbertoSacados;
  
  const cedentesAtivos = cedentes.filter(c => c.status_atividade === 'Ativo').length;
  
  const sacadosCriticos = sacados.filter(s => s.flag_critico).length;
  const percentualCriticos = sacados.length > 0 ? (sacadosCriticos / sacados.length) * 100 : 0;

  // Índice médio de atrito da carteira
  const atritorioTotal = cedentes.reduce((sum, c) => sum + (c.media_indice_atrito || 0), 0);
  const atritorioMedio = cedentes.length > 0 ? (atritorioTotal / cedentes.length).toFixed(0) : 0;

  // Cedentes por categoria
  const cedentesRisco = cedentes
    .filter(c => c.health_cedente === 'Crítico' || c.health_cedente === 'Atenção')
    .sort((a, b) => (b.media_indice_atrito || 0) - (a.media_indice_atrito || 0))
    .slice(0, 5);

  const cedentesExpansao = cedentes
    .filter(c => 
      c.health_cedente === 'Saudável' && 
      (c.media_indice_atrito || 0) < 30 &&
      (c.valor_em_aberto || 0) > 100000 &&
      (c.percentual_sacados_criticos || 0) < 10
    )
    .sort((a, b) => (b.valor_em_aberto || 0) - (a.valor_em_aberto || 0))
    .slice(0, 5);

  const cedentesPuxarOperacao = cedentes
    .filter(c => {
      const interacoesCedente = interacoes.filter(i => i.cedente_id === c.id);
      const interacoesRecentes = interacoesCedente.filter(i => {
        const dias = (new Date() - new Date(i.created_date)) / (1000 * 60 * 60 * 24);
        return dias <= 60;
      });
      
      return c.status_atividade === 'Ativo' &&
             c.health_cedente !== 'Crítico' &&
             (c.valor_em_aberto || 0) > 0 &&
             (c.valor_em_aberto || 0) < 100000 &&
             interacoesRecentes.length >= 2 &&
             (c.media_indice_atrito || 0) < 50;
    })
    .sort((a, b) => {
      const interacoesA = interacoes.filter(i => i.cedente_id === a.id).length;
      const interacoesB = interacoes.filter(i => i.cedente_id === b.id).length;
      return interacoesB - interacoesA;
    })
    .slice(0, 5);

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard Executivo</h1>
          <p className="text-slate-600 mt-1">Visão consolidada: Crédito, Relacionamento e Risco</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <KPICard
            title="Valor em Aberto"
            value={`R$ ${(valorTotalAberto / 1000000).toFixed(2)}M`}
            icon={DollarSign}
            subtitle={`${titulos.filter(t => t.status === 'Aberto').length} títulos + ${sacados.length} sacados`}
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
            title="Atrito Médio"
            value={atritorioMedio}
            icon={TrendingUp}
            subtitle="Escala 0-100"
            color="amber"
          />
          <KPICard
            title="Alertas Ativos"
            value={alertas.length}
            icon={AlertTriangle}
            subtitle="Requerem ação"
            color="red"
          />
        </div>

        {/* Títulos a vencer */}
        <TitulosVencer titulos={titulos} cedentes={cedentes} sacados={sacados} />

        {/* Análise Preditiva */}
        <AnalisePreditiva 
          cedentes={cedentes} 
          sacados={sacados} 
          interacoes={interacoes}
          titulos={titulos}
        />

        {/* Evolução temporal */}
        <EvolucaoTemporal data={interacoes} />

        {/* Categorias de cedentes */}
        <div className="grid lg:grid-cols-3 gap-6">
          <TopCedentes
            title="Cedentes em Risco"
            subtitle="Prioridade máxima - ação imediata"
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
            title="Puxar Operação"
            subtitle="Engajados + limite baixo + espaço"
            cedentes={cedentesPuxarOperacao}
            tipo="puxar"
            loading={loadingCedentes}
          />
        </div>

        {/* Distribuição */}
        <DistribuicaoHealth cedentes={cedentes} sacados={sacados} />
      </div>
    </div>
  );
}