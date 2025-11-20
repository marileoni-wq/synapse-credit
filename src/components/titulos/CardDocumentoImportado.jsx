import React, { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ChevronDown, ChevronUp, FileText, AlertCircle, CheckCircle } from "lucide-react";
import { formatarValor, formatarDataBR } from "@/components/utils/formatters";

export default function CardDocumentoImportado({ documento, onParcelasChange }) {
  const [expanded, setExpanded] = useState(true);
  const [parcelasSelecionadas, setParcelasSelecionadas] = useState(
    documento.parcelas?.map((_, idx) => idx) || []
  );

  const statusColors = {
    'OK': 'bg-green-100 text-green-800 border-green-300',
    'Atenção': 'bg-amber-100 text-amber-800 border-amber-300',
    'Erro': 'bg-red-100 text-red-800 border-red-300',
    'Processando': 'bg-blue-100 text-blue-800 border-blue-300',
  };

  const statusIcons = {
    'OK': <CheckCircle className="w-4 h-4" />,
    'Atenção': <AlertCircle className="w-4 h-4" />,
    'Erro': <AlertCircle className="w-4 h-4" />,
    'Processando': <FileText className="w-4 h-4" />,
  };

  const handleToggleParcela = (idx) => {
    const novasSelecionadas = parcelasSelecionadas.includes(idx)
      ? parcelasSelecionadas.filter(i => i !== idx)
      : [...parcelasSelecionadas, idx];
    
    setParcelasSelecionadas(novasSelecionadas);
    onParcelasChange(documento.id, novasSelecionadas);
  };

  const valorTotal = documento.parcelas
    ?.filter((_, idx) => parcelasSelecionadas.includes(idx))
    .reduce((sum, p) => sum + (p.valor || 0), 0) || documento.valor_total || 0;

  const resumoVencimentos = documento.parcelas
    ?.filter((_, idx) => parcelasSelecionadas.includes(idx))
    .reduce((acc, parcela) => {
      if (!parcela.data_vencimento) return acc;
      const data = new Date(parcela.data_vencimento);
      const mesAno = `${data.toLocaleString('pt-BR', { month: 'short' })}/${data.getFullYear()}`;
      acc[mesAno] = (acc[mesAno] || 0) + parcela.valor;
      return acc;
    }, {});

  return (
    <Card className="border-2 border-slate-200 hover:border-blue-300 transition-all">
      <CardHeader 
        className="cursor-pointer hover:bg-slate-50 transition-colors p-5"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="font-bold text-lg text-slate-900">
                NF {documento.numero_nf}{documento.serie_nf ? `/${documento.serie_nf}` : ''}
              </h3>
              <Badge className={`${statusColors[documento.status]} border flex items-center gap-1.5`}>
                {statusIcons[documento.status]}
                {documento.status}
              </Badge>
              {documento.tipo_arquivo && (
                <Badge variant="outline" className="text-xs">
                  {documento.tipo_arquivo.toUpperCase()}
                </Badge>
              )}
            </div>

            <div className="grid md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-slate-600 text-xs font-medium mb-1">Cedente (Emitente)</p>
                <p className="font-semibold text-slate-900">{documento.cedente_nome || '-'}</p>
                <p className="text-slate-600 text-xs">{documento.cedente_cnpj || '-'}</p>
              </div>
              <div>
                <p className="text-slate-600 text-xs font-medium mb-1">Sacado (Destinatário)</p>
                <p className="font-semibold text-slate-900">{documento.sacado_nome || '-'}</p>
                <p className="text-slate-600 text-xs">{documento.sacado_cnpj || '-'}</p>
              </div>
              <div>
                <p className="text-slate-600 text-xs font-medium mb-1">Valor Total</p>
                <p className="font-bold text-lg text-blue-900">{formatarValor(documento.valor_total)}</p>
                <p className="text-slate-600 text-xs">Emissão: {formatarDataBR(documento.data_emissao)}</p>
              </div>
            </div>
          </div>

          <button 
            type="button"
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0 pb-5 px-5 space-y-5">
          {documento.parcelas && documento.parcelas.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm text-slate-900">Parcelas/Duplicatas</h4>
                <p className="text-xs text-slate-600">
                  {parcelasSelecionadas.length} de {documento.parcelas.length} selecionadas
                </p>
              </div>
              
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left p-3 font-semibold text-slate-700 w-12"></th>
                      <th className="text-left p-3 font-semibold text-slate-700">Nº</th>
                      <th className="text-left p-3 font-semibold text-slate-700">Vencimento</th>
                      <th className="text-right p-3 font-semibold text-slate-700">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documento.parcelas.map((parcela, idx) => (
                      <tr 
                        key={idx}
                        className={`border-t border-slate-100 hover:bg-blue-50 transition-colors ${
                          parcelasSelecionadas.includes(idx) ? 'bg-blue-50' : ''
                        }`}
                      >
                        <td className="p-3">
                          <Checkbox
                            checked={parcelasSelecionadas.includes(idx)}
                            onCheckedChange={() => handleToggleParcela(idx)}
                          />
                        </td>
                        <td className="p-3 font-medium">{parcela.numero_parcela || idx + 1}</td>
                        <td className="p-3">{formatarDataBR(parcela.data_vencimento)}</td>
                        <td className="p-3 text-right font-semibold">{formatarValor(parcela.valor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-semibold text-blue-900 mb-2">
                  Total Selecionado: {formatarValor(valorTotal)}
                </p>
                {resumoVencimentos && Object.keys(resumoVencimentos).length > 0 && (
                  <div className="text-xs text-blue-800 space-y-1">
                    <p className="font-medium">Vencimentos por mês:</p>
                    {Object.entries(resumoVencimentos).map(([mes, valor]) => (
                      <p key={mes}>• {mes}: {formatarValor(valor)}</p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {documento.itens_principais && documento.itens_principais.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-semibold text-sm text-slate-900">Itens Principais</h4>
              <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-700 space-y-1">
                {documento.itens_principais.slice(0, 5).map((item, idx) => (
                  <p key={idx}>• {item}</p>
                ))}
                {documento.itens_principais.length > 5 && (
                  <p className="text-slate-500 italic">+ {documento.itens_principais.length - 5} itens...</p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}