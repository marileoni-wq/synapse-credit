import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Eye, FileImage, Presentation, FileText, Megaphone } from "lucide-react";
import FolderInstitucional from "@/components/marketing/FolderInstitucional";
import FolderBeneficios from "@/components/marketing/FolderBeneficios";
import FolderFuncionalidades from "@/components/marketing/FolderFuncionalidades";
import FolderCases from "@/components/marketing/FolderCases";
import FolderManifesto from "@/components/marketing/FolderManifesto";
import CriativoPlataforma from "@/components/marketing/CriativoPlataforma";
import FolderPlataforma from "@/components/marketing/FolderPlataforma";
import ScreenshotDashboard from "@/components/marketing/screenshots/ScreenshotDashboard";
import ScreenshotCedentes from "@/components/marketing/screenshots/ScreenshotCedentes";
import ScreenshotTitulos from "@/components/marketing/screenshots/ScreenshotTitulos";
import ScreenshotAlertas from "@/components/marketing/screenshots/ScreenshotAlertas";
import ScreenshotWarRoom from "@/components/marketing/screenshots/ScreenshotWarRoom";
import ScreenshotOraculo from "@/components/marketing/screenshots/ScreenshotOraculo";
import ScreenshotUploadNF from "@/components/marketing/screenshots/ScreenshotUploadNF";
import ScreenshotDashboardIA from "@/components/marketing/screenshots/ScreenshotDashboardIA";

const materiais = [
  {
    id: "screenshot-dashboard",
    titulo: "Screenshot: Dashboard Principal",
    descricao: "Dashboard executivo com KPIs e gráficos de performance",
    tipo: "1400x900px",
    icon: FileImage,
    cor: "blue",
    component: ScreenshotDashboard,
  },
  {
    id: "screenshot-dashboard-ia",
    titulo: "Screenshot: Dashboard Analítico IA",
    descricao: "Insights preditivos, tendências e ações recomendadas",
    tipo: "1400x900px",
    icon: FileImage,
    cor: "indigo",
    component: ScreenshotDashboardIA,
  },
  {
    id: "screenshot-cedentes",
    titulo: "Screenshot: Lista de Cedentes",
    descricao: "Gestão completa de cedentes com health score",
    tipo: "1400x900px",
    icon: FileImage,
    cor: "emerald",
    component: ScreenshotCedentes,
  },
  {
    id: "screenshot-titulos",
    titulo: "Screenshot: Gestão de Títulos",
    descricao: "Controle de recebíveis e vencimentos",
    tipo: "1400x900px",
    icon: FileImage,
    cor: "purple",
    component: ScreenshotTitulos,
  },
  {
    id: "screenshot-alertas",
    titulo: "Screenshot: Alertas Inteligentes",
    descricao: "Sistema preditivo de monitoramento",
    tipo: "1400x900px",
    icon: FileImage,
    cor: "red",
    component: ScreenshotAlertas,
  },
  {
    id: "screenshot-warroom",
    titulo: "Screenshot: War Room",
    descricao: "Oportunidades comerciais mapeadas",
    tipo: "1400x900px",
    icon: FileImage,
    cor: "blue",
    component: ScreenshotWarRoom,
  },
  {
    id: "screenshot-oraculo",
    titulo: "Screenshot: Oráculo",
    descricao: "Análise de crédito com IA preditiva",
    tipo: "1400x900px",
    icon: FileImage,
    cor: "slate",
    component: ScreenshotOraculo,
  },
  {
    id: "screenshot-upload-nf",
    titulo: "Screenshot: Upload Inteligente NF-e",
    descricao: "IA extrai dados automaticamente da nota fiscal",
    tipo: "1400x900px",
    icon: FileImage,
    cor: "purple",
    component: ScreenshotUploadNF,
  },
  {
    id: "folder-plataforma",
    titulo: "Folder: Plataforma Completa",
    descricao: "Visão geral de todos os 8 módulos do Synapse Credit em uma página",
    tipo: "Folder A4 (1 página)",
    icon: Presentation,
    cor: "blue",
    component: FolderPlataforma,
  },
  {
    id: "manifesto",
    titulo: "Manifesto: A Crise Silenciosa",
    descricao: "Folder provocativo sobre os problemas reais das securitizadoras - ideal para LinkedIn e WhatsApp",
    tipo: "Folder A4 (4 páginas)",
    icon: Megaphone,
    cor: "slate",
    component: FolderManifesto,
  },
  {
    id: "institucional",
    titulo: "Folder Institucional",
    descricao: "Apresentação completa do Synapse Credit para novos clientes",
    tipo: "Folder A4",
    icon: FileText,
    cor: "blue",
    component: FolderInstitucional,
  },
  {
    id: "beneficios",
    titulo: "Folder de Benefícios",
    descricao: "Destaque os principais benefícios e diferenciais da plataforma",
    tipo: "Folder A4",
    icon: Megaphone,
    cor: "emerald",
    component: FolderBeneficios,
  },
  {
    id: "funcionalidades",
    titulo: "Folder de Funcionalidades",
    descricao: "Detalhamento técnico das funcionalidades do sistema",
    tipo: "Folder A4",
    icon: Presentation,
    cor: "purple",
    component: FolderFuncionalidades,
  },
  {
    id: "cases",
    titulo: "Folder de Cases",
    descricao: "Casos de sucesso e resultados alcançados por clientes",
    tipo: "Folder A4",
    icon: FileImage,
    cor: "amber",
    component: FolderCases,
  },
];

