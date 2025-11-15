import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  Info
} from "lucide-react";

export default function GuiaMetricas() {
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
            <h1 className="text-4xl font-bold text-slate-900">Guia de Métricas e Nomenclaturas</h1>
            <p className="text-lg text-slate-600 mt-2">
              Entenda como o Synapse Credit funciona e o que cada métrica significa
            </p>
          </div>
        </div>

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
                      <li><strong>Crítico:</strong> Alto atrito, muitos conflitos, sacados problemáticos, alertas recorrentes, piora de crédito</li>
                    </ul>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-slate-700">
                  <p><strong>• Índice de Atrito do Cedente:</strong> Média dos índices de atrito dos sacados (0-10). Quanto maior, mais tensão no relacionamento.</p>
                  <p><strong>• % Sacados Críticos:</strong> Percentual de sacados com problemas graves vinculados ao cedente.</p>
                  <p><strong>• Valor em Aberto:</strong> Soma dos valores de títulos ainda não pagos.</p>
                  <p><strong>• % Limite Utilizado:</strong> Percentual do limite de crédito já comprometido.</p>
                  <p><strong>• Conflitos Totais:</strong> Quantidade de interações marcadas como conflito.</p>
                  <p><strong>• Interações Totais:</strong> Todas as interações registradas (CS, Cobrança, Operacional, Crédito).</p>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-bold text-blue-900 mb-2">Lógica de Classificação de Health:</h4>
                <p className="text-sm text-blue-800 leading-relaxed">
                  O sistema atribui pontos de risco com base em 6 indicadores principais: 
                  Índice de Atrito (peso alto), % Sacados Críticos (peso alto), 
                  Ratio de Conflitos (peso médio), % Títulos Problemáticos (peso médio), 
                  Utilização de Limite (peso baixo) e Arquétipo (ajuste fino). 
                  Um cedente é classificado como <strong>Crítico</strong> se acumular ≥5 pontos críticos, 
                  como <strong>Atenção</strong> se tiver ≥2 pontos de atenção ou ≥1 ponto crítico, 
                  e como <strong>Saudável</strong> nos demais casos.
                </p>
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
                Cada sacado tem títulos a pagar e um histórico de interações.
              </p>
              
              <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                <h4 className="font-bold text-slate-900">Principais Métricas:</h4>
                <div className="space-y-2 text-sm text-slate-700">
                  <p><strong>• Índice de Atrito do Sacado:</strong> Pontuação (0-10) baseada em interações problemáticas, conflitos e comportamento de pagamento.</p>
                  <p><strong>• % Títulos Problemáticos:</strong> Percentual de títulos com dúvidas, conflitos ou atrasos.</p>
                  <p><strong>• Valor em Aberto:</strong> Total devido pelo sacado.</p>
                  <p><strong>• Health:</strong> Herdado do cedente, mas pode ter classificação própria (Crítico/Atenção/Saudável) baseada em métricas individuais.</p>
                  <p><strong>• Engajamento:</strong> Nível de interação (Alto/Médio/Baixo) com a plataforma e com cobranças.</p>
                  <p><strong>• Score Digital:</strong> Percentual de títulos pagos via canais digitais (maior = melhor para automação).</p>
                </div>
              </div>

              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <p className="text-sm text-purple-800">
                  <strong>Impacto:</strong> Sacados críticos elevam o índice de atrito do cedente e podem gerar alertas 
                  de risco para ações de cobrança, renegociação ou revisão de crédito.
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
                  <p><strong>• Data de Emissão / Vencimento:</strong> Datas relevantes para cálculo de atraso.</p>
                  <p><strong>• Status:</strong> Pago, Aberto ou Em Atraso.</p>
                  <p><strong>• Atraso (dias):</strong> Quantidade de dias após o vencimento.</p>
                  <p><strong>• Flags:</strong> Indicadores de dúvida, conflito, cobrança pesada, pagamento em dia/atrasado.</p>
                </div>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-2">
                <p className="text-sm text-green-800">
                  <strong>Títulos a Vencer (próximos 5 dias):</strong> Alertas automáticos são gerados para ações preventivas de cobrança 
                  quando títulos estão próximos do vencimento.
                </p>
                <p className="text-sm text-green-800">
                  <strong>Impacto:</strong> Títulos atrasados e com conflitos alimentam métricas de atrito e health dos sacados e cedentes.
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
                  <p><strong>• Tipos de Interação:</strong> Dúvida, Reclamação, Conflito, Elogio, Reunião, etc. (múltipla escolha).</p>
                  <p><strong>• Clima:</strong> Suave, Neutro, Tenso ou Crítico.</p>
                  <p><strong>• Resultado:</strong> Resolvido, Em acompanhamento, Escalado, Cliente ameaçou encerrar, etc.</p>
                  <p><strong>• Impacto Percebido:</strong> Fortaleceu/prejudicou confiança, senso de justiça, segurança operacional, etc.</p>
                  <p><strong>• Peso de Atrito:</strong> Calculado automaticamente (0-10) com base no clima, tipos e impactos.</p>
                </div>
              </div>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <p className="text-sm text-orange-800">
                  <strong>Impacto:</strong> Interações tensas e críticas elevam o índice de atrito. 
                  Interações positivas não anulam as negativas, mas ajudam a balancear a percepção de relacionamento.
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
                </div>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-800">
                  <strong>Como funcionam:</strong> Os alertas são gerados automaticamente quando métricas cruzam limites críticos 
                  ou padrões são detectados. Cada alerta sugere um tipo de contato (Reunião Executiva, Follow-up, Educativo, etc.) 
                  e uma ação recomendada.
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
                    de relacionamento, crédito e comportamento de pagamento.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-orange-600" />
                    Índice de Atrito
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Pontuação (0-10) que mede a tensão e o desgaste no relacionamento. 
                    Calculado com base em interações problemáticas, conflitos e clima das comunicações.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    Títulos Problemáticos
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Títulos com flags de dúvida de cobrança, conflito ou cobrança pesada. 
                    Indicam potencial problema de relacionamento ou risco de inadimplência.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                    Títulos a Vencer (5 dias)
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Títulos que vencem nos próximos 5 dias. Sistema gera alertas automáticos 
                    para ações preventivas de cobrança.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <Users className="w-5 h-5 text-purple-600" />
                    Sacado Crítico
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Sacado com alto índice de atrito, títulos problemáticos acima de 40%, 
                    ou histórico recorrente de conflitos e atrasos.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-green-600" />
                    Interação
                  </h4>
                  <p className="text-sm text-slate-700 pl-7">
                    Qualquer contato relevante registrado na plataforma (ligação, e-mail, reunião, 
                    feedback, conflito, elogio) entre a empresa e cedentes/sacados.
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
                  <strong>Sinais:</strong> Alto atrito, conflitos frequentes, ameaças de churn, deterioração rápida.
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
                      reuniões e feedbacks. Sistema calcula peso de atrito automaticamente.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-green-600 font-bold text-lg">3</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Cálculo de Métricas</h4>
                    <p className="text-sm text-slate-700">
                      Índices de atrito, % títulos problemáticos, health dos sacados e cedentes 
                      são calculados continuamente com base nos dados acumulados.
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
                      alertas são gerados automaticamente com ações recomendadas.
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
      </div>
    </div>
  );
}