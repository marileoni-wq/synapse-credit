import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { 
  BookOpen, 
  TrendingUp, 
  Users, 
  FileText, 
  AlertTriangle,
  Building2,
  MessageSquare,
  Target,
  BarChart3,
  CheckCircle,
  Info,
  Lock,
  GraduationCap,
  Play,
  Zap,
  Clock,
  Brain,
  Award,
  Download
} from "lucide-react";

export default function GuiaMetricas() {
  const [downloadingPDF, setDownloadingPDF] = React.useState(false);

  const handleDownloadMidiaKit = async () => {
    try {
      setDownloadingPDF(true);
      const response = await base44.functions.invoke('gerarMidiaKitPDF');
      
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Synapse-Credit-Midia-Kit.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (error) {
      console.error('Erro ao baixar mídia kit:', error);
      alert('Erro ao gerar PDF. Tente novamente.');
    } finally {
      setDownloadingPDF(false);
    }
  };

  return (
    <div className="p-6 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl flex items-center justify-center shadow-lg">
              <BookOpen className="w-10 h-10 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-bold text-slate-900">Central de Conhecimento</h1>
            <p className="text-lg text-slate-600 mt-2">
              Domine o Synapse Credit: Métricas, Conceitos e Treinamento Completo
            </p>
          </div>
          <div className="flex justify-center">
            <Button
              onClick={handleDownloadMidiaKit}
              disabled={downloadingPDF}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
            >
              <Download className="w-4 h-4 mr-2" />
              {downloadingPDF ? 'Gerando PDF...' : 'Baixar Mídia Kit (PDF)'}
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="metricas" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="metricas" className="text-base">
              <Target className="w-4 h-4 mr-2" />
              Métricas e Nomenclaturas
            </TabsTrigger>
            <TabsTrigger value="treinamento" className="text-base">
              <GraduationCap className="w-4 h-4 mr-2" />
              Treinamento Completo
            </TabsTrigger>
          </TabsList>

          {/* Aba 1: Métricas e Nomenclaturas */}
          <TabsContent value="metricas" className="space-y-8">{/* ... conteúdo original abaixo ... */}

        {/* Introdução */}
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-6">
            <div className="flex gap-4">
              <Info className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-blue-900 text-lg mb-2">Como o Synapse funciona</h3>
                <p className="text-blue-800 leading-relaxed">
                  O Synapse Credit lê dados de <strong>Títulos</strong>, <strong>Interações</strong> e <strong>Cadastros</strong> (Cedentes e Sacados) 
                  para gerar métricas de saúde, índices de atrito e arquétipos comportamentais. 
                  Essas informações alimentam o Dashboard e os Alertas, que sugerem ações recomendadas 
                  para CS, Cobrança, Operacional e Crédito.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Seção 1: Modelos Principais */}
        <div className="space-y-6">
          <div className="flex items-center gap-3 border-b-2 border-slate-300 pb-3">
            <BarChart3 className="w-8 h-8 text-slate-700" />
            <h2 className="text-3xl font-bold text-slate-900">Modelos / Tabelas Principais</h2>
          </div>

          {/* Cedentes */}
          <Card className="border-slate-200">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-200">
              <div className="flex items-center gap-3">
                <Building2 className="w-6 h-6 text-blue-600" />
                <CardTitle className="text-xl text-slate-900">Cedentes</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <p className="text-slate-700 leading-relaxed">
                <strong>O que é:</strong> Representa os originadores de crédito (clientes da sua empresa). 
                Cada cedente possui sacados vinculados e emite títulos (notas fiscais).
              </p>
              
              <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                <h4 className="font-bold text-slate-900">Principais Métricas:</h4>
                
                <div className="space-y-2">
                  <div className="flex gap-3">
                    <Badge className="bg-green-100 text-green-800">Saudável</Badge>
                    <Badge className="bg-amber-100 text-amber-800">Atenção</Badge>
                    <Badge className="bg-red-100 text-red-800">Crítico</Badge>
                  </div>
                  
                  <div className="pl-4 space-y-2 text-sm">
                    <p><strong>• Health do Cedente:</strong> Classificação de risco baseada em múltiplos indicadores:</p>
                    <ul className="pl-6 space-y-1 text-slate-600">
                      <li><strong>Saudável:</strong> Baixo atrito, poucos conflitos, bom histórico, sem sinais de deterioração</li>
                      <li><strong>Atenção:</strong> Sinais mistos, atrito moderado, conflitos pontuais, ou dados ainda insuficientes com bandeiras amarelas</li>
                      <li><strong>Crítico:</strong> Alto atrito, muitos conflitos, sacados problemáticos, alertas recorrentes, piora de crédito, ou limite bloqueado</li>
                    </ul>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-slate-700">
                  <p><strong>• Limite de Crédito:</strong> Valor máximo aprovado para operações do cedente.</p>
                  <p><strong>• Limite Bloqueado:</strong> Flag crítica que força status "Crítico" automaticamente. Ativada quando limite atinge 100% de utilização ou por decisão de crédito/risco.</p>
                  <p><strong>• Índice de Atrito do Cedente:</strong> Média dos índices de atrito dos sacados (0-100). Quanto maior, mais tensão no relacionamento.</p>
                  <p><strong>• % Sacados Críticos:</strong> Percentual de sacados com health "Crítico" vinculados ao cedente. Considera a regra de &gt;2 interações críticas.</p>
                  <p><strong>• Valor em Aberto:</strong> Soma dos valores de títulos ainda não pagos (status Aberto ou Em Atraso).</p>
                  <p><strong>• % Limite Utilizado:</strong> Percentual do limite de crédito já comprometido com títulos em aberto.</p>
                  <p><strong>• Conflitos Totais:</strong> Quantidade de interações marcadas como conflito.</p>
                  <p><strong>• Interações Totais:</strong> Todas as interações registradas (CS, Cobrança, Operacional, Crédito).</p>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-bold text-blue-900 mb-2">Lógica de Classificação de Health:</h4>
                
                <div className="space-y-3">
                  <div className="bg-red-100 border border-red-300 rounded p-3">
                    <p className="text-sm text-red-900 font-bold mb-1">🚨 REGRA ABSOLUTA #1: TÍTULO EM ATRASO</p>
                    <p className="text-sm text-red-800">
                      Se o cedente possui <strong>qualquer título com status "Em Atraso"</strong>, 
                      ele é <strong>IMEDIATAMENTE classificado como CRÍTICO</strong>, independente de todas as outras métricas. 
                      O limite do cedente é bloqueado automaticamente.
                    </p>
                  </div>

                  <div className="bg-red-100 border border-red-300 rounded p-3">
                    <p className="text-sm text-red-900 font-bold mb-1">🚨 REGRA ABSOLUTA #2: SACADO CRÍTICO</p>
                    <p className="text-sm text-red-800">
                      Se o cedente possui <strong>qualquer sacado classificado como "Crítico"</strong> 
                      (incluindo sacados com títulos em atraso), 
                      o cedente também é <strong>IMEDIATAMENTE classificado como CRÍTICO</strong>.
                    </p>
                  </div>

                  <div className="bg-amber-100 border border-amber-300 rounded p-3">
                    <p className="text-sm text-amber-900 font-bold mb-1">REGRA ABSOLUTA #3: LIMITE BLOQUEADO</p>
                    <p className="text-sm text-amber-800">
                      Se <code>limite_bloqueado = true</code> OU <code>% limite utilizado ≥ 100%</code>, 
                      o cedente é automaticamente <strong>Crítico</strong>.
                    </p>
                  </div>

                  <p className="text-sm text-blue-800 leading-relaxed">
                    <strong>Demais casos:</strong> O sistema avalia múltiplos indicadores como 
                    Índice de Atrito, % Sacados em Atenção, Conflitos, Títulos Problemáticos, 
                    Utilização de Limite, Arquétipo e Status de Atividade. 
                    A classificação final depende do acúmulo de pontos de risco em cada categoria.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sacados */}
          <Card className="border-slate-200">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-purple-100 border-b border-purple-200">
              <div className="flex items-center gap-3">
                <Users className="w-6 h-6 text-purple-600" />
                <CardTitle className="text-xl text-slate-900">Sacados</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <p className="text-slate-700 leading-relaxed">
                <strong>O que é:</strong> Representa os pagadores (devedores) vinculados a um cedente específico. 
                Cada sacado tem títulos a pagar e um histórico de interações próprio.
              </p>
              
              <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                <h4 className="font-bold text-slate-900">Principais Métricas:</h4>
                <div className="space-y-2 text-sm text-slate-700">
                  <p><strong>• Health do Sacado:</strong> Classificação própria (Saudável/Atenção/Crítico) baseada exclusivamente em métricas individuais do sacado, independente do cedente.</p>
                  <p><strong>• Índice de Atrito do Sacado:</strong> Pontuação (0-100) baseada em interações problemáticas, conflitos, clima das comunicações e peso de atrito acumulado.</p>
                  <p><strong>• % Títulos Problemáticos:</strong> Percentual de títulos com atraso ou pagos com atraso.</p>
                  <p><strong>• % Títulos Conflituosos:</strong> Percentual de títulos com flags de conflito.</p>
                  <p><strong>• % Títulos com Dúvida:</strong> Percentual de títulos com flag de dúvida de cobrança.</p>
                  <p><strong>• Interações por Título:</strong> Média de interações necessárias por título. Quanto maior, mais custoso o relacionamento.</p>
                  <p><strong>• Valor em Aberto:</strong> Total devido pelo sacado (soma de títulos Aberto + Em Atraso).</p>
                  <p><strong>• Engajamento:</strong> Nível de interação (Alto/Médio/Baixo) com a plataforma e com cobranças.</p>
                  <p><strong>• Score Digital:</strong> Percentual de títulos pagos via canais digitais (maior = melhor para automação).</p>
                </div>
              </div>

              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <h4 className="font-bold text-purple-900 mb-2">Lógica de Classificação de Health do Sacado:</h4>
                
                <div className="space-y-3">
                  <div className="bg-red-100 border border-red-300 rounded p-3">
                    <p className="text-sm text-red-900 font-bold mb-1">🚨 REGRA ABSOLUTA #1: TÍTULO EM ATRASO</p>
                    <p className="text-sm text-red-800">
                      Se o sacado possui <strong>qualquer título com status "Em Atraso"</strong>, 
                      ele é <strong>IMEDIATAMENTE classificado como CRÍTICO</strong>, independente de todas as outras métricas.
                      Esta é a prioridade máxima do sistema.
                    </p>
                  </div>

                  <div className="bg-amber-100 border border-amber-300 rounded p-3">
                    <p className="text-sm text-amber-900 font-bold mb-1">REGRA ABSOLUTA #2: INTERAÇÕES CRÍTICAS</p>
                    <p className="text-sm text-amber-800">
                      Se o sacado possui <strong>mais de 2 interações críticas</strong> 
                      (qualquer área, qualquer período), é automaticamente classificado como <strong>Crítico</strong>.
                    </p>
                  </div>

                  <p className="text-sm text-purple-800 leading-relaxed">
                    <strong>Demais casos:</strong> O sistema avalia Índice de Atrito, % Títulos Problemáticos, 
                    % Conflituosos, Interações Críticas Recentes, Interações Positivas, 
                    Engajamento, Interações por Título e % Dúvidas. 
                    A classificação final depende do acúmulo de pontos de risco.
                  </p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-sm text-amber-800">
                  <strong>⚠️ Impacto Crítico no Cedente:</strong> Se <strong>qualquer sacado</strong> é classificado como Crítico 
                  (incluindo por título em atraso), o <strong>cedente também é IMEDIATAMENTE classificado como CRÍTICO</strong>, 
                  e o limite é bloqueado automaticamente. Não há exceções a esta regra.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Títulos */}
          <Card className="border-slate-200">
            <CardHeader className="bg-gradient-to-r from-green-50 to-green-100 border-b border-green-200">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-green-600" />
                <CardTitle className="text-xl text-slate-900">Títulos</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <p className="text-slate-700 leading-relaxed">
                <strong>O que é:</strong> Representa notas fiscais, duplicatas ou outros títulos de cobrança. 
                Cada título está vinculado a um cedente (emissor) e a um sacado (pagador).
              </p>
              
              <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                <h4 className="font-bold text-slate-900">Principais Campos:</h4>
                <div className="space-y-2 text-sm text-slate-700">
                  <p><strong>• Número do Título:</strong> Identificador único (ex.: NF-2025-001234).</p>
                  <p><strong>• Valor Nominal:</strong> Valor a ser pago.</p>
                  <p><strong>• Valor em Aberto:</strong> Calculado automaticamente baseado no status. Se Pago ou Cancelado = R$ 0,00. Se Aberto ou Em Atraso = Valor Nominal.</p>
                  <p><strong>• Data de Emissão / Vencimento:</strong> Datas relevantes para cálculo de atraso.</p>
                  <p><strong>• Status:</strong> Pago, Aberto, Em Atraso ou Cancelado.</p>
                  <p><strong>• Atraso (dias):</strong> Quantidade de dias após o vencimento.</p>
                  <p><strong>• Canal de Pagamento:</strong> Meio utilizado para pagamento (Boleto, Pix, Cartão, etc.).</p>
                  <p><strong>• Flags Automáticas:</strong> dúvida de cobrança, conflito, cobrança pesada, pago em dia, pago com atraso, aberto atrasado.</p>
                </div>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-2">
                <p className="text-sm text-green-800">
                  <strong>Títulos a Vencer (próximos 5 dias):</strong> Alertas automáticos são gerados para ações preventivas de cobrança 
                  quando títulos estão próximos do vencimento.
                </p>
                <div className="bg-red-100 border border-red-300 rounded p-2">
                  <p className="text-sm text-red-900 font-bold">
                    🚨 IMPACTO CRÍTICO: Títulos com status "Em Atraso" tornam sacado e cedente CRÍTICOS imediatamente, 
                    bloqueando o limite do cedente de forma automática.
                  </p>
                </div>
                <p className="text-sm text-green-800">
                  <strong>Impacto Geral:</strong> Títulos com conflitos e flags problemáticas alimentam métricas de atrito. 
                  O sistema recalcula automaticamente valores em aberto e health ao mudar o status de um título.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Interações */}
          <Card className="border-slate-200">
            <CardHeader className="bg-gradient-to-r from-orange-50 to-orange-100 border-b border-orange-200">
              <div className="flex items-center gap-3">
                <MessageSquare className="w-6 h-6 text-orange-600" />
                <CardTitle className="text-xl text-slate-900">Interações</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <p className="text-slate-700 leading-relaxed">
                <strong>O que é:</strong> Registros internos de contatos, ligações, e-mails, reuniões ou eventos relevantes 
                com cedentes e sacados. Cada interação é classificada por área responsável, tipo, clima e resultado.
              </p>
              
              <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                <h4 className="font-bold text-slate-900">Principais Campos:</h4>
                <div className="space-y-2 text-sm text-slate-700">
                  <p><strong>• Área Responsável:</strong> CS, Cobrança, Operacional ou Crédito.</p>
                  <p><strong>• Tipos de Interação:</strong> Dúvida, Reclamação, Conflito, Elogio, Reunião, etc. (múltipla escolha dinâmica por área).</p>
                  <p><strong>• Clima:</strong> Suave, Neutro, Tenso ou Crítico (calculado dinamicamente por área).</p>
                  <p><strong>• Resultado:</strong> Resolvido, Em acompanhamento, Escalado, Cliente ameaçou encerrar, etc. (múltipla escolha dinâmica).</p>
                  <p><strong>• Impacto Percebido:</strong> Fortaleceu/prejudicou confiança, senso de justiça, segurança operacional, etc. (múltipla escolha).</p>
                  <p><strong>• Peso de Atrito:</strong> Calculado automaticamente (0-10) com base no clima, tipos e impactos.</p>
                  <p><strong>• e_critica:</strong> Flag booleana que identifica interações críticas (considera clima, tipos e resultados graves).</p>
                  <p><strong>• e_positiva:</strong> Flag booleana que identifica interações positivas (elogios, resoluções bem-sucedidas).</p>
                </div>
              </div>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <h4 className="font-bold text-orange-900 mb-2">Regra das &gt;2 Interações Críticas:</h4>
                <p className="text-sm text-orange-800 leading-relaxed">
                  <strong>REGRA ABSOLUTA:</strong> Se um sacado acumula <strong>mais de 2 interações com e_critica = true</strong> 
                  (independente da área ou período), ele é automaticamente classificado como <strong>Sacado Crítico</strong>. 
                  Esta regra é prioritária sobre todas as outras métricas de health.
                </p>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-800">
                  <strong>Impacto:</strong> Interações tensas e críticas elevam o índice de atrito dos sacados e cedentes. 
                  Interações positivas ajudam a balancear a percepção de relacionamento, mas não anulam completamente as negativas. 
                  O sistema recalcula automaticamente as métricas ao criar, editar ou excluir uma interação.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Alertas */}
          <Card className="border-slate-200">
            <CardHeader className="bg-gradient-to-r from-red-50 to-red-100 border-b border-red-200">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-6 h-6 text-red-600" />
                <CardTitle className="text-xl text-slate-900">Alertas</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <p className="text-slate-700 leading-relaxed">
                <strong>O que é:</strong> Notificações automáticas geradas pela plataforma baseadas em comportamentos, 
                métricas e padrões que indicam riscos, oportunidades ou tendências.
              </p>
              
              <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                <h4 className="font-bold text-slate-900">Tipos de Alertas:</h4>
                <div className="space-y-3 text-sm">
                  <div className="flex gap-3">
                    <Badge className="bg-red-100 text-red-800">Risco de Churn</Badge>
                    <p className="text-slate-700">Cedente com alto atrito, ameaças de encerramento, ou deterioração rápida.</p>
                  </div>
                  <div className="flex gap-3">
                    <Badge className="bg-blue-100 text-blue-800">Oportunidade de Expansão</Badge>
                    <p className="text-slate-700">Cedente saudável com baixa utilização de limite ou crescimento estruturado.</p>
                  </div>
                  <div className="flex gap-3">
                    <Badge className="bg-amber-100 text-amber-800">Atenção Operacional</Badge>
                    <p className="text-slate-700">Títulos próximos do vencimento, limite quase esgotado, ou sacados em atenção.</p>
                  </div>
                  <div className="flex gap-3">
                    <Badge className="bg-purple-100 text-purple-800">Crítico Crédito</Badge>
                    <p className="text-slate-700">Bloqueio necessário, alto risco de inadimplência, ou decisão de crédito urgente.</p>
                  </div>
                  <div className="flex gap-3">
                    <Badge className="bg-rose-100 text-rose-800">Bloqueio de Limite por Risco</Badge>
                    <p className="text-slate-700">Limite 100% utilizado ou bloqueio manual ativado. Força cedente para status Crítico.</p>
                  </div>
                </div>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-800">
                  <strong>Como funcionam:</strong> Os alertas são gerados automaticamente quando métricas cruzam limites críticos 
                  ou padrões são detectados. Cada alerta sugere um tipo de contato (Reunião Executiva, Follow-up, Educativo, etc.) 
                  e uma ação recomendada específica para cada setor (CS, Cobrança, Operacional, Crédito).
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Seção 2: Nomenclaturas Importantes */}
        <div className="space-y-6">
          <div className="flex items-center gap-3 border-b-2 border-slate-300 pb-3">
            <Target className="w-8 h-8 text-slate-700" />
            <h2 className="text-3xl font-bold text-slate-900">Nomenclaturas Importantes</h2>
          </div>

          <Card className="border-slate-200">
            <CardContent className="p-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    Health / Saúde
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Classificação de risco (Saudável, Atenção, Crítico) baseada em múltiplos indicadores 
                    de relacionamento, crédito e comportamento de pagamento. Sacados e Cedentes têm health separados e independentes.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-orange-600" />
                    Índice de Atrito
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Pontuação (0-100) que mede a tensão e o desgaste no relacionamento. 
                    Calculado com base em interações problemáticas, conflitos, clima das comunicações e peso de atrito acumulado.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    Títulos Problemáticos
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Títulos com atraso ou pagos com atraso. 
                    Indicam potencial problema de relacionamento ou risco de inadimplência.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                    Interação Crítica
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Interação com flag e_critica = true. Considera clima tenso/crítico, conflitos graves, 
                    ameaças de encerramento. Mais de 2 interações críticas = Sacado Crítico automático.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <Users className="w-5 h-5 text-purple-600" />
                    Sacado Crítico
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    <strong>Prioridade #1:</strong> Sacado com qualquer título em atraso. 
                    <strong>Prioridade #2:</strong> &gt;2 interações críticas. 
                    <strong>Demais casos:</strong> Alto índice de atrito + títulos problemáticos + conflitos recorrentes.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <Lock className="w-5 h-5 text-red-600" />
                    Limite Bloqueado
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Flag crítica que força cedente para status "Crítico". 
                    <strong>Ativação automática:</strong> quando o cedente ou qualquer sacado tem título em atraso, 
                    quando limite atinge 100% de utilização, ou manualmente por decisão de crédito/risco.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-green-600" />
                    Peso de Atrito
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Valor (0-10) calculado automaticamente para cada interação baseado em clima, 
                    tipos de interação, resultados e impactos percebidos.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-amber-600" />
                    Valor em Aberto
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Soma dos valores nominais de títulos com status "Aberto" ou "Em Atraso". 
                    Recalculado automaticamente ao mudar status de títulos.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Seção 3: Arquétipos de Relacionamento */}
        <div className="space-y-6">
          <div className="flex items-center gap-3 border-b-2 border-slate-300 pb-3">
            <Building2 className="w-8 h-8 text-slate-700" />
            <h2 className="text-3xl font-bold text-slate-900">Arquétipos de Relacionamento</h2>
          </div>

          <p className="text-slate-700 leading-relaxed">
            Os arquétipos são padrões comportamentais baseados em neurociência e análise de dados. 
            Ajudam a entender o estilo de relacionamento do cedente e sugerem abordagens mais eficazes.
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            <Card className="border-green-200 bg-green-50">
              <CardHeader className="border-b border-green-200">
                <CardTitle className="text-lg text-green-900">Expansão Estruturada</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2">
                <p className="text-sm text-green-800">
                  <strong>Perfil:</strong> Cedente em crescimento consistente, com boa gestão e planejamento.
                </p>
                <p className="text-sm text-green-700">
                  <strong>Sinais:</strong> Aumento gradual de operações, baixo atrito, poucos conflitos, 
                  utilização crescente mas controlada do limite.
                </p>
                <p className="text-sm text-green-700">
                  <strong>Ação Recomendada:</strong> Oferecer aumento de limite, produtos adicionais, 
                  e manter relacionamento consultivo.
                </p>
              </CardContent>
            </Card>

            <Card className="border-blue-200 bg-blue-50">
              <CardHeader className="border-b border-blue-200">
                <CardTitle className="text-lg text-blue-900">Conservador Consistente</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2">
                <p className="text-sm text-blue-800">
                  <strong>Perfil:</strong> Cedente estável, com operação previsível e baixo volume de interações.
                </p>
                <p className="text-sm text-blue-700">
                  <strong>Sinais:</strong> Baixa variação no volume, poucos conflitos, relacionamento neutro.
                </p>
                <p className="text-sm text-blue-700">
                  <strong>Ação Recomendada:</strong> Manter follow-up periódico, mas sem pressão. 
                  Foco em eficiência operacional.
                </p>
              </CardContent>
            </Card>

            <Card className="border-amber-200 bg-amber-50">
              <CardHeader className="border-b border-amber-200">
                <CardTitle className="text-lg text-amber-900">Sensível a Condições</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2">
                <p className="text-sm text-amber-800">
                  <strong>Perfil:</strong> Cedente que reage fortemente a mudanças de mercado, condições ou tratamento.
                </p>
                <p className="text-sm text-amber-700">
                  <strong>Sinais:</strong> Variação no atrito conforme eventos externos, sensibilidade a prazos e taxas.
                </p>
                <p className="text-sm text-amber-700">
                  <strong>Ação Recomendada:</strong> Comunicação proativa em mudanças, transparência total, 
                  e gestão cuidadosa de expectativas.
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-300 bg-slate-50">
              <CardHeader className="border-b border-slate-300">
                <CardTitle className="text-lg text-slate-900">Transacional de Baixo Engajamento</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2">
                <p className="text-sm text-slate-800">
                  <strong>Perfil:</strong> Cedente com poucas interações, relação puramente operacional.
                </p>
                <p className="text-sm text-slate-700">
                  <strong>Sinais:</strong> Baixo volume de contatos, interações majoritariamente transacionais (pagamento, dúvidas básicas).
                </p>
                <p className="text-sm text-slate-700">
                  <strong>Ação Recomendada:</strong> Automação e self-service. Contato apenas quando necessário.
                </p>
              </CardContent>
            </Card>

            <Card className="border-red-200 bg-red-50">
              <CardHeader className="border-b border-red-200">
                <CardTitle className="text-lg text-red-900">Crítico em Ajuste</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2">
                <p className="text-sm text-red-800">
                  <strong>Perfil:</strong> Cedente com problemas sérios de relacionamento, crédito ou operação.
                </p>
                <p className="text-sm text-red-700">
                  <strong>Sinais:</strong> Alto atrito, conflitos frequentes, ameaças de churn, deterioração rápida, limite bloqueado.
                </p>
                <p className="text-sm text-red-700">
                  <strong>Ação Recomendada:</strong> Intervenção imediata, reunião executiva, 
                  plano de recuperação ou decisão de descontinuidade.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Seção 4: Visão Integrada */}
        <div className="space-y-6">
          <div className="flex items-center gap-3 border-b-2 border-slate-300 pb-3">
            <BarChart3 className="w-8 h-8 text-slate-700" />
            <h2 className="text-3xl font-bold text-slate-900">Como as Métricas se Conectam</h2>
          </div>

          <Card className="border-slate-200">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 font-bold text-lg">1</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Entrada de Dados</h4>
                    <p className="text-sm text-slate-700">
                      Títulos são cadastrados (manual, PDF com IA, ou upload em massa). 
                      Cedentes e Sacados são criados ou vinculados automaticamente. 
                      Sistema calcula valor em aberto automaticamente.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-purple-600 font-bold text-lg">2</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Registro de Interações</h4>
                    <p className="text-sm text-slate-700">
                      Equipes (CS, Cobrança, Operacional, Crédito) registram contatos, conflitos, 
                      reuniões e feedbacks. Sistema calcula peso de atrito e flags críticas automaticamente. 
                      Contador de interações críticas por sacado é atualizado em tempo real.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-green-600 font-bold text-lg">3</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Cálculo de Métricas e Health</h4>
                    <p className="text-sm text-slate-700">
                      <strong>Prioridade #1:</strong> Títulos em atraso tornam sacado → CRÍTICO imediatamente. 
                      <strong>Prioridade #2:</strong> Sacado crítico torna cedente → CRÍTICO e bloqueia limite. 
                      <strong>Prioridade #3:</strong> Cedente com título em atraso → CRÍTICO e limite bloqueado. 
                      <strong>Demais casos:</strong> Avaliação por múltiplos indicadores e pontos de risco acumulados.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-amber-600 font-bold text-lg">4</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Geração de Alertas</h4>
                    <p className="text-sm text-slate-700">
                      Quando métricas cruzam limites ou padrões são detectados, 
                      alertas são gerados automaticamente com ações recomendadas por setor. 
                      Alertas de "Bloqueio de Limite por Risco" são criados quando limite atinge 100%.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-red-600 font-bold text-lg">5</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Dashboard e Decisão</h4>
                    <p className="text-sm text-slate-700">
                      Gestores visualizam KPIs, tendências e alertas no Dashboard. 
                      Decisões são tomadas com base em dados consolidados e insights comportamentais. 
                      Sistema mantém consistência ao excluir ou atualizar registros.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-blue-100">
          <CardContent className="p-6 text-center">
            <p className="text-blue-900 font-semibold">
              Dúvidas sobre alguma métrica ou conceito? Entre em contato com o time de CS ou Produto.
            </p>
            <p className="text-sm text-blue-700 mt-2">
              Este guia é atualizado conforme novas funcionalidades são implementadas no Synapse Credit.
            </p>
          </CardContent>
        </Card>
          </TabsContent>

          {/* Aba 2: Treinamento Completo */}
          <TabsContent value="treinamento" className="space-y-8">
            {/* Introdução ao Treinamento */}
            <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-purple-100">
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <GraduationCap className="w-8 h-8 text-purple-600 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-bold text-purple-900 text-xl mb-3">Bem-vindo ao Treinamento Synapse Credit</h3>
                    <p className="text-purple-800 leading-relaxed mb-2">
                      Este treinamento foi desenvolvido para garantir que você aproveite <strong>100% do potencial</strong> da plataforma. 
                      Cada módulo é focado em uma área específica, com exemplos práticos e dicas de uso.
                    </p>
                    <p className="text-purple-700 text-sm">
                      ⏱️ <strong>Duração estimada:</strong> 2-3 horas • 📚 <strong>6 módulos progressivos</strong> • 🎯 <strong>Foco em resultados práticos</strong>
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Módulo 1: Primeiros Passos */}
            <Card className="border-slate-200 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-cyan-50 to-cyan-100 border-b border-cyan-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-cyan-600 rounded-lg flex items-center justify-center">
                    <Play className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-slate-900">Módulo 1: Primeiros Passos e Configuração</CardTitle>
                    <p className="text-sm text-slate-600 mt-1">⏱️ Duração: 20 minutos</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="space-y-4">
                  <div className="bg-cyan-50 border border-cyan-200 rounded-lg p-4">
                    <h4 className="font-bold text-cyan-900 mb-2 flex items-center gap-2">
                      <Info className="w-5 h-5" />
                      1.1 Navegação e Interface
                    </h4>
                    <ul className="space-y-2 text-sm text-slate-700 ml-7">
                      <li><strong>• Sidebar Principal:</strong> Acesse todos os módulos (Cedentes, Sacados, Títulos, War Room, etc.)</li>
                      <li><strong>• Ações Rápidas:</strong> Use os atalhos para cadastrar cedentes, sacados e registrar interações</li>
                      <li><strong>• Dashboard Principal:</strong> Sua visão geral consolidada - comece sempre por aqui</li>
                      <li><strong>• Perfil de Usuário:</strong> No rodapé esquerdo, veja seu nome, setor e botão de logout</li>
                    </ul>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-bold text-blue-900 mb-2 flex items-center gap-2">
                      <BarChart3 className="w-5 h-5" />
                      1.2 Entendendo o Dashboard Principal
                    </h4>
                    <ul className="space-y-2 text-sm text-slate-700 ml-7">
                      <li><strong>• KPIs de Topo:</strong> Total de cedentes, sacados, valor em aberto e distribuição por health</li>
                      <li><strong>• Gráficos Visuais:</strong> Evolução temporal, distribuição de health e títulos a vencer</li>
                      <li><strong>• Alertas Ativos:</strong> Acompanhe notificações críticas e oportunidades</li>
                      <li><strong>• Top Cedentes:</strong> Veja quem está demandando mais atenção</li>
                    </ul>
                  </div>

                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <h4 className="font-bold text-purple-900 mb-2 flex items-center gap-2">
                      <Users className="w-5 h-5" />
                      1.3 Conceitos Fundamentais
                    </h4>
                    <div className="space-y-3 text-sm text-slate-700 ml-7">
                      <div>
                        <p className="font-semibold text-purple-800">Cedente (Originador de Crédito)</p>
                        <p>Cliente da sua empresa que emite títulos. Possui sacados vinculados e limite de crédito.</p>
                      </div>
                      <div>
                        <p className="font-semibold text-purple-800">Sacado (Pagador/Devedor)</p>
                        <p>Empresa ou pessoa que deve pagar os títulos. Vinculado a um cedente específico.</p>
                      </div>
                      <div>
                        <p className="font-semibold text-purple-800">Título (Nota Fiscal/Duplicata)</p>
                        <p>Documento de cobrança com valor, data de vencimento e status de pagamento.</p>
                      </div>
                      <div>
                        <p className="font-semibold text-purple-800">Health Score</p>
                        <p>Classificação de risco: Saudável (verde), Atenção (amarelo) ou Crítico (vermelho).</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h4 className="font-bold text-green-900 mb-2 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Exercício Prático
                    </h4>
                    <p className="text-sm text-slate-700 ml-7">
                      ✅ Faça um tour pela interface: abra cada módulo no menu lateral<br/>
                      ✅ Localize um cedente no Dashboard e clique para ver seus detalhes<br/>
                      ✅ Identifique quantos cedentes críticos você tem atualmente
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Módulo 2: Gestão de Dados */}
            <Card className="border-slate-200 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-emerald-50 to-emerald-100 border-b border-emerald-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center">
                    <FileText className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-slate-900">Módulo 2: Gestão de Dados Essenciais</CardTitle>
                    <p className="text-sm text-slate-600 mt-1">⏱️ Duração: 30 minutos</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                    <h4 className="font-bold text-emerald-900 mb-2">2.1 Cadastro de Cedentes</h4>
                    <div className="space-y-3 text-sm text-slate-700 ml-7">
                      <p><strong>Manual:</strong> Use "Cadastrar Cedente" nas Ações Rápidas ou na página de Cedentes</p>
                      <p><strong>Campos obrigatórios:</strong> Nome, CNPJ, Limite de Crédito, Segmento (Fabricante/Distribuidor/Serviço)</p>
                      <p><strong>Busca automática de dados:</strong> O sistema busca razão social e endereço via API de CNPJ automaticamente</p>
                      <p><strong>Análise de risco:</strong> A IA analisa o CNAE e sugere perfil de risco do setor</p>
                      <p><strong>Em massa:</strong> Use o botão "Upload em Massa" e faça upload de CSV/Excel com múltiplos cedentes</p>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-bold text-blue-900 mb-2">2.2 Cadastro de Sacados</h4>
                    <div className="space-y-3 text-sm text-slate-700 ml-7">
                      <p><strong>Manual:</strong> Na página do Cedente, clique em "Cadastrar Sacado" ou use Ações Rápidas</p>
                      <p><strong>Vinculação obrigatória:</strong> Todo sacado precisa estar vinculado a um cedente</p>
                      <p><strong>Dados importantes:</strong> Nome, CNPJ/CPF, contatos (email e telefones)</p>
                      <p><strong>Análise Serasa:</strong> Faça upload de relatórios Serasa para enriquecer a análise de crédito</p>
                      <p><strong>Dica:</strong> Ao cadastrar títulos, você pode criar sacados automaticamente se ainda não existirem</p>
                    </div>
                  </div>

                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <h4 className="font-bold text-purple-900 mb-2">2.3 Importação e Gestão de Títulos</h4>
                    <div className="space-y-3 text-sm text-slate-700 ml-7">
                      <p><strong>3 formas de cadastrar:</strong></p>
                      <ul className="space-y-2 pl-4">
                        <li>1. <strong>Manual:</strong> Formulário completo com todos os campos</li>
                        <li>2. <strong>Upload em Massa (CSV/Excel):</strong> Importe centenas de títulos de uma vez</li>
                        <li>3. <strong>Upload de NF-e (PDF/XML):</strong> A IA extrai dados automaticamente da nota fiscal</li>
                      </ul>
                      <p><strong>Status automático:</strong> O sistema calcula automaticamente se o título está "Aberto", "Em Atraso", "Pago" ou "Cancelado"</p>
                      <p><strong>Valor em aberto:</strong> Recalculado automaticamente ao mudar o status do título</p>
                      <p><strong>⚠️ Atenção:</strong> Títulos "Em Atraso" tornam sacado e cedente CRÍTICOS automaticamente</p>
                    </div>
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <h4 className="font-bold text-amber-900 mb-2">2.4 Análise de Dados do Serasa</h4>
                    <div className="space-y-2 text-sm text-slate-700 ml-7">
                      <p>Vá em "Upload Serasa" no menu lateral e faça upload dos relatórios de análise de crédito</p>
                      <p>O sistema vincula automaticamente ao cedente ou sacado pelo CNPJ</p>
                      <p>Dados extraídos: Score, protestos, ações judiciais, pendências financeiras, etc.</p>
                      <p>Essas informações enriquecem a análise de risco e são exibidas nos detalhes de cada entidade</p>
                    </div>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h4 className="font-bold text-green-900 mb-2 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Exercício Prático
                    </h4>
                    <p className="text-sm text-slate-700 ml-7">
                      ✅ Cadastre um cedente de teste com todos os campos preenchidos<br/>
                      ✅ Crie um sacado vinculado a esse cedente<br/>
                      ✅ Adicione 3 títulos: um pago, um aberto e um em atraso<br/>
                      ✅ Observe como o health do sacado e cedente muda automaticamente
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Módulo 3: Monitoramento e Health */}
            <Card className="border-slate-200 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-orange-50 to-orange-100 border-b border-orange-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-slate-900">Módulo 3: Monitoramento e Health Score</CardTitle>
                    <p className="text-sm text-slate-600 mt-1">⏱️ Duração: 25 minutos</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="space-y-4">
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                    <h4 className="font-bold text-orange-900 mb-2">3.1 Entendendo o Health Score</h4>
                    <div className="space-y-3 text-sm text-slate-700 ml-7">
                      <div className="flex gap-2 mb-2">
                        <Badge className="bg-emerald-500 text-white">Saudável</Badge>
                        <span>Relacionamento estável, baixo risco, poucas interações problemáticas</span>
                      </div>
                      <div className="flex gap-2 mb-2">
                        <Badge className="bg-amber-500 text-white">Atenção</Badge>
                        <span>Sinais de alerta moderados, requer acompanhamento próximo</span>
                      </div>
                      <div className="flex gap-2 mb-2">
                        <Badge className="bg-rose-500 text-white">Crítico</Badge>
                        <span>Alto risco, problemas graves, ação imediata necessária</span>
                      </div>
                      <p className="mt-3"><strong>Importante:</strong> Sacados e Cedentes têm health scores independentes!</p>
                    </div>
                  </div>

                  <div className="bg-red-100 border-2 border-red-400 rounded-lg p-4">
                    <h4 className="font-bold text-red-900 mb-2 flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5" />
                      3.2 Impacto dos Títulos em Atraso (REGRA ABSOLUTA)
                    </h4>
                    <div className="space-y-2 text-sm text-red-800 ml-7">
                      <p><strong>🚨 PRIORIDADE MÁXIMA:</strong></p>
                      <p>1. Título em atraso → Sacado fica CRÍTICO imediatamente</p>
                      <p>2. Sacado crítico → Cedente fica CRÍTICO imediatamente</p>
                      <p>3. Cedente crítico → Limite bloqueado automaticamente</p>
                      <p className="mt-3 font-semibold">Esta regra não tem exceções e sobrepõe todas as outras métricas!</p>
                      <p>Mesmo que um cedente tenha excelentes métricas em tudo mais, um único título em atraso o torna crítico.</p>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-bold text-blue-900 mb-2">3.3 Detecção Precoce de Riscos</h4>
                    <div className="space-y-3 text-sm text-slate-700 ml-7">
                      <p><strong>Indicadores de alerta antes do atraso:</strong></p>
                      <ul className="space-y-2 pl-4">
                        <li>• Aumento no índice de atrito (múltiplas interações problemáticas)</li>
                        <li>• Mais de 2 interações críticas com um sacado</li>
                        <li>• Percentual crescente de títulos pagos com atraso</li>
                        <li>• Limite de crédito acima de 85% de utilização</li>
                        <li>• Títulos próximos do vencimento (dashboard mostra próximos 5 dias)</li>
                      </ul>
                      <p className="mt-3"><strong>Ação recomendada:</strong> Use o botão "Sincronizar Health" na página de Sacados para atualizar todos os status em tempo real</p>
                    </div>
                  </div>

                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <h4 className="font-bold text-purple-900 mb-2">3.4 Interpretação dos Indicadores</h4>
                    <div className="space-y-2 text-sm text-slate-700 ml-7">
                      <p><strong>Índice de Atrito (0-100):</strong> &lt;30 = Bom | 30-70 = Moderado | &gt;70 = Alto risco</p>
                      <p><strong>% Títulos Problemáticos:</strong> &lt;20% = Aceitável | 20-50% = Atenção | &gt;50% = Crítico</p>
                      <p><strong>% Limite Utilizado:</strong> &lt;70% = Saudável | 70-95% = Atenção | &gt;95% = Risco de bloqueio</p>
                      <p><strong>Sacados Críticos:</strong> Qualquer sacado crítico torna o cedente crítico também</p>
                    </div>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h4 className="font-bold text-green-900 mb-2 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Exercício Prático
                    </h4>
                    <p className="text-sm text-slate-700 ml-7">
                      ✅ Identifique todos os cedentes críticos no Dashboard Principal<br/>
                      ✅ Entre em um cedente crítico e veja qual sacado está causando o status<br/>
                      ✅ Verifique se há títulos em atraso relacionados<br/>
                      ✅ Use "Sincronizar Health" na página de Sacados e observe as mudanças
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Módulo 4: Análise Preditiva */}
            <Card className="border-slate-200 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-rose-50 to-rose-100 border-b border-rose-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-rose-600 rounded-lg flex items-center justify-center">
                    <Brain className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-slate-900">Módulo 4: Análise Preditiva e Oportunidades</CardTitle>
                    <p className="text-sm text-slate-600 mt-1">⏱️ Duração: 30 minutos</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="space-y-4">
                  <div className="bg-rose-50 border border-rose-200 rounded-lg p-4">
                    <h4 className="font-bold text-rose-900 mb-2">4.1 Dashboard Executivo e Relatórios</h4>
                    <div className="space-y-3 text-sm text-slate-700 ml-7">
                      <p><strong>Dashboard Relatorios:</strong> Visão consolidada com KPIs, gráficos e métricas principais</p>
                      <p><strong>Dashboard Executivo:</strong> Análise temporal, distribuição de health e tendências</p>
                      <p><strong>Dashboard Relacionamento:</strong> Foco em interações, atrito e qualidade do relacionamento</p>
                      <p><strong>Relatórios Financeiros:</strong> Análise detalhada de títulos, valores e inadimplência</p>
                      <p><strong>Dica:</strong> Use os filtros por data e cedente para análises específicas</p>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-orange-100 to-orange-200 border border-orange-400 rounded-lg p-4">
                    <h4 className="font-bold text-orange-900 mb-2 flex items-center gap-2">
                      <Target className="w-5 h-5" />
                      4.2 War Room - Oportunidades Comerciais
                    </h4>
                    <div className="space-y-3 text-sm text-slate-800 ml-7">
                      <p><strong>O que é:</strong> Módulo de inteligência comercial que identifica janelas de oportunidade automaticamente</p>
                      <p><strong>Como funciona:</strong> A IA analisa histórico de títulos, padrões de vencimento e projeta momentos ideais para abordagem comercial</p>
                      <p><strong>Heatmap Temporal:</strong> Visualize concentrações de vencimentos por cedente nos próximos 6 meses</p>
                      <p><strong>Painel Tático:</strong> Ao selecionar uma oportunidade, veja detalhes como valor potencial, timing, tipo de operação e justificativa</p>
                      <p><strong>Status das Oportunidades:</strong> Nova → Em análise → Proposta enviada → Contato realizado → Convertida/Arquivada</p>
                      <p><strong>Dica de ouro:</strong> Use o botão "Atualizar Oportunidades" para gerar novas oportunidades baseadas nos dados mais recentes</p>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-bold text-blue-900 mb-2">4.3 Como a IA Gera Insights</h4>
                    <div className="space-y-3 text-sm text-slate-700 ml-7">
                      <p><strong>Análise de padrões:</strong> Sistema identifica comportamentos recorrentes (dias de pagamento, volumes, periodicidade)</p>
                      <p><strong>Projeção futura:</strong> Com base no histórico, projeta quando haverá concentração de vencimentos</p>
                      <p><strong>Contexto comportamental:</strong> Considera health, atrito e qualidade do relacionamento para sugerir timing</p>
                      <p><strong>Insights narrativos:</strong> Para cada oportunidade, gera texto explicativo sobre por que aquele momento é ideal</p>
                      <p><strong>Exemplo prático:</strong> "Cliente X tem 15 títulos vencendo em março, representando R$ 500k. Histórico mostra que ele antecipa operações 30 dias antes. Abordagem ideal: fevereiro."</p>
                    </div>
                  </div>

                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <h4 className="font-bold text-purple-900 mb-2">4.4 Alertas Inteligentes</h4>
                    <div className="space-y-2 text-sm text-slate-700 ml-7">
                      <p><strong>5 tipos principais de alertas:</strong></p>
                      <ul className="space-y-2 pl-4">
                        <li><strong>Risco de Churn:</strong> Cedente com deterioração rápida, ameaças de encerramento</li>
                        <li><strong>Oportunidade de Expansão:</strong> Cedente saudável com potencial para aumentar limite</li>
                        <li><strong>Atenção Operacional:</strong> Títulos próximos do vencimento, limite quase esgotado</li>
                        <li><strong>Crítico Crédito:</strong> Decisão urgente necessária, alto risco de inadimplência</li>
                        <li><strong>Reativação:</strong> Cliente inativo que demonstra sinais de retomada</li>
                      </ul>
                      <p className="mt-3"><strong>Cada alerta sugere:</strong> Tipo de contato, ação recomendada por setor (CS, Cobrança, Crédito, Operacional)</p>
                    </div>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h4 className="font-bold text-green-900 mb-2 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Exercício Prático
                    </h4>
                    <p className="text-sm text-slate-700 ml-7">
                      ✅ Acesse o War Room e clique em "Atualizar Oportunidades"<br/>
                      ✅ Identifique a oportunidade de maior valor nos próximos 30 dias<br/>
                      ✅ Leia o insight gerado pela IA e entenda o timing sugerido<br/>
                      ✅ Vá em "Alertas" e revise os 3 alertas de maior prioridade
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Módulo 5: Ações e Comunicação */}
            <Card className="border-slate-200 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-indigo-50 to-indigo-100 border-b border-indigo-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-slate-900">Módulo 5: Ações e Comunicação</CardTitle>
                    <p className="text-sm text-slate-600 mt-1">⏱️ Duração: 25 minutos</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="space-y-4">
                  <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                    <h4 className="font-bold text-indigo-900 mb-2">5.1 Registro de Interações</h4>
                    <div className="space-y-3 text-sm text-slate-700 ml-7">
                      <p><strong>Por que registrar:</strong> Cada interação alimenta o cálculo de atrito, health e gera insights comportamentais</p>
                      <p><strong>4 áreas responsáveis:</strong> CS, Cobrança, Operacional, Crédito (cada uma com tipos de interação específicos)</p>
                      <p><strong>Campos dinâmicos:</strong> Tipos de interação, clima, resultados e impactos mudam conforme a área selecionada</p>
                      <p><strong>Clima:</strong> Suave, Neutro, Tenso ou Crítico (calculado automaticamente mas editável)</p>
                      <p><strong>Peso de atrito:</strong> Sistema calcula automaticamente baseado em clima, tipos e impactos</p>
                      <p><strong>⚠️ Regra importante:</strong> Mais de 2 interações críticas = Sacado crítico automático</p>
                      <p><strong>Dica:</strong> Seja específico nas observações - isso ajuda a IA a gerar insights mais precisos</p>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-bold text-blue-900 mb-2">5.2 Gestão de Alertas</h4>
                    <div className="space-y-2 text-sm text-slate-700 ml-7">
                      <p><strong>Fluxo de trabalho:</strong></p>
                      <ol className="space-y-2 pl-4">
                        <li>1. Alerta é gerado automaticamente pelo sistema</li>
                        <li>2. Visualize detalhes: descrição, prioridade, cedente/sacado relacionado, ação sugerida</li>
                        <li>3. Mude status para "Em Andamento" ao começar a tratar</li>
                        <li>4. Execute a ação recomendada e registre observações</li>
                        <li>5. Marque como "Resolvido" ou "Arquivado" quando concluir</li>
                      </ol>
                      <p className="mt-3"><strong>Priorização:</strong> Foque primeiro em alertas "Alta" prioridade e tipo "Crítico Crédito"</p>
                    </div>
                  </div>

                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <h4 className="font-bold text-purple-900 mb-2">5.3 Gestão de Tarefas</h4>
                    <div className="space-y-2 text-sm text-slate-700 ml-7">
                      <p>Crie tarefas vinculadas a cedentes, sacados ou gerais para organizar o trabalho da equipe</p>
                      <p><strong>Campos principais:</strong> Título, descrição, responsável, prioridade, data de vencimento, setor</p>
                      <p><strong>Status:</strong> Pendente → Em Andamento → Concluída/Cancelada</p>
                      <p><strong>Visualização:</strong> Na página de detalhes de cada entidade, você vê todas as tarefas relacionadas</p>
                      <p><strong>Dica:</strong> Use tarefas para garantir follow-up de ações críticas sugeridas pelos alertas</p>
                    </div>
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <h4 className="font-bold text-amber-900 mb-2">5.4 Visitas in Loco</h4>
                    <div className="space-y-2 text-sm text-slate-700 ml-7">
                      <p><strong>Quando usar:</strong> Para casos críticos que exigem intervenção presencial</p>
                      <p><strong>Fluxo:</strong> Agendar → Realizar → Registrar parecer → Decisão de crédito</p>
                      <p><strong>Decisões possíveis:</strong> Continuar sem alteração, Aumentar limite, Reduzir limite, Suspender operações, Encerrar relacionamento</p>
                      <p><strong>Upload de evidências:</strong> Fotos, documentos e relatórios podem ser anexados à visita</p>
                      <p><strong>Impacto:</strong> Visitas influenciam diretamente decisões de limite e health do cedente</p>
                    </div>
                  </div>

                  <div className="bg-rose-50 border border-rose-200 rounded-lg p-4">
                    <h4 className="font-bold text-rose-900 mb-2">5.5 Notas e Documentos</h4>
                    <div className="space-y-2 text-sm text-slate-700 ml-7">
                      <p><strong>Notas:</strong> Comentários e observações sobre cedentes ou sacados, com controle de visibilidade por setor</p>
                      <p><strong>Documentos:</strong> Upload de contratos, certidões, balanços, comprovantes, NF-es, fotos, etc.</p>
                      <p><strong>Organização:</strong> Arquivos são categorizados automaticamente e vinculados à entidade</p>
                      <p><strong>Busca:</strong> Use tags para facilitar a localização de documentos importantes</p>
                    </div>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h4 className="font-bold text-green-900 mb-2 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Exercício Prático
                    </h4>
                    <p className="text-sm text-slate-700 ml-7">
                      ✅ Registre uma interação de teste (CS ou Cobrança) com um cedente<br/>
                      ✅ Crie uma tarefa vinculada a um sacado crítico<br/>
                      ✅ Adicione uma nota em um cedente com visibilidade restrita<br/>
                      ✅ Revise a timeline de interações de um cedente crítico
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Módulo 6: Otimização */}
            <Card className="border-slate-200 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-violet-50 to-violet-100 border-b border-violet-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-violet-600 rounded-lg flex items-center justify-center">
                    <Zap className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-slate-900">Módulo 6: Otimização e Melhoria Contínua</CardTitle>
                    <p className="text-sm text-slate-600 mt-1">⏱️ Duração: 20 minutos</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="space-y-4">
                  <div className="bg-violet-50 border border-violet-200 rounded-lg p-4">
                    <h4 className="font-bold text-violet-900 mb-2">6.1 Sincronização de Health</h4>
                    <div className="space-y-3 text-sm text-slate-700 ml-7">
                      <p><strong>O que faz:</strong> Recalcula todos os health scores, valores em aberto e métricas de risco</p>
                      <p><strong>Quando usar:</strong></p>
                      <ul className="space-y-1 pl-4">
                        <li>• Após importação em massa de títulos</li>
                        <li>• Quando suspeitar de dados desatualizados</li>
                        <li>• Após mudanças manuais em múltiplos registros</li>
                        <li>• Uma vez por dia para garantir consistência</li>
                      </ul>
                      <p><strong>Como usar:</strong> Na página de Sacados, clique em "Sincronizar Health" - o processo é automático</p>
                      <p><strong>Tempo:</strong> Pode levar alguns minutos dependendo do volume de dados</p>
                      <p><strong>⚠️ Importante:</strong> A página recarregará automaticamente ao finalizar</p>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-bold text-blue-900 mb-2">6.2 Boas Práticas para Manter Dados Atualizados</h4>
                    <div className="space-y-2 text-sm text-slate-700 ml-7">
                      <p><strong>✅ Diariamente:</strong></p>
                      <ul className="space-y-1 pl-4">
                        <li>• Atualize status de títulos pagos</li>
                        <li>• Registre interações do dia</li>
                        <li>• Revise alertas de alta prioridade</li>
                      </ul>
                      <p className="mt-2"><strong>✅ Semanalmente:</strong></p>
                      <ul className="space-y-1 pl-4">
                        <li>• Execute "Sincronizar Health"</li>
                        <li>• Revise cedentes críticos e ações tomadas</li>
                        <li>• Atualize observações em sacados com mudanças comportamentais</li>
                      </ul>
                      <p className="mt-2"><strong>✅ Mensalmente:</strong></p>
                      <ul className="space-y-1 pl-4">
                        <li>• Analise relatórios completos</li>
                        <li>• Revise limites de crédito</li>
                        <li>• Faça upload de dados Serasa atualizados</li>
                        <li>• Atualize oportunidades comerciais no War Room</li>
                      </ul>
                    </div>
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                    <h4 className="font-bold text-emerald-900 mb-2">6.3 Atalhos e Dicas de Produtividade</h4>
                    <div className="space-y-2 text-sm text-slate-700 ml-7">
                      <p><strong>⚡ Use Ações Rápidas:</strong> Sidebar tem atalhos para cadastros e registro de interações</p>
                      <p><strong>🎯 Filtros inteligentes:</strong> Todos os módulos têm busca e filtros por health, status, período</p>
                      <p><strong>📊 Cartões clicáveis:</strong> Clique em cedentes, sacados ou títulos para ver detalhes completos</p>
                      <p><strong>🔄 Atualização automática:</strong> Dashboards se atualizam sozinhos a cada 20 segundos</p>
                      <p><strong>📱 Design responsivo:</strong> Use em desktop, tablet ou celular sem perder funcionalidades</p>
                      <p><strong>💾 Salvamento automático:</strong> Formulários são salvos automaticamente - sem risco de perder dados</p>
                    </div>
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <h4 className="font-bold text-amber-900 mb-2">6.4 Interpretação de Relatórios</h4>
                    <div className="space-y-2 text-sm text-slate-700 ml-7">
                      <p><strong>Dashboard Consolidado:</strong> Visão macro da carteira - use para reuniões executivas</p>
                      <p><strong>Performance:</strong> Análise de eficiência por área (CS, Cobrança, etc.) - identifique gargalos</p>
                      <p><strong>Saúde da Carteira:</strong> Evolução de health ao longo do tempo - tendências de melhora ou piora</p>
                      <p><strong>Tendências de Crédito:</strong> Previsões de inadimplência e oportunidades de expansão</p>
                      <p><strong>Comunicação Interna:</strong> Volume e qualidade de interações por equipe</p>
                      <p><strong>Dica:</strong> Compare períodos (mês atual vs anterior) para identificar mudanças significativas</p>
                    </div>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h4 className="font-bold text-green-900 mb-2 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Exercício Prático Final
                    </h4>
                    <p className="text-sm text-slate-700 ml-7">
                      ✅ Execute "Sincronizar Health" e aguarde a conclusão<br/>
                      ✅ Acesse o Dashboard Consolidado e exporte um relatório<br/>
                      ✅ Identifique o cedente com maior crescimento no último mês<br/>
                      ✅ Crie um checklist pessoal de rotinas diárias/semanais
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Certificação e Próximos Passos */}
            <Card className="border-green-300 bg-gradient-to-r from-green-50 to-emerald-100 shadow-xl">
              <CardContent className="p-8 text-center space-y-4">
                <div className="flex justify-center mb-4">
                  <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center shadow-lg">
                    <Award className="w-12 h-12 text-white" />
                  </div>
                </div>
                <h3 className="text-3xl font-bold text-green-900">Parabéns! 🎉</h3>
                <p className="text-lg text-green-800">
                  Você completou o Treinamento Synapse Credit e agora está preparado para aproveitar 100% da plataforma!
                </p>
                <div className="bg-white rounded-lg p-6 mt-6 space-y-3 text-left">
                  <h4 className="font-bold text-slate-900 text-lg mb-3 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-green-600" />
                    Próximos Passos
                  </h4>
                  <ul className="space-y-2 text-sm text-slate-700">
                    <li>✅ Aplique os conhecimentos no dia a dia operacional</li>
                    <li>✅ Estabeleça rotinas de sincronização e revisão</li>
                    <li>✅ Compartilhe este treinamento com sua equipe</li>
                    <li>✅ Use a aba "Métricas e Nomenclaturas" como referência rápida</li>
                    <li>✅ Explore funcionalidades avançadas conforme ganhar experiência</li>
                    <li>✅ Entre em contato com CS ou Produto para dúvidas específicas</li>
                  </ul>
                </div>
                <p className="text-sm text-green-700 mt-4">
                  Este treinamento é atualizado conforme novas funcionalidades são implementadas. Revise periodicamente!
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}