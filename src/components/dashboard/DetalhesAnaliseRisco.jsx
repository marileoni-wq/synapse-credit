import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, TrendingUp, Target, Users, FileText, Activity, Lock, DollarSign, ExternalLink } from 'lucide-react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { formatarValor } from "@/components/utils/formatters";

export default function DetalhesAnaliseRisco({ cedente, sacados, interacoes, titulos, open, onClose }) {
  if (!cedente) return null;

  const sacadosCedente = sacados.filter(s => s.cedente_id === cedente.id);
  const interacoesCedente = interacoes.filter(i => i.cedente_id === cedente.id);
  const titulosCedente = titulos.filter(t => t.cedente_id === cedente.id);

  // Últimos 30 dias
  const diasAtras = 30;
  const dataLimite = new Date(Date.now() - diasAtras * 24 * 60 * 60 * 1000);
  const interacoesRecentes = interacoesCedente.filter(i => new Date(i.created_date) >= dataLimite);
  const interacoesCriticas = interacoesRecentes.filter(i => i.e_critica).length;

  // Análise de sacados críticos
  const sacadosCriticos = sacadosCedente.filter(sacado => {
    const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
    const interacoesCriticasSacado = interacoesSacado.filter(i => i.e_critica).length;
    return interacoesCriticasSacado > 2 || sacado.flag_sacado_critico || sacado.health_sacado === 'Crítico';
  });

  const percSacadosCriticos = sacadosCedente.length > 0 
    ? (sacadosCriticos.length / sacadosCedente.length) * 100 
    : 0;

  // Análise de títulos
  const titulosAtrasados = titulosCedente.filter(t => t.status === 'Em Atraso');
  const titulosAbertos = titulosCedente.filter(t => ['Aberto', 'Em Atraso'].includes(t.status));
  const valorAbertoTotal = titulosAbertos.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
  const taxaInadimplencia = titulosCedente.length > 0 
    ? (titulosAtrasados.length / titulosCedente.length) * 100 
    : 0;

  // Utilização de limite
  const percLimite = cedente.percentual_limite_utilizado || 0;
  const limiteBloqueado = cedente.limite_bloqueado || percLimite >= 100;

  // Fatores de risco identificados
  const fatoresRisco = [];

  if (limiteBloqueado) {
    fatoresRisco.push({
      icone: Lock,
      titulo: 'Limite Bloqueado ou Esgotado',
      descricao: `Cedente com ${percLimite.toFixed(0)}% do limite utilizado${cedente.limite_bloqueado ? ' e bloqueio manual ativo' : ' - bloqueio automático'}. Novas operações suspensas.`,
      severidade: 'critico',
      peso: 30,
    });
  }

  if (cedente.health_cedente === 'Crítico') {
    fatoresRisco.push({
      icone: AlertTriangle,
      titulo: 'Health Crítico',
      descricao: `Health do cedente está em estado crítico devido a múltiplos fatores: alto atrito (${(cedente.media_indice_atrito || 0).toFixed(0)}), ${percSacadosCriticos.toFixed(0)}% sacados críticos e ${cedente.conflitos_totais || 0} conflitos registrados.`,
      severidade: 'critico',
      peso: 25,
    });
  }

  if ((cedente.media_indice_atrito || 0) > 60) {
    fatoresRisco.push({
      icone: Activity,
      titulo: 'Índice de Atrito Elevado',
      descricao: `Atrito de ${(cedente.media_indice_atrito || 0).toFixed(0)}/100 indica relacionamento desgastado. Múltiplas interações tensas e conflitos frequentes detectados.`,
      severidade: 'alto',
      peso: 20,
    });
  }

  if (percSacadosCriticos > 25) {
    fatoresRisco.push({
      icone: Users,
      titulo: 'Concentração de Sacados Críticos',
      descricao: `${percSacadosCriticos.toFixed(0)}% dos sacados (${sacadosCriticos.length} de ${sacadosCedente.length}) estão em situação crítica com >2 interações críticas ou inadimplência.`,
      severidade: 'alto',
      peso: 20,
    });
  }

  if (interacoesCriticas > 3) {
    fatoresRisco.push({
      icone: AlertTriangle,
      titulo: 'Interações Críticas Recentes',
      descricao: `${interacoesCriticas} interações críticas nos últimos 30 dias. Padrão indica escalada de conflitos e insatisfação crescente.`,
      severidade: 'alto',
      peso: 15,
    });
  }

  if (taxaInadimplencia > 20) {
    fatoresRisco.push({
      icone: FileText,
      titulo: 'Alta Taxa de Inadimplência',
      descricao: `${taxaInadimplencia.toFixed(0)}% dos títulos em atraso (${titulosAtrasados.length} de ${titulosCedente.length}). Valor em aberto atrasado: ${formatarValor(titulosAtrasados.reduce((s, t) => s + (t.valor_nominal || 0), 0))}.`,
      severidade: 'alto',
      peso: 15,
    });
  }

  if (percLimite >= 85 && percLimite < 100) {
    fatoresRisco.push({
      icone: DollarSign,
      titulo: 'Limite Próximo do Esgotamento',
      descricao: `${percLimite.toFixed(0)}% do limite utilizado. Margem: ${formatarValor((cedente.limite_credito || 0) - (cedente.valor_em_aberto || 0))}. Risco de bloqueio automático iminente.`,
      severidade: percLimite >= 95 ? 'alto' : 'medio',
      peso: percLimite >= 95 ? 15 : 10,
    });
  }

  if (cedente.tendencia === 'subindo') {
    fatoresRisco.push({
      icone: TrendingUp,
      titulo: 'Tendência de Agravamento',
      descricao: 'Comparação dos últimos 30 dias vs 30-60 dias mostra aumento de interações críticas. Situação está se deteriorando.',
      severidade: 'medio',
      peso: 10,
    });
  }

  // Ordenar por peso
  fatoresRisco.sort((a, b) => b.peso - a.peso);

  // Ações recomendadas baseadas no arquétipo e situação
  const acoesRecomendadas = getAcoesRecomendadas(cedente, fatoresRisco, percLimite, percSacadosCriticos);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-start gap-3 text-2xl">
            <AlertTriangle className="w-7 h-7 text-red-500 flex-shrink-0 mt-1" />
            <div>
              <p className="text-slate-900">Análise Preditiva de Risco</p>
              <p className="text-base font-normal text-slate-600 mt-1">{cedente.nome}</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Score de Risco */}
          <div className="bg-gradient-to-br from-red-50 to-orange-50 border-2 border-red-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-medium text-slate-600 mb-1">Score de Risco Calculado</p>
                <p className="text-5xl font-bold text-red-600">{cedente.scoreRisco}/100</p>
              </div>
              <Badge className={
                cedente.scoreRisco >= 70 ? 'bg-red-100 text-red-800 border-red-300' :
                cedente.scoreRisco >= 40 ? 'bg-amber-100 text-amber-800 border-amber-300' :
                'bg-blue-100 text-blue-800 border-blue-300'
              } style={{ fontSize: '14px', padding: '8px 16px' }}>
                {cedente.scoreRisco >= 70 ? 'Risco Crítico' : cedente.scoreRisco >= 40 ? 'Risco Alto' : 'Risco Médio'}
              </Badge>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-red-200">
              <div>
                <p className="text-xs text-slate-600 mb-1">Health</p>
                <Badge className={
                  cedente.health_cedente === 'Crítico' ? 'bg-red-100 text-red-800' :
                  cedente.health_cedente === 'Atenção' ? 'bg-amber-100 text-amber-800' :
                  'bg-green-100 text-green-800'
                }>
                  {cedente.health_cedente}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-slate-600 mb-1">Atrito</p>
                <p className="font-semibold text-slate-900">{(cedente.media_indice_atrito || 0).toFixed(0)}/100</p>
              </div>
              <div>
                <p className="text-xs text-slate-600 mb-1">Tendência</p>
                <Badge className={
                  cedente.tendencia === 'subindo' ? 'bg-red-100 text-red-800' :
                  cedente.tendencia === 'descendo' ? 'bg-green-100 text-green-800' :
                  'bg-slate-100 text-slate-800'
                }>
                  {cedente.tendencia === 'subindo' ? '↑ Agravando' : cedente.tendencia === 'descendo' ? '↓ Melhorando' : '→ Estável'}
                </Badge>
              </div>
            </div>
          </div>

          {/* Fatores de Risco */}
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-red-500" />
              Fatores de Risco Identificados ({fatoresRisco.length})
            </h3>
            <div className="space-y-3">
              {fatoresRisco.map((fator, idx) => {
                const Icon = fator.icone;
                return (
                  <div 
                    key={idx}
                    className={`p-4 rounded-lg border-2 ${
                      fator.severidade === 'critico' ? 'bg-red-50 border-red-300' :
                      fator.severidade === 'alto' ? 'bg-amber-50 border-amber-300' :
                      'bg-blue-50 border-blue-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                        fator.severidade === 'critico' ? 'text-red-600' :
                        fator.severidade === 'alto' ? 'text-amber-600' :
                        'text-blue-600'
                      }`} />
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-3 mb-1">
                          <p className="font-semibold text-slate-900">{fator.titulo}</p>
                          <Badge variant="outline" className="text-xs">
                            Peso: {fator.peso}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">{fator.descricao}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ações Recomendadas */}
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-blue-500" />
              Ações Recomendadas
            </h3>
            <div className="space-y-4">
              {acoesRecomendadas.map((acao, idx) => (
                <div 
                  key={idx}
                  className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-lg p-5"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      acao.prioridade === 'urgente' ? 'bg-red-500' :
                      acao.prioridade === 'alta' ? 'bg-amber-500' :
                      'bg-blue-500'
                    }`}>
                      <span className="text-white font-bold text-sm">{idx + 1}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <p className="font-bold text-slate-900 text-lg">{acao.titulo}</p>
                        <Badge className={
                          acao.prioridade === 'urgente' ? 'bg-red-100 text-red-800' :
                          acao.prioridade === 'alta' ? 'bg-amber-100 text-amber-800' :
                          'bg-blue-100 text-blue-800'
                        }>
                          {acao.prioridade === 'urgente' ? 'URGENTE' : acao.prioridade === 'alta' ? 'Alta' : 'Média'}
                        </Badge>
                      </div>
                      <p className="text-slate-700 leading-relaxed mb-3">{acao.descricao}</p>
                      {acao.passos && (
                        <div className="bg-white/60 border border-blue-200 rounded-lg p-3">
                          <p className="text-xs font-semibold text-slate-600 mb-2">Próximos passos:</p>
                          <ul className="space-y-1 text-sm text-slate-700">
                            {acao.passos.map((passo, pidx) => (
                              <li key={pidx} className="flex items-start gap-2">
                                <span className="text-blue-600 font-bold flex-shrink-0">•</span>
                                <span>{passo}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Botão de Ação */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <p className="text-sm text-slate-600">
              Arquétipo: <span className="font-semibold">{cedente.arquetipo_sugerido}</span>
            </p>
            <Link to={`${createPageUrl('DetalhesCedente')}?id=${cedente.id}`}>
              <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700">
                Ver Detalhes Completos
                <ExternalLink className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function getAcoesRecomendadas(cedente, fatoresRisco, percLimite, percSacadosCriticos) {
  const acoes = [];
  const arquetipo = cedente.arquetipo_sugerido;

  // Ação 1: Limite bloqueado ou crítico
  if (percLimite >= 100 || cedente.limite_bloqueado) {
    acoes.push({
      prioridade: 'urgente',
      titulo: 'Reunião Emergencial de Crédito',
      descricao: `Cedente com limite ${cedente.limite_bloqueado ? 'bloqueado manualmente' : 'esgotado'} (${percLimite.toFixed(0)}%). Novas operações suspensas. Requer decisão imediata do comitê de crédito sobre continuidade da relação.`,
      passos: [
        'Convocar comitê de crédito nas próximas 24-48h',
        'Revisar todas as garantias e exposições atuais',
        'Avaliar sacados críticos e títulos em atraso',
        'Decidir: manter com restrições, exigir garantias adicionais ou encerrar gradualmente',
        'Se mantiver: definir plano de redução progressiva de exposição'
      ]
    });
  }

  // Ação 2: Sacados críticos altos
  if (percSacadosCriticos > 25) {
    acoes.push({
      prioridade: percSacadosCriticos > 40 ? 'urgente' : 'alta',
      titulo: 'Análise de Carteira de Sacados',
      descricao: `${percSacadosCriticos.toFixed(0)}% dos sacados em situação crítica representa risco concentrado. Necessário mapeamento detalhado e plano de mitigação.`,
      passos: [
        'Listar todos os sacados críticos com valores em aberto',
        'Identificar sacados com maior exposição',
        'Propor ao cedente ações específicas por sacado (cobranças, protestos, etc)',
        'Considerar redução de limite até normalização da carteira',
        'Monitoramento semanal obrigatório'
      ]
    });
  }

  // Ação 3: Intervenção baseada em arquétipo
  if (cedente.health_cedente === 'Crítico' || (cedente.media_indice_atrito || 0) > 60) {
    if (arquetipo === 'Expansão Estruturada') {
      acoes.push({
        prioridade: 'alta',
        titulo: 'Reunião Executiva para Realinhamento',
        descricao: 'Cedente estruturado e estratégico está insatisfeito. Desvio do padrão histórico requer intervenção executiva imediata.',
        passos: [
          'Agendar reunião executiva (C-level) nas próximas 72h',
          'Preparar análise objetiva dos pontos de atrito com dados',
          'Apresentar benchmarking e comparativo de mercado',
          'Co-criar plano estruturado de ajuste com metas e cronograma',
          'Definir checkpoints quinzenais de acompanhamento'
        ]
      });
    } else if (arquetipo === 'Conservador Consistente') {
      acoes.push({
        prioridade: 'alta',
        titulo: 'Restaurar Previsibilidade e Confiança',
        descricao: 'Perfil conservador está desconfortável. Priorizar estabilidade, evitar mudanças bruscas e restaurar sensação de segurança.',
        passos: [
          'Contato imediato (24h) para demonstrar comprometimento',
          'Evitar qualquer mudança ou surpresa adicional',
          'Propor ajustes graduais e previsíveis',
          'Reforçar histórico de estabilidade da relação',
          'Oferecer acompanhamento próximo e comunicação frequente'
        ]
      });
    } else if (arquetipo === 'Sensível a Condições') {
      acoes.push({
        prioridade: 'alta',
        titulo: 'Revisão de Condições Comerciais',
        descricao: 'Cedente sensível a preço/condições está insatisfeito. Necessário benchmarking transparente e proposta flexível.',
        passos: [
          'Preparar análise comparativa de mercado (taxas, prazos, condições)',
          'Agendar reunião comercial nas próximas 48-72h',
          'Apresentar estrutura flexível que acomode necessidades',
          'Negociar condições mantendo margens da instituição',
          'Formalizar novo acordo com clareza e transparência'
        ]
      });
    } else if (arquetipo === 'Crítico em Ajuste') {
      acoes.push({
        prioridade: 'urgente',
        titulo: 'Intervenção Estruturada com Escuta Ativa',
        descricao: 'Cedente já em situação crítica requer intervenção imediata com escuta ativa e definição de limites claros.',
        passos: [
          'Reunião urgente (24-48h) com postura de escuta ativa',
          'Mapear todas as frustrações e pontos críticos',
          'Definir limites claros do que é possível ajustar',
          'Criar plano de recuperação com checkpoints semanais',
          'Considerar redução temporária de exposição até estabilização'
        ]
      });
    } else {
      acoes.push({
        prioridade: 'alta',
        titulo: 'Diagnóstico Profundo de Atrito',
        descricao: 'Relacionamento desgastado requer diagnóstico detalhado para identificar causas raízes e implementar correções.',
        passos: [
          'Agendar reunião de alinhamento nas próximas 72h',
          'Realizar diagnóstico detalhado dos pontos de atrito',
          'Priorizar questões por impacto e urgência',
          'Implementar ajustes necessários com cronograma claro',
          'Estabelecer canais de comunicação mais efetivos'
        ]
      });
    }
  }

  // Ação 4: Limite próximo do esgotamento (mas não bloqueado)
  if (percLimite >= 85 && percLimite < 100 && !cedente.limite_bloqueado) {
    acoes.push({
      prioridade: percLimite >= 95 ? 'alta' : 'media',
      titulo: percLimite >= 95 ? 'Prevenir Bloqueio Automático' : 'Monitoramento de Limite',
      descricao: `Limite em ${percLimite.toFixed(0)}% de utilização. ${percLimite >= 95 ? 'Risco de bloqueio automático iminente.' : 'Monitoramento preventivo necessário.'}`,
      passos: percLimite >= 95 ? [
        'Contato urgente com cedente nas próximas 48h',
        'Informar sobre proximidade do limite e risco de bloqueio',
        'Avaliar necessidade de aumento de limite ou redução de exposição',
        'Revisar pipeline de novos títulos',
        'Análise prévia de crédito antes de aceitar novas operações'
      ] : [
        'Follow-up proativo com cedente na próxima semana',
        'Avaliar tendência de crescimento',
        'Verificar necessidade de expansão de limite',
        'Revisar saúde da carteira de sacados',
        'Monitorar evolução semanal do percentual'
      ]
    });
  }

  // Se não tem ações urgentes, adicionar ação preventiva
  if (acoes.length === 0) {
    acoes.push({
      prioridade: 'media',
      titulo: 'Monitoramento Preventivo',
      descricao: 'Embora não haja fatores críticos imediatos, o score de risco justifica acompanhamento próximo.',
      passos: [
        'Revisar métricas semanalmente',
        'Acompanhar evolução de interações críticas',
        'Monitorar saúde dos sacados',
        'Manter comunicação proativa com cedente',
        'Antecipar problemas antes que se tornem críticos'
      ]
    });
  }

  return acoes;
}