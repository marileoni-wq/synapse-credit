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
          47.276.333/0001-01
        </div>
        <p className="text-green-700 text-xs">[ PROCESSANDO... ]</p>
      </div>

      {/* Resultado */}
      <div className="max-w-4xl mx-auto space-y-4 relative z-10">
        {/* Veredito */}
        <div className="border border-green-500 p-6 text-center bg-green-900/10">
          <p className="text-xs text-green-700 mb-2">VEREDITO</p>
          <h2 className="text-5xl font-bold tracking-wider text-green-400">OPERAR</h2>
        </div>

        {/* Score */}
        <div className="border border-green-900 p-4 bg-black/50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-green-700">SCORE DE RISCO</span>
            <span className="text-3xl font-bold text-green-400">28/100</span>
          </div>
          <div className="h-2 bg-green-900/30 rounded">
            <div className="h-full bg-green-500 transition-all duration-1000" style={{ width: '28%' }} />
          </div>
        </div>

        {/* Síntese */}
        <div className="border border-green-900 p-4 bg-black/50">
          <p className="text-xs text-green-700 mb-2">SÍNTESE</p>
          <p className="text-green-400 leading-relaxed text-sm">
            Cliente demonstra padrão SAUDÁVEL com 100% de pontualidade nos últimos 6 meses. 
            Histórico limpo, 3 interações positivas registradas, sem conflitos. Limite subutilizado 
            (R$ 4,2M usado de R$ 5M disponível) indica capacidade de expansão.
          </p>
        </div>

        {/* Grid de Informações */}
        <div className="grid grid-cols-2 gap-4">
          {/* Dados Internos */}
          <div className="border border-green-900 p-4 bg-black/50">
            <p className="text-xs text-green-700 mb-3">DADOS INTERNOS [CEDENTE]</p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-green-700">NOME</span>
                <span className="text-green-400">KINT CO. COMERCIO</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">HEALTH</span>
                <span className="text-green-400">Saudável</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">TÍTULOS EM ATRASO</span>
                <span className="text-green-400">0 / 1</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">VALOR EM ATRASO</span>
                <span className="text-green-400">R$ 0,00</span>
              </div>
            </div>
          </div>

          {/* Dados Externos */}
          <div className="border border-green-900 p-4 bg-black/50">
            <p className="text-xs text-green-700 mb-3">DADOS EXTERNOS</p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-green-700">RAZÃO SOCIAL</span>
                <span className="text-green-400">KINT CO. LTDA</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">SITUAÇÃO</span>
                <span className="text-green-400">Ativa</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">DATA ABERTURA</span>
                <span className="text-green-400">15/08/2019</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">CAPITAL SOCIAL</span>
                <span className="text-green-400">R$ 500.000</span>
              </div>
            </div>
          </div>
        </div>

        {/* Pontos Críticos */}
        <div className="border border-green-900 p-4 bg-black/50">
          <p className="text-xs text-green-700 mb-3">PONTOS CRÍTICOS</p>
          <div className="space-y-2 text-sm">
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
        <div className="border border-yellow-900 p-4 bg-yellow-900/10">
          <p className="text-xs text-yellow-600 mb-3">HISTÓRICO RELEVANTE</p>
          <div className="space-y-2 text-sm">
            <p className="text-yellow-400 flex items-start gap-2">
              <span className="text-yellow-700">•</span>
              26/11/2024: Interação positiva - Cliente demonstrou satisfação com serviço
            </p>
            <p className="text-yellow-400 flex items-start gap-2">
              <span className="text-yellow-700">•</span>
              26/11/2024: Título NF-000015 pago em dia após 650 dias de inatividade
            </p>
            <p className="text-yellow-400 flex items-start gap-2">
              <span className="text-yellow-700">•</span>
              26/11/2024: Cliente reativado após período de dormência
            </p>
          </div>
        </div>

        {/* Opinião do Analista */}
        <div className="border border-cyan-900 p-4 bg-cyan-900/10">
          <p className="text-xs text-cyan-600 mb-2">OPINIÃO DO ANALISTA</p>
          <p className="text-cyan-300 leading-relaxed italic text-sm">
            "Cliente apresenta perfil SAUDÁVEL com reativação bem-sucedida. Apesar do longo período 
            de inatividade anterior (650 dias), a regularização foi rápida e sem conflitos. Histórico 
            atual é impecável. Recomendo APROVAÇÃO com monitoramento de continuidade operacional."
          </p>
        </div>

        {/* Recomendação */}
        <div className="border border-green-500 p-4 bg-green-900/10">
          <p className="text-xs text-green-500 mb-2">RECOMENDAÇÃO</p>
          <p className="text-green-300 leading-relaxed text-sm">
            APROVAR novas operações. Monitorar continuidade operacional nos próximos 60 dias. 
            Considerar aumento de limite após confirmação de padrão regular de operações.
          </p>
        </div>

        {/* Disclaimer */}
        <div className="border border-yellow-900/50 p-4 bg-yellow-950/20">
          <p className="text-yellow-600 text-xs tracking-wider mb-2">⚠ FERRAMENTA DE APOIO</p>
          <p className="text-yellow-700 text-xs leading-relaxed">
            Esta análise é baseada exclusivamente nos dados cadastrados no Synapse e consultas públicas. 
            <span className="text-yellow-500"> A decisão final deve ser validada pelo analista de crédito da mesa de operações.</span>
          </p>
        </div>
      </div>
    </div>
  );
}