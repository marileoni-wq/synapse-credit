import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Download, FileText, FileSpreadsheet } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

export default function ExportacaoRelatorios({ titulos, metricas, filtros }) {
  const [exportando, setExportando] = useState(false);

  const exportarCSV = () => {
    setExportando(true);
    try {
      const headers = ['Número', 'Cedente', 'Sacado', 'Vencimento', 'Valor (R$)', 'Status'];
      const rows = titulos.map(t => [
        t.numero_titulo,
        t.cedente_nome,
        t.sacado_nome,
        format(parseISO(t.data_vencimento), 'dd/MM/yyyy', { locale: ptBR }),
        (t.valor_nominal || 0).toFixed(2),
        t.status
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `relatorio_financeiro_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();

      toast.success('Relatório CSV exportado com sucesso!');
    } catch (error) {
      toast.error('Erro ao exportar CSV');
    } finally {
      setExportando(false);
    }
  };

  const exportarPDF = () => {
    setExportando(true);
    try {
      const pdfContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Relatório Financeiro</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 40px; color: #1e293b; }
    h1 { color: #0f172a; border-bottom: 3px solid #3b82f6; padding-bottom: 10px; }
    .header { margin-bottom: 30px; }
    .filtros { background: #f1f5f9; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
    .filtros p { margin: 5px 0; font-size: 14px; }
    .metricas { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 30px; }
    .metrica { background: #f8fafc; padding: 15px; border-radius: 8px; border-left: 4px solid #3b82f6; }
    .metrica-label { font-size: 12px; color: #64748b; font-weight: 600; }
    .metrica-valor { font-size: 24px; font-weight: bold; color: #0f172a; margin: 5px 0; }
    .metrica-sub { font-size: 11px; color: #64748b; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { background: #f1f5f9; padding: 12px; text-align: left; font-weight: 600; border-bottom: 2px solid #cbd5e1; }
    td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
    tr:hover { background: #f8fafc; }
    .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #64748b; }
    @media print {
      body { padding: 20px; }
      @page { margin: 1cm; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>📊 Relatório Financeiro - Synapse Credit</h1>
    <p style="color: #64748b;">Gerado em: ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</p>
  </div>

  <div class="filtros">
    <h3 style="margin-top: 0;">Filtros Aplicados</h3>
    <p><strong>Período:</strong> ${filtros.dataInicio ? format(parseISO(filtros.dataInicio), 'dd/MM/yyyy', { locale: ptBR }) : 'Não especificado'} até ${filtros.dataFim ? format(parseISO(filtros.dataFim), 'dd/MM/yyyy', { locale: ptBR }) : 'Não especificado'}</p>
    <p><strong>Cedente:</strong> ${filtros.cedente}</p>
    <p><strong>Sacado:</strong> ${filtros.sacado}</p>
    <p><strong>Status:</strong> ${filtros.status}</p>
  </div>

  <h3>Métricas Consolidadas</h3>
  <div class="metricas">
    <div class="metrica">
      <div class="metrica-label">VALOR TOTAL</div>
      <div class="metrica-valor">R$ ${(metricas.valorTotal / 1000000).toFixed(2)}M</div>
      <div class="metrica-sub">${metricas.totalTitulos} títulos</div>
    </div>
    <div class="metrica">
      <div class="metrica-label">VALOR EM ABERTO</div>
      <div class="metrica-valor">R$ ${(metricas.valorAberto / 1000000).toFixed(2)}M</div>
      <div class="metrica-sub">${((metricas.valorAberto / metricas.valorTotal) * 100 || 0).toFixed(1)}% do total</div>
    </div>
    <div class="metrica">
      <div class="metrica-label">INADIMPLÊNCIA</div>
      <div class="metrica-valor">${metricas.taxaInadimplencia.toFixed(1)}%</div>
      <div class="metrica-sub">${metricas.titulosAtrasados} títulos atrasados</div>
    </div>
  </div>

  <h3>Detalhamento dos Títulos</h3>
  <table>
    <thead>
      <tr>
        <th>Número</th>
        <th>Cedente</th>
        <th>Sacado</th>
        <th>Vencimento</th>
        <th style="text-align: right;">Valor</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${titulos.map(t => `
        <tr>
          <td>${t.numero_titulo}</td>
          <td>${t.cedente_nome}</td>
          <td>${t.sacado_nome}</td>
          <td>${format(parseISO(t.data_vencimento), 'dd/MM/yyyy', { locale: ptBR })}</td>
          <td style="text-align: right;">R$ ${(t.valor_nominal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
          <td>${t.status}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="footer">
    <p>Synapse Credit - Prime Securitizadora</p>
    <p>Relatório gerado automaticamente pelo sistema</p>
  </div>
</body>
</html>
      `;

      const blob = new Blob([pdfContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const printWindow = window.open(url, '_blank');
      
      if (printWindow) {
        printWindow.onload = () => {
          setTimeout(() => {
            printWindow.print();
          }, 500);
        };
      }

      toast.success('Preparando PDF para impressão...');
    } catch (error) {
      toast.error('Erro ao exportar PDF');
    } finally {
      setExportando(false);
    }
  };

  return (
    <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Download className="w-5 h-5 text-blue-600" />
              Exportar Relatório
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Baixe os dados filtrados em CSV ou PDF
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={exportarCSV}
              disabled={exportando || titulos.length === 0}
              variant="outline"
              className="border-green-300 hover:bg-green-50"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2 text-green-600" />
              Exportar CSV
            </Button>
            <Button
              onClick={exportarPDF}
              disabled={exportando || titulos.length === 0}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <FileText className="w-4 h-4 mr-2" />
              Exportar PDF
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}