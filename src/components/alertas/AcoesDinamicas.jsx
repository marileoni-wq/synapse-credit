import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Target, 
  CheckCircle, 
  Phone, 
  Mail, 
  Calendar, 
  FileText,
  AlertTriangle,
  TrendingUp,
  Shield
} from 'lucide-react';

// Matriz de ações por: Arquétipo + Situação Crédito + Situação Relacionamento + Setor
const ACOES_MATRIX = {
  'Expansão Estruturada': {
    'saudavel_engajado_CS': [
      {
        acao: 'Propor reunião executiva para apresentar plano de expansão estruturado',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Média',
        principio: 'Reciprocidade - reforçar histórico de entregas bem-sucedidas',
        icon: Calendar,
      },
      {
        acao: 'Preparar proposta com metas trimestrais, KPIs claros e checkpoints previsíveis',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Média',
        principio: 'Consistência - alinhar expansão com padrões anteriores',
        icon: FileText,
      },
    ],
    'saudavel_engajado_Crédito': [
      {
        acao: 'Revisar limites com base em capacidade demonstrada e propor aumento gradual',
        setor: 'Crédito',
        impacto: 'Alto',
        urgencia: 'Média',
        principio: 'Autoridade - usar dados e histórico como base',
        icon: TrendingUp,
      },
    ],
    'critico_atrito_CS': [
      {
        acao: 'Reunião de diagnóstico para entender desvio do padrão histórico',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Alta',
        principio: 'Escuta ativa - validar preocupações antes de propor soluções',
        icon: Phone,
      },
      {
        acao: 'Co-criar plano de ajuste com dados objetivos sobre pontos de atrito',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Alta',
        principio: 'Locus de controle - devolver agência ao cliente',
        icon: FileText,
      },
    ],
    'critico_atrito_Crédito': [
      {
        acao: 'Congelar novos desembolsos até estabilização do relacionamento',
        setor: 'Crédito',
        impacto: 'Alto',
        urgencia: 'Imediata',
        principio: 'Segurança - priorizar proteção da carteira',
        icon: Shield,
      },
    ],
  },
  'Conservador Consistente': {
    'saudavel_engajado_CS': [
      {
        acao: 'Abordagem gradual: propor aumento modesto com condições estáveis',
        setor: 'CS',
        impacto: 'Médio',
        urgencia: 'Baixa',
        principio: 'Aversão à perda - enfatizar segurança e continuidade',
        icon: TrendingUp,
      },
      {
        acao: 'Manter cadência trimestral de reuniões operacionais focadas em estabilidade',
        setor: 'CS',
        impacto: 'Médio',
        urgencia: 'Baixa',
        principio: 'Previsibilidade - reforçar padrão de relacionamento',
        icon: Calendar,
      },
    ],
    'critico_atrito_CS': [
      {
        acao: 'Contato imediato para demonstrar comprometimento com estabilidade',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Alta',
        principio: 'Segurança - reduzir sensação de ameaça',
        icon: Phone,
      },
      {
        acao: 'Propor ajustes graduais que restaurem previsibilidade (evitar mudanças bruscas)',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Alta',
        principio: 'Aversão à perda - proteger o que já funciona',
        icon: FileText,
      },
    ],
  },
  'Sensível a Condições': {
    'saudavel_engajado_CS': [
      {
        acao: 'Apresentar proposta com benefícios escalonados por volume e vantagens claras',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Média',
        principio: 'Ancoragem - apresentar referências de valor',
        icon: FileText,
      },
      {
        acao: 'Mostrar cases similares e benchmarking de mercado',
        setor: 'CS',
        impacto: 'Médio',
        urgencia: 'Média',
        principio: 'Prova social - evidenciar sucesso de outros',
        icon: Target,
      },
    ],
    'critico_atrito_CS': [
      {
        acao: 'Reunião estruturada para alinhar política de preço e reforçar valor agregado',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Alta',
        principio: 'Justiça percebida - criar sensação de tratamento justo',
        icon: Phone,
      },
      {
        acao: 'Propor estrutura flexível que acomode necessidades sem comprometer margens',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Alta',
        principio: 'Reciprocidade condicional - oferecer em troca de contrapartidas',
        icon: FileText,
      },
    ],
  },
  'Transacional de Baixo Engajamento': {
    'saudavel_engajado_Operacional': [
      {
        acao: 'Automatizar processos para reduzir fricção e necessidade de contato',
        setor: 'Operacional',
        impacto: 'Médio',
        urgencia: 'Baixa',
        principio: 'Economia de esforço - simplificar ao máximo',
        icon: Target,
      },
    ],
    'critico_atrito_Operacional': [
      {
        acao: 'Identificar e corrigir falhas operacionais que estão gerando fricção desnecessária',
        setor: 'Operacional',
        impacto: 'Alto',
        urgencia: 'Alta',
        principio: 'Funcionalidade - entregar valor sem "enfeites"',
        icon: AlertTriangle,
      },
    ],
  },
  'Crítico em Ajuste': {
    'critico_atrito_CS': [
      {
        acao: 'Encontro de alinhamento formal com escuta ativa das dores',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Imediata',
        principio: 'Escuta ativa - validar preocupações',
        icon: Phone,
      },
      {
        acao: 'Definir limites claros e plano de ajuste operacional',
        setor: 'CS',
        impacto: 'Alto',
        urgencia: 'Imediata',
        principio: 'Locus de controle - devolver agência',
        icon: FileText,
      },
    ],
    'critico_atrito_Crédito': [
      {
        acao: 'Revisar exposição e considerar redução temporária',
        setor: 'Crédito',
        impacto: 'Alto',
        urgencia: 'Imediata',
        principio: 'Segurança - priorizar proteção',
        icon: Shield,
      },
      {
        acao: 'Estabelecer checkpoints semanais até normalização',
        setor: 'Crédito',
        impacto: 'Alto',
        urgencia: 'Imediata',
        principio: 'Pequenas vitórias - criar marcos de progresso',
        icon: Calendar,
      },
    ],
    'critico_atrito_Cobrança': [
      {
        acao: 'Intensificar acompanhamento com negociação estruturada de pagamento',
        setor: 'Cobrança',
        impacto: 'Alto',
        urgencia: 'Imediata',
        principio: 'Justiça percebida - equilíbrio entre exigências e apoio',
        icon: Phone,
      },
    ],
  },
};

