import { jsPDF } from 'npm:jspdf@2.5.1';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPos = 20;

    // Função auxiliar para adicionar nova página
    const addPage = () => {
      doc.addPage();
      yPos = 20;
    };

    // Função auxiliar para verificar espaço
    const checkSpace = (needed) => {
      if (yPos + needed > pageHeight - 20) {
        addPage();
      }
    };

    // ==================== PÁGINA 1: CAPA ====================
    // Gradiente de fundo (simulado com retângulos)
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    // Logo Synapse (círculos conectados simulando neurônios)
    const centerX = pageWidth / 2;
    doc.setFillColor(14, 165, 233); // cyan-500
    doc.circle(centerX - 10, 60, 8, 'F');
    doc.circle(centerX + 10, 70, 8, 'F');
    doc.circle(centerX - 10, 90, 8, 'F');
    
    doc.setDrawColor(14, 165, 233);
    doc.setLineWidth(3);
    doc.line(centerX - 10, 60, centerX + 10, 70);
    doc.line(centerX + 10, 70, centerX - 10, 90);

    // Título
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(48);
    doc.setFont(undefined, 'bold');
    doc.text('SYNAPSE CREDIT', centerX, 120, { align: 'center' });

    // Subtítulo
    doc.setFontSize(16);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text('Inteligência Artificial para Gestão de Crédito', centerX, 135, { align: 'center' });

    // Tagline
    doc.setFontSize(14);
    doc.setTextColor(203, 213, 225); // slate-300
    const tagline = 'Transforme dados em decisões. Previna riscos antes que aconteçam.';
    doc.text(tagline, centerX, 155, { align: 'center' });

    // Rodapé
    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text('Mídia Kit • 2025', centerX, pageHeight - 15, { align: 'center' });

    // ==================== PÁGINA 2: O QUE É ====================
    addPage();
    yPos = 30;

    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(28);
    doc.setFont(undefined, 'bold');
    doc.text('O que é o Synapse Credit?', 20, yPos);
    yPos += 15;

    doc.setFontSize(12);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(51, 65, 85);
    
    const introText = [
      'O Synapse Credit é uma plataforma de inteligência artificial desenvolvida para empresas',
      'que precisam gerenciar crédito, relacionamento com clientes e inadimplência de forma',
      'profissional e automatizada.',
      '',
      'Diferente de planilhas e sistemas genéricos, o Synapse foi construído especificamente',
      'para o setor financeiro e de crédito, integrando análise preditiva, monitoramento em',
      'tempo real e automação de processos críticos.'
    ];

    introText.forEach(line => {
      doc.text(line, 20, yPos);
      yPos += 7;
    });

    yPos += 10;

    // Box de destaque
    doc.setFillColor(239, 246, 255); // blue-50
    doc.setDrawColor(59, 130, 246); // blue-500
    doc.setLineWidth(1);
    doc.roundedRect(20, yPos, pageWidth - 40, 35, 3, 3, 'FD');
    
    doc.setFontSize(11);
    doc.setTextColor(30, 58, 138); // blue-900
    doc.setFont(undefined, 'bold');
    doc.text('Para quem é o Synapse Credit?', 25, yPos + 8);
    
    doc.setFont(undefined, 'normal');
    doc.setTextColor(37, 99, 235); // blue-600
    const audience = [
      '• Securitizadoras e empresas de crédito',
      '• Factorings e empresas de antecipação',
      '• Empresas B2B com carteira de recebíveis',
      '• Distribuidores com concessão de crédito a clientes'
    ];
    
    let boxY = yPos + 15;
    audience.forEach(line => {
      doc.text(line, 25, boxY);
      boxY += 6;
    });

    // ==================== PÁGINA 3: PROBLEMA E SOLUÇÃO ====================
    addPage();
    yPos = 30;

    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    // Seção Problema
    doc.setFillColor(254, 242, 242); // red-50
    doc.roundedRect(20, yPos, pageWidth - 40, 80, 3, 3, 'F');
    
    doc.setTextColor(127, 29, 29); // red-900
    doc.setFontSize(20);
    doc.setFont(undefined, 'bold');
    doc.text('O Problema', 25, yPos + 10);
    
    doc.setFontSize(11);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(153, 27, 27); // red-700
    
    const problems = [
      '✗ Descobrir inadimplência tarde demais - quando o prejuízo já aconteceu',
      '✗ Perder tempo com planilhas manuais e dados desorganizados',
      '✗ Não saber quais clientes estão em risco até explodir um problema',
      '✗ Equipes trabalhando de forma reativa, sempre "apagando incêndios"',
      '✗ Falta de visibilidade sobre a saúde real da carteira de crédito'
    ];
    
    let probY = yPos + 22;
    problems.forEach(line => {
      doc.text(line, 25, probY);
      probY += 9;
    });

    yPos += 90;

    // Seção Solução
    doc.setFillColor(240, 253, 244); // green-50
    doc.roundedRect(20, yPos, pageWidth - 40, 80, 3, 3, 'F');
    
    doc.setTextColor(20, 83, 45); // green-900
    doc.setFontSize(20);
    doc.setFont(undefined, 'bold');
    doc.text('A Solução', 25, yPos + 10);
    
    doc.setFontSize(11);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(21, 128, 61); // green-700
    
    const solutions = [
      '✓ Detecção precoce de riscos através de inteligência artificial',
      '✓ Automatização completa da gestão de títulos, cedentes e sacados',
      '✓ Health Score em tempo real para cada cliente e devedor',
      '✓ Alertas inteligentes que sugerem ações antes dos problemas',
      '✓ Dashboard consolidado com toda a saúde da carteira em um só lugar'
    ];
    
    let solY = yPos + 22;
    solutions.forEach(line => {
      doc.text(line, 25, solY);
      solY += 9;
    });

    // ==================== PÁGINA 4: FUNCIONALIDADES PRINCIPAIS ====================
    addPage();
    yPos = 30;

    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(28);
    doc.setFont(undefined, 'bold');
    doc.text('Funcionalidades Principais', 20, yPos);
    yPos += 15;

    const features = [
      {
        title: '1. Health Score Automatizado',
        desc: 'Classificação automática de cedentes e sacados em Saudável, Atenção ou Crítico, com base em mais de 20 indicadores de risco.'
      },
      {
        title: '2. Detecção de Títulos em Atraso',
        desc: 'Sistema identifica automaticamente títulos vencidos e atualiza o status crítico de clientes e devedores em tempo real.'
      },
      {
        title: '3. Bloqueio Automático de Limite',
        desc: 'Quando um cliente atinge 100% do limite ou possui títulos em atraso, o sistema bloqueia automaticamente novas operações.'
      },
      {
        title: '4. War Room - Oportunidades Comerciais',
        desc: 'IA analisa padrões de vencimento e identifica janelas ideais para ofertar antecipação de recebíveis e novas operações.'
      },
      {
        title: '5. Gestão de Interações e Atrito',
        desc: 'Registro estruturado de contatos com clientes, calculando índice de atrito e sinalizando relacionamentos problemáticos.'
      },
      {
        title: '6. Alertas Inteligentes',
        desc: 'Notificações automáticas de risco de churn, oportunidades de expansão, ações operacionais urgentes e decisões de crédito.'
      }
    ];

    features.forEach(feature => {
      checkSpace(25);
      
      doc.setFillColor(241, 245, 249); // slate-100
      doc.roundedRect(20, yPos, pageWidth - 40, 22, 2, 2, 'F');
      
      doc.setFontSize(13);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(30, 41, 59); // slate-800
      doc.text(feature.title, 25, yPos + 7);
      
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(71, 85, 105); // slate-600
      const splitDesc = doc.splitTextToSize(feature.desc, pageWidth - 50);
      doc.text(splitDesc, 25, yPos + 13);
      
      yPos += 27;
    });

    // ==================== PÁGINA 5: MÓDULOS ====================
    addPage();
    yPos = 30;

    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(28);
    doc.setFont(undefined, 'bold');
    doc.text('Módulos do Sistema', 20, yPos);
    yPos += 15;

    const modules = [
      { name: 'Dashboard Principal', desc: 'Visão consolidada com KPIs, gráficos e métricas em tempo real' },
      { name: 'Gestão de Cedentes', desc: 'Cadastro, análise de risco, limite de crédito e monitoramento de originadores' },
      { name: 'Gestão de Sacados', desc: 'Controle de devedores com health score, histórico e análise comportamental' },
      { name: 'Gestão de Títulos', desc: 'Importação em massa, NF-e com IA, status automático e rastreamento completo' },
      { name: 'War Room', desc: 'Inteligência comercial com heatmap temporal de oportunidades' },
      { name: 'Alertas e Ações', desc: 'Notificações automáticas com ações recomendadas por setor' },
      { name: 'Interações', desc: 'Registro de contatos, clima, atrito e qualidade do relacionamento' },
      { name: 'Visitas in Loco', desc: 'Gestão de visitas presenciais com decisões de crédito documentadas' },
      { name: 'Relatórios Financeiros', desc: 'Dashboards executivos, análise de performance e tendências' },
      { name: 'Upload Serasa', desc: 'Integração com análise de crédito externa para enriquecimento de dados' }
    ];

    modules.forEach((module, index) => {
      checkSpace(15);
      
      const boxColor = index % 2 === 0 ? [239, 246, 255] : [243, 244, 246]; // blue-50 ou gray-100
      doc.setFillColor(...boxColor);
      doc.roundedRect(20, yPos, pageWidth - 40, 14, 2, 2, 'F');
      
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(module.name, 25, yPos + 5);
      
      doc.setFontSize(9);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(module.desc, 25, yPos + 10);
      
      yPos += 17;
    });

    // ==================== PÁGINA 6: DIFERENCIAIS ====================
    addPage();
    yPos = 30;

    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(28);
    doc.setFont(undefined, 'bold');
    doc.text('Por que Synapse Credit?', 20, yPos);
    yPos += 15;

    const differentials = [
      {
        icon: '🤖',
        title: 'Inteligência Artificial Real',
        desc: 'Não é apenas software - é IA que aprende padrões, prevê riscos e sugere ações baseadas em dados históricos e comportamentais.'
      },
      {
        icon: '⚡',
        title: 'Automação de Processos Críticos',
        desc: 'Bloqueio de limite, recálculo de health, alertas e status de títulos acontecem automaticamente, sem intervenção manual.'
      },
      {
        icon: '🎯',
        title: 'Focado em Resultados',
        desc: 'Cada funcionalidade foi pensada para reduzir inadimplência, aumentar eficiência e melhorar tomada de decisão.'
      },
      {
        icon: '📊',
        title: 'Visibilidade Total',
        desc: 'Dashboard consolidado mostra a saúde real da carteira em tempo real, com drill-down em cada cliente, devedor e título.'
      },
      {
        icon: '🔐',
        title: 'Segurança e Controle',
        desc: 'Gestão de usuários por setor, permissões granulares, trilha de auditoria completa e dados criptografados.'
      },
      {
        icon: '🚀',
        title: 'Implementação Rápida',
        desc: 'Importação em massa de dados, integração com sistemas existentes e treinamento completo incluído.'
      }
    ];

    differentials.forEach(diff => {
      checkSpace(30);
      
      doc.setFillColor(249, 250, 251); // gray-50
      doc.setDrawColor(209, 213, 219); // gray-300
      doc.setLineWidth(0.5);
      doc.roundedRect(20, yPos, pageWidth - 40, 25, 3, 3, 'FD');
      
      doc.setFontSize(16);
      doc.text(diff.icon, 25, yPos + 8);
      
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(diff.title, 35, yPos + 8);
      
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(71, 85, 105);
      const splitText = doc.splitTextToSize(diff.desc, pageWidth - 55);
      doc.text(splitText, 25, yPos + 14);
      
      yPos += 30;
    });

    // ==================== PÁGINA 7: FLUXO DE TRABALHO ====================
    addPage();
    yPos = 30;

    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(28);
    doc.setFont(undefined, 'bold');
    doc.text('Como o Synapse Funciona', 20, yPos);
    yPos += 15;

    const workflow = [
      {
        step: '1',
        title: 'Entrada de Dados',
        desc: 'Cadastre cedentes, sacados e títulos manualmente ou importe em massa via CSV/Excel. Upload de NF-e com extração automática via IA.'
      },
      {
        step: '2',
        title: 'Processamento Inteligente',
        desc: 'Sistema calcula automaticamente valores em aberto, status de títulos, health scores e índices de atrito.'
      },
      {
        step: '3',
        title: 'Monitoramento em Tempo Real',
        desc: 'Dashboards atualizam a cada 20 segundos. Títulos em atraso disparam alertas críticos e bloqueios automáticos de limite.'
      },
      {
        step: '4',
        title: 'Alertas e Ações',
        desc: 'IA gera alertas automáticos com ações recomendadas por setor: CS, Cobrança, Operacional e Crédito.'
      },
      {
        step: '5',
        title: 'Decisão Baseada em Dados',
        desc: 'Gestores visualizam relatórios consolidados, insights comportamentais e tendências para tomar decisões informadas.'
      }
    ];

    workflow.forEach((item, index) => {
      checkSpace(35);
      
      // Círculo numerado
      const circleColor = [59, 130, 246]; // blue-500
      doc.setFillColor(...circleColor);
      doc.circle(30, yPos + 5, 6, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.text(item.step, 30, yPos + 7, { align: 'center' });
      
      // Box de conteúdo
      doc.setFillColor(239, 246, 255); // blue-50
      doc.roundedRect(40, yPos - 2, pageWidth - 60, 22, 2, 2, 'F');
      
      doc.setTextColor(30, 58, 138); // blue-900
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.text(item.title, 45, yPos + 5);
      
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(37, 99, 235); // blue-600
      const splitText = doc.splitTextToSize(item.desc, pageWidth - 75);
      doc.text(splitText, 45, yPos + 11);
      
      yPos += 30;
    });

    // ==================== PÁGINA 8: CASOS DE USO ====================
    addPage();
    yPos = 30;

    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(28);
    doc.setFont(undefined, 'bold');
    doc.text('Casos de Uso Reais', 20, yPos);
    yPos += 15;

    const useCases = [
      {
        title: 'Securitizadora de Recebíveis',
        scenario: 'Gestão de carteira com 50+ cedentes e 500+ sacados',
        benefits: [
          '• Detecção precoce de sacados problemáticos antes do atraso',
          '• Bloqueio automático de limites quando necessário',
          '• Redução do tempo de análise de crédito em 80%',
          '• Visibilidade completa da saúde da carteira em tempo real'
        ]
      },
      {
        title: 'Factoring Regional',
        scenario: 'Antecipação de duplicatas para PMEs',
        benefits: [
          '• War Room identifica janelas ideais para oferecer antecipação',
          '• Análise automatizada de risco de cada sacado',
          '• Gestão de interações com clientes de forma estruturada',
          '• Alertas de oportunidades de expansão com clientes saudáveis'
        ]
      },
      {
        title: 'Distribuidor B2B',
        scenario: 'Vendas a prazo para rede de revendedores',
        benefits: [
          '• Controle de limite de crédito por cliente automatizado',
          '• Identificação de clientes em risco antes de novos pedidos',
          '• Redução de inadimplência através de ação preventiva',
          '• Dashboard executivo para tomada de decisão estratégica'
        ]
      }
    ];

    useCases.forEach(useCase => {
      checkSpace(45);
      
      doc.setFillColor(249, 250, 251); // gray-50
      doc.setDrawColor(209, 213, 219); // gray-300
      doc.setLineWidth(0.5);
      doc.roundedRect(20, yPos, pageWidth - 40, 40, 3, 3, 'FD');
      
      doc.setFontSize(13);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(useCase.title, 25, yPos + 7);
      
      doc.setFontSize(10);
      doc.setFont(undefined, 'italic');
      doc.setTextColor(100, 116, 139);
      doc.text(useCase.scenario, 25, yPos + 13);
      
      doc.setFont(undefined, 'normal');
      doc.setTextColor(71, 85, 105);
      let benefitY = yPos + 19;
      useCase.benefits.forEach(benefit => {
        doc.text(benefit, 25, benefitY);
        benefitY += 5;
      });
      
      yPos += 45;
    });

    // ==================== PÁGINA 9: CONTATO ====================
    addPage();
    yPos = 30;

    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    // Logo novamente
    doc.setFillColor(14, 165, 233);
    doc.circle(centerX - 10, yPos + 20, 8, 'F');
    doc.circle(centerX + 10, yPos + 30, 8, 'F');
    doc.circle(centerX - 10, yPos + 50, 8, 'F');
    
    doc.setDrawColor(14, 165, 233);
    doc.setLineWidth(3);
    doc.line(centerX - 10, yPos + 20, centerX + 10, yPos + 30);
    doc.line(centerX + 10, yPos + 30, centerX - 10, yPos + 50);

    yPos += 70;

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(32);
    doc.setFont(undefined, 'bold');
    doc.text('Pronto para transformar', centerX, yPos, { align: 'center' });
    yPos += 12;
    doc.text('sua gestão de crédito?', centerX, yPos, { align: 'center' });

    yPos += 25;

    doc.setFontSize(14);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(203, 213, 225);
    doc.text('Entre em contato e agende uma demonstração personalizada', centerX, yPos, { align: 'center' });

    yPos += 30;

    // Box de contato
    doc.setFillColor(30, 41, 59); // slate-800
    doc.roundedRect(40, yPos, pageWidth - 80, 50, 3, 3, 'F');
    
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.setFont(undefined, 'bold');
    doc.text('SYNAPSE CREDIT', centerX, yPos + 12, { align: 'center' });
    
    doc.setFont(undefined, 'normal');
    doc.setTextColor(203, 213, 225);
    doc.text('Website: www.synapsecredit.com.br', centerX, yPos + 22, { align: 'center' });
    doc.text('Email: contato@synapsecredit.com.br', centerX, yPos + 30, { align: 'center' });
    doc.text('WhatsApp: +55 11 99999-9999', centerX, yPos + 38, { align: 'center' });

    yPos += 60;

    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text('Inteligência Artificial • Análise Preditiva • Gestão de Crédito', centerX, yPos, { align: 'center' });

    // Gerar PDF
    const pdfBytes = doc.output('arraybuffer');

    return new Response(pdfBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename=Synapse-Credit-Midia-Kit.pdf'
      }
    });

  } catch (error) {
    console.error('Erro ao gerar mídia kit:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});