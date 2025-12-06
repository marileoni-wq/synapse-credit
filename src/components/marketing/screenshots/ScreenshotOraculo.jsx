import React from "react";
import { Shield, AlertTriangle, TrendingUp, TrendingDown, CheckCircle } from "lucide-react";

export default function ScreenshotOraculo() {
  return (
    <div className="bg-black text-green-400 font-mono p-8" style={{ width: '1400px', height: '900px' }}>
      {/* Scanlines effect */}
      <div className="absolute inset-0 pointer-events-none opacity-10">
        <div className="h-full w-full" style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,0,0.03) 2px, rgba(0,255,0,0.03) 4px)'
        }} />
      </div>

      {/* Header */}
      <div className="text-center mb-8 relative z-10">
        <h1 className="text-4xl tracking-[0.5em] text-green-500 mb-2">ORÁCULO</h1>
        <p className="text-xs text-green-700 tracking-wider">SISTEMA DE ANÁLISE DE CRÉDITO v1.0</p>
      </div>

      {/* Input Section */}
      <div className="max-w-3xl mx-auto mb-8 relative z-10">
        <label className="block text-xs text-green-700 mb-2 tracking-wider">
          {">"} CNPJ ANALISADO
        </label>
        <div className="bg-transparent border border-green-900 text-green-400 p-4 text-lg tracking-wider mb-4">
          12.345.678/0001-90
        </div>
        <p className="text-green-700 text-xs">[ PROCESSANDO... ]</p>
      </div>

      {/* Resultado */}
      <div className="max-w-5xl mx-auto space-y-3 relative z-10">
        {/* Veredito e Score - Lado a Lado */}
        <div className="grid grid-cols-2 gap-3">
          <div className="border border-green-500 p-4 text-center bg-green-900/10">
            <p className="text-xs text-green-700 mb-2">VEREDITO</p>
            <h2 className="text-4xl font-bold tracking-wider text-green-400">OPERAR</h2>
          </div>
          <div className="border border-green-900 p-4 bg-black/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-green-700">SCORE DE RISCO</span>
              <span className="text-3xl font-bold text-green-400">28/100</span>
            </div>
            <div className="h-2 bg-green-900/30 rounded">
              <div className="h-full bg-green-500 transition-all duration-1000" style={{ width: '28%' }} />
            </div>
          </div>
        </div>

        {/* Síntese */}
        <div className="border border-green-900 p-3 bg-black/50">
          <p className="text-xs text-green-700 mb-1">SÍNTESE</p>
          <p className="text-green-400 leading-relaxed text-xs">
            Cliente demonstra padrão SAUDÁVEL com 100% de pontualidade nos últimos 6 meses. 
            Histórico limpo, 3 interações positivas registradas, sem conflitos. Limite subutilizado 
            (R$ 1,5M usado de R$ 5M disponível - 30% de utilização) indica capacidade de expansão.
          </p>
        </div>

        {/* Grid de Informações */}
        <div className="grid grid-cols-2 gap-3">
          {/* Dados Internos */}
          <div className="border border-green-900 p-3 bg-black/50">
            <p className="text-xs text-green-700 mb-2">DADOS INTERNOS [CEDENTE]</p>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-green-700">NOME</span>
                <span className="text-green-400">DISTRIBUIDORA ALPHA</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">HEALTH</span>
                <span className="text-green-400">Saudável</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">TÍTULOS EM ATRASO</span>
                <span className="text-green-400">0 / 18</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">VALOR EM ATRASO</span>
                <span className="text-green-400">R$ 0,00</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">LIMITE UTILIZADO</span>
                <span className="text-green-400">30% (R$ 1,5M / R$ 5M)</span>
              </div>
            </div>
          </div>

          {/* Dados Externos */}
          <div className="border border-green-900 p-3 bg-black/50">
            <p className="text-xs text-green-700 mb-2">DADOS EXTERNOS</p>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-green-700">RAZÃO SOCIAL</span>
                <span className="text-green-400">DISTRIBUIDORA ALPHA LTDA</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">SITUAÇÃO</span>
                <span className="text-green-400">Ativa</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">DATA ABERTURA</span>
                <span className="text-green-400">12/03/2018</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">CAPITAL SOCIAL</span>
                <span className="text-green-400">R$ 2.500.000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">PORTE</span>
                <span className="text-green-400">Empresa de Médio Porte</span>
              </div>
            </div>
          </div>
        </div>

        {/* Pontos Críticos */}
        <div className="border border-green-900 p-3 bg-black/50">
          <p className="text-xs text-green-700 mb-2">PONTOS CRÍTICOS</p>
          <div className="space-y-1 text-xs">
            <p className="text-green-400 flex items-start gap-2">
              <span className="text-green-700">[01]</span>
              Histórico limpo: 0 títulos em atraso nos últimos 12 meses
            </p>
            <p className="text-green-400 flex items-start gap-2">
              <span className="text-green-700">[02]</span>
              Interações positivas: 3 registros de feedback positivo
            </p>
            <p className="text-green-400 flex items-start gap-2">
              <span className="text-green-700">[03]</span>
              Limite subutilizado: oportunidade de expansão comercial
            </p>
          </div>
        </div>

        {/* Histórico Relevante */}
        <div className="border border-yellow-900 p-3 bg-yellow-900/10">
          <p className="text-xs text-yellow-600 mb-2">HISTÓRICO RELEVANTE</p>
          <div className="space-y-1 text-xs">
            <p className="text-yellow-400 flex items-start gap-2">
              <span className="text-yellow-700">•</span>
              15/11/2024: Pagamento de R$ 87.450,80 realizado com 2 dias de antecedência
            </p>
            <p className="text-yellow-400 flex items-start gap-2">
              <span className="text-yellow-700">•</span>
              28/10/2024: Reunião comercial - Cliente solicitou aumento de limite para R$ 8M
            </p>
            <p className="text-yellow-400 flex items-start gap-2">
              <span className="text-yellow-700">•</span>
              05/09/2024: 100% de pagamentos pontuais nos últimos 12 meses
            </p>
          </div>
        </div>

        {/* Opinião do Analista */}
        <div className="border border-cyan-900 p-3 bg-cyan-900/10">
          <p className="text-xs text-cyan-600 mb-1">OPINIÃO DO ANALISTA</p>
          <p className="text-cyan-300 leading-relaxed italic text-xs">
            "Cliente PREMIUM com histórico impecável. 18 títulos operados nos últimos 6 meses, 
            100% de pontualidade, limite subutilizado (30% de utilização) e 3 interações positivas. 
            Excelente oportunidade para expansão comercial. Recomendo APROVAÇÃO imediata."
          </p>
        </div>

        {/* Recomendação */}
        <div className="border border-green-500 p-3 bg-green-900/10">
          <p className="text-xs text-green-500 mb-1">RECOMENDAÇÃO</p>
          <p className="text-green-300 leading-relaxed text-xs">
            APROVAR novas operações sem restrições. Cliente qualificado para aumento de limite 
            para R$ 8M conforme solicitação. Priorizar oportunidades comerciais com este cedente.
          </p>
        </div>

        {/* Disclaimer */}
        <div className="border border-yellow-900/50 p-2 bg-yellow-950/20">
          <p className="text-yellow-600 text-xs tracking-wider mb-1">⚠ FERRAMENTA DE APOIO</p>
          <p className="text-yellow-700 text-xs leading-tight">
            Esta análise é baseada exclusivamente nos dados cadastrados no Synapse e consultas públicas. 
            <span className="text-yellow-500"> A decisão final deve ser validada pelo analista de crédito da mesa de operações.</span>
          </p>
        </div>
      </div>
    </div>
  );
}