export default function AcoesDinamicas({ cedenteId, setorUsuario }) {
  const { data: cedente } = useQuery({
    queryKey: ['cedente', cedenteId],
    queryFn: async () => {
      const cedentes = await base44.entities.Cedente.list();
      return cedentes.find(c => c.id === cedenteId);
    },
    enabled: !!cedenteId,
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes', cedenteId],
    queryFn: () => base44.entities.Interacao.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId,
  });

  if (!cedente) return null;

  // Determinar situação
  const situacaoCredito = cedente.health_cedente === 'Saudável' ? 'saudavel' : 'critico';
  const interacoesCriticas = interacoes.filter(i => i.e_critica).length;
  const situacaoRelacionamento = interacoesCriticas > 2 || cedente.media_indice_atrito > 60 
    ? 'atrito' 
    : 'engajado';

  const arquetipo = cedente.arquetipo_sugerido || 'Conservador Consistente';
  const chave = `${situacaoCredito}_${situacaoRelacionamento}_${setorUsuario}`;

  const acoesPorArquetipo = ACOES_MATRIX[arquetipo] || {};
  const acoesRecomendadas = acoesPorArquetipo[chave] || [];

  // Ações genéricas se não houver específicas
  const acoesGenericas = acoesRecomendadas.length === 0 ? [
    {
      acao: 'Agendar reunião de alinhamento para entender contexto atual',
      setor: setorUsuario,
      impacto: 'Médio',
      urgencia: 'Média',
      principio: 'Comunicação aberta',
      icon: Calendar,
    }
  ] : [];

  const todasAcoes = [...acoesRecomendadas, ...acoesGenericas];

  // Verificar bloqueios de crédito
  const temBloqueioCredito = cedente.health_cedente === 'Crítico' && 
                            cedente.percentual_sacados_criticos > 30;

  return (
    <Card className="bg-gradient-to-br from-purple-50 to-indigo-50 border-purple-200">
      <CardHeader className="border-b border-purple-100 pb-4">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-purple-700" />
          <CardTitle className="text-lg font-bold text-purple-900">
            Ações Recomendadas para {setorUsuario}
          </CardTitle>
        </div>
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <Badge variant="outline" className="text-purple-700">
            Arquétipo: {arquetipo}
          </Badge>
          <Badge className={
            situacaoCredito === 'saudavel' 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }>
            Crédito: {situacaoCredito === 'saudavel' ? 'Saudável' : 'Crítico'}
          </Badge>
          <Badge className={
            situacaoRelacionamento === 'engajado' 
              ? 'bg-blue-100 text-blue-800' 
              : 'bg-amber-100 text-amber-800'
          }>
            Relacionamento: {situacaoRelacionamento === 'engajado' ? 'Engajado' : 'Em Atrito'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-5 space-y-4">
        {temBloqueioCredito && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <div className="flex items-start gap-2">
              <Shield className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-red-900 text-sm mb-1">
                  Atenção: Situação de Crédito Crítica
                </p>
                <p className="text-xs text-red-700">
                  Não recomendado ações de expansão comercial neste momento. 
                  Priorizar ações de monitoramento, ajuste e proteção da carteira.
                </p>
              </div>
            </div>
          </div>
        )}

        {todasAcoes.map((acao, idx) => {
          const Icon = acao.icon;
          const urgenciaColor = 
            acao.urgencia === 'Imediata' ? 'red' :
            acao.urgencia === 'Alta' ? 'amber' : 'blue';

          return (
            <div key={idx} className="bg-white rounded-lg p-4 border border-purple-200 hover:shadow-md transition-all duration-200">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-purple-100 rounded-lg flex-shrink-0">
                  <Icon className="w-5 h-5 text-purple-700" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-slate-900 leading-relaxed">
                      {acao.acao}
                    </p>
                    <div className="flex gap-1.5 flex-shrink-0">
                      <Badge className={`bg-${urgenciaColor}-100 text-${urgenciaColor}-800 text-xs`}>
                        {acao.urgencia}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        Impacto: {acao.impacto}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 bg-slate-50 rounded p-2 border border-slate-200">
                    <span className="font-semibold">Princípio:</span> {acao.principio}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {acoesRecomendadas.length === 0 && acoesGenericas.length === 0 && (
          <div className="text-center py-8 text-slate-400">
            Nenhuma ação específica disponível para este contexto
          </div>
        )}
      </CardContent>
    </Card>
  );
}