const corStyles = {
  blue: "from-blue-500 to-blue-700",
  emerald: "from-emerald-500 to-emerald-700",
  purple: "from-purple-500 to-purple-700",
  amber: "from-amber-500 to-amber-700",
  slate: "from-slate-700 to-slate-900",
  red: "from-red-500 to-red-700",
  indigo: "from-indigo-500 to-indigo-700",
  cyan: "from-cyan-500 to-cyan-700",
};

export default function BibliotecaMarketing() {
  const [materialSelecionado, setMaterialSelecionado] = useState(null);
  const [baixando, setBaixando] = useState(false);

  const handleDownload = async (material) => {
    setBaixando(true);
    setMaterialSelecionado(material.id);
    
    // Aguardar renderização
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const element = document.getElementById(`folder-${material.id}`);
    if (!element) {
      setBaixando(false);
      return;
    }

    try {
      // Usar canvas nativo para captura
      const { default: html2canvas } = await import('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/+esm');
      
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const link = document.createElement('a');
      link.download = `Synapse_Credit_${material.titulo.replace(/\s+/g, '_')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Erro ao baixar:', error);
      alert('Erro ao gerar imagem. Tente novamente.');
    }
    
    setBaixando(false);
  };

  const handleVisualizar = (materialId) => {
    setMaterialSelecionado(materialSelecionado === materialId ? null : materialId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-600 to-blue-700 flex items-center justify-center shadow-xl shadow-blue-500/20">
              <Megaphone className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Biblioteca de Marketing</h1>
              <p className="text-slate-600 mt-1">Materiais para divulgação do Synapse Credit</p>
            </div>
          </div>
        </div>

        {/* Grid de Materiais */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {materiais.map((material) => (
            <Card key={material.id} className="bg-white/80 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden">
              <div className={`h-2 bg-gradient-to-r ${corStyles[material.cor]}`} />
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${corStyles[material.cor]} flex items-center justify-center flex-shrink-0`}>
                    <material.icon className="w-7 h-7 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-bold text-slate-900 text-lg">{material.titulo}</h3>
                      <Badge variant="outline" className="text-xs">{material.tipo}</Badge>
                    </div>
                    <p className="text-slate-600 text-sm mb-4">{material.descricao}</p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleVisualizar(material.id)}
                        className="flex-1"
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        {materialSelecionado === material.id ? 'Ocultar' : 'Visualizar'}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleDownload(material)}
                        disabled={baixando}
                        className={`flex-1 bg-gradient-to-r ${corStyles[material.cor]} hover:opacity-90`}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        {baixando && materialSelecionado === material.id ? 'Gerando...' : 'Baixar PNG'}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Preview do Material Selecionado */}
        {materialSelecionado && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Pré-visualização</h2>
            <div className="bg-slate-200 p-4 rounded-2xl overflow-auto">
              <div className="flex justify-center">
                {materiais.map((material) => (
                  materialSelecionado === material.id && (
                    <div key={material.id} id={`folder-${material.id}`}>
                      <material.component />
                    </div>
                  )
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}