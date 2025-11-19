import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, CheckCircle, AlertCircle, Loader2, Sparkles, Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { formatarValor, formatarDataBR } from "@/components/utils/formatters";

export default function UploadParcelasIA({ tituloId, onSuccess }) {
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [parcelasExtraidas, setParcelasExtraidas] = useState([]);
  const [parcelasManuais, setParcelasManuais] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [parcelaManual, setParcelaManual] = useState({
    numero_parcela: '',
    valor: '',
    data_vencimento: '',
    data_pagamento: ''
  });

  const classificarParcelaAutomaticamente = (parcela) => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    // Se está pago, retorna Paga
    if (parcela.data_pagamento) {
      return 'Paga';
    }
    
    // Lidar com diferentes formatos de data
    let vencimento;
    const dataVencimento = parcela.data_vencimento;
    
    // Tentar formato YYYY-MM-DD
    if (dataVencimento.includes('-')) {
      vencimento = new Date(dataVencimento + 'T00:00:00');
    } 
    // Tentar formato DD/MM/YYYY
    else if (dataVencimento.includes('/')) {
      const partes = dataVencimento.split('/');
      if (partes.length === 3) {
        // Assumir DD/MM/YYYY e converter para YYYY-MM-DD
        const [dia, mes, ano] = partes;
        vencimento = new Date(`${ano}-${mes}-${dia}T00:00:00`);
      }
    } else {
      vencimento = new Date(dataVencimento);
    }
    
    vencimento.setHours(0, 0, 0, 0);
    
    // Se vencimento é futuro ou hoje, está Aberta
    if (vencimento >= hoje) {
      return 'Aberta';
    }
    
    // Calcular dias de atraso
    const diffTime = hoje - vencimento;
    const diasAtraso = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    // Se atraso < 1 dia → Vencido
    if (diasAtraso < 1) {
      return 'Vencido';
    }
    
    // Se atraso >= 2 dias → Em Atraso
    if (diasAtraso >= 2) {
      return 'Em Atraso';
    }
    
    // Default para 1 dia: Vencido
    return 'Vencido';
  };

  const calcularDiasAteVencimento = (dataVencimento) => {
    const hoje = new Date();
    const vencimento = new Date(dataVencimento);
    const diffTime = vencimento - hoje;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setShowPreview(false);

    try {
      // 1. Upload do arquivo
      toast.info('Enviando arquivo...');
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      // 2. Extrair dados com IA
      setExtracting(true);
      toast.info('IA analisando o arquivo e extraindo parcelas...');

      const schema = {
        type: "object",
        properties: {
          parcelas: {
            type: "array",
            items: {
              type: "object",
              properties: {
                numero_parcela: { type: "number" },
                valor: { type: "number" },
                data_vencimento: { type: "string", format: "date" },
                data_pagamento: { type: "string", format: "date" }
              }
            }
          }
        }
      };

      const resultado = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: schema
      });

      if (resultado.status === 'success' && resultado.output?.parcelas) {
        // 3. Classificar automaticamente cada parcela
        const parcelasClassificadas = resultado.output.parcelas.map(p => ({
          ...p,
          titulo_id: tituloId,
          status: classificarParcelaAutomaticamente(p),
          dias_ate_vencimento: calcularDiasAteVencimento(p.data_vencimento),
          origem: 'arquivo'
        }));

        setParcelasExtraidas(parcelasClassificadas);
        setShowPreview(true);
        toast.success(`${parcelasClassificadas.length} parcelas extraídas e classificadas!`);
      } else {
        toast.error(resultado.details || 'Erro ao extrair dados');
      }
    } catch (error) {
      toast.error('Erro no processamento: ' + error.message);
    } finally {
      setUploading(false);
      setExtracting(false);
    }
  };

  const handleAdicionarParcelaManual = () => {
    if (!parcelaManual.valor || !parcelaManual.data_vencimento) {
      toast.error('Valor e data de vencimento são obrigatórios');
      return;
    }

    const novaParcela = {
      titulo_id: tituloId,
      numero_parcela: parcelaManual.numero_parcela ? Number(parcelaManual.numero_parcela) : parcelasExtraidas.length + parcelasManuais.length + 1,
      valor: Number(parcelaManual.valor),
      data_vencimento: parcelaManual.data_vencimento,
      data_pagamento: parcelaManual.data_pagamento || null,
      status: parcelaManual.data_pagamento ? 'Paga' : 'Em Atraso',
      dias_ate_vencimento: calcularDiasAteVencimento(parcelaManual.data_vencimento),
      origem: 'manual'
    };

    setParcelasManuais([...parcelasManuais, novaParcela]);
    setParcelaManual({ numero_parcela: '', valor: '', data_vencimento: '', data_pagamento: '' });
    setShowManualForm(false);
    toast.success('Parcela manual adicionada!');
  };

  const handleConfirmarImportacao = async () => {
    try {
      const todasParcelas = [...parcelasExtraidas, ...parcelasManuais];
      if (todasParcelas.length === 0) {
        toast.error('Nenhuma parcela para importar');
        return;
      }
      
      toast.info('Salvando parcelas...');
      await base44.entities.Parcela.bulkCreate(todasParcelas);
      toast.success('Parcelas importadas com sucesso!');
      setShowPreview(false);
      setParcelasExtraidas([]);
      setParcelasManuais([]);
      if (onSuccess) onSuccess();
    } catch (error) {
      toast.error('Erro ao salvar parcelas');
    }
  };

  const statusColors = {
    'Aberta': 'bg-blue-100 text-blue-700',
    'Paga': 'bg-green-100 text-green-700',
    'Vencido': 'bg-amber-100 text-amber-700',
    'Em Atraso': 'bg-red-100 text-red-700'
  };

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          Upload Inteligente de Parcelas
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-4">
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <p className="text-sm text-purple-800 mb-2">
              <strong>IA de Extração Automática:</strong>
            </p>
            <ul className="text-sm text-purple-700 space-y-1 list-disc list-inside">
              <li>Faça upload de PDF, Excel ou imagem com dados das parcelas</li>
              <li>A IA extrai automaticamente: número, valor, vencimento</li>
              <li>Classificação automática: Em Atraso / Aberta / Paga</li>
              <li>Revise antes de confirmar a importação</li>
            </ul>
          </div>

          <input
            type="file"
            id="upload-parcelas-ia"
            className="hidden"
            accept=".pdf,.xlsx,.xls,.csv,.jpg,.jpeg,.png"
            onChange={handleFileUpload}
            disabled={uploading || extracting}
          />

          <label htmlFor="upload-parcelas-ia">
            <Button
              type="button"
              className="w-full bg-purple-600 hover:bg-purple-700"
              disabled={uploading || extracting}
              asChild
            >
              <span>
                {uploading || extracting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {extracting ? 'IA analisando...' : 'Enviando arquivo...'}
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Selecionar Arquivo
                  </>
                )}
              </span>
            </Button>
          </label>

          {showPreview && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">
                  Preview: {parcelasExtraidas.length + parcelasManuais.length} parcelas
                </h3>
                <div className="flex gap-2">
                  {parcelasExtraidas.length > 0 && (
                    <Badge className="bg-purple-100 text-purple-700">
                      <Sparkles className="w-3 h-3 mr-1" />
                      {parcelasExtraidas.length} da IA
                    </Badge>
                  )}
                  {parcelasManuais.length > 0 && (
                    <Badge className="bg-orange-100 text-orange-700">
                      <Plus className="w-3 h-3 mr-1" />
                      {parcelasManuais.length} manuais
                    </Badge>
                  )}
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => setShowManualForm(!showManualForm)}
                className="w-full border-dashed border-2 border-orange-300 hover:bg-orange-50"
              >
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Parcela em Atraso Manualmente
              </Button>

              {showManualForm && (
                <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-slate-900">Nova Parcela Manual</h4>
                    <button onClick={() => setShowManualForm(false)}>
                      <X className="w-4 h-4 text-slate-500" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Número da Parcela</Label>
                      <Input
                        type="number"
                        placeholder="Ex: 1"
                        value={parcelaManual.numero_parcela}
                        onChange={(e) => setParcelaManual({...parcelaManual, numero_parcela: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Valor <span className="text-red-500">*</span></Label>
                      <Input
                        type="number"
                        placeholder="Ex: 1000.00"
                        value={parcelaManual.valor}
                        onChange={(e) => setParcelaManual({...parcelaManual, valor: e.target.value})}
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Data Vencimento <span className="text-red-500">*</span></Label>
                      <Input
                        type="date"
                        value={parcelaManual.data_vencimento}
                        onChange={(e) => setParcelaManual({...parcelaManual, data_vencimento: e.target.value})}
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Data Pagamento</Label>
                      <Input
                        type="date"
                        value={parcelaManual.data_pagamento}
                        onChange={(e) => setParcelaManual({...parcelaManual, data_pagamento: e.target.value})}
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={handleAdicionarParcelaManual}
                    className="w-full bg-orange-600 hover:bg-orange-700"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Parcela
                  </Button>
                </div>
              )}

              <div className="max-h-96 overflow-y-auto space-y-2">
                {parcelasExtraidas.map((parcela, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                        <span className="text-purple-700 font-bold">{parcela.numero_parcela}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{formatarValor(parcela.valor)}</p>
                        <p className="text-sm text-slate-600">
                          Vencimento: {formatarDataBR(parcela.data_vencimento)}
                        </p>
                        {parcela.data_pagamento && (
                          <p className="text-sm text-green-600">
                            Pago em: {formatarDataBR(parcela.data_pagamento)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs text-purple-600 border-purple-300">
                        IA
                      </Badge>
                      <Badge className={statusColors[parcela.status]}>
                        {parcela.status}
                      </Badge>
                      {parcela.status === 'Em Atraso' && (
                        <AlertCircle className="w-4 h-4 text-red-600" />
                      )}
                      {parcela.status === 'Paga' && (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      )}
                    </div>
                  </div>
                ))}
                {parcelasManuais.map((parcela, idx) => (
                  <div
                    key={`manual-${idx}`}
                    className="p-3 bg-orange-50 rounded-lg border border-orange-200 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                        <span className="text-orange-700 font-bold">{parcela.numero_parcela}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{formatarValor(parcela.valor)}</p>
                        <p className="text-sm text-slate-600">
                          Vencimento: {formatarDataBR(parcela.data_vencimento)}
                        </p>
                        {parcela.data_pagamento && (
                          <p className="text-sm text-green-600">
                            Pago em: {formatarDataBR(parcela.data_pagamento)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs text-orange-600 border-orange-300">
                        Manual
                      </Badge>
                      <Badge className={statusColors[parcela.status]}>
                        {parcela.status}
                      </Badge>
                      {parcela.status === 'Em Atraso' && (
                        <AlertCircle className="w-4 h-4 text-red-600" />
                      )}
                      {parcela.status === 'Paga' && (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      )}
                      <button
                        onClick={() => setParcelasManuais(parcelasManuais.filter((_, i) => i !== idx))}
                        className="p-1 hover:bg-orange-200 rounded"
                      >
                        <X className="w-4 h-4 text-orange-600" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowPreview(false);
                    setParcelasExtraidas([]);
                  }}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleConfirmarImportacao}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirmar Importação
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}