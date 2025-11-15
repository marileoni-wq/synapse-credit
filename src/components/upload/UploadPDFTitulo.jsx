import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function UploadPDFTitulo({ onSave, onCancel }) {
  const [uploading, setUploading] = useState(false);
  const [dadosExtraidos, setDadosExtraidos] = useState(null);
  
  // Campos editáveis
  const [numeroTitulo, setNumeroTitulo] = useState('');
  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [valorNominal, setValorNominal] = useState('');
  const [dataEmissao, setDataEmissao] = useState('');
  const [dataVencimento, setDataVencimento] = useState('');

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setDadosExtraidos(null);

    try {
      // 1. Upload do PDF
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      // 2. Extrair dados com IA
      const schema = {
        type: "object",
        properties: {
          numero_nota_fiscal: { type: "string", description: "Número da nota fiscal ou título" },
          nome_cedente: { type: "string", description: "Nome do emissor/cedente da nota" },
          nome_sacado: { type: "string", description: "Nome do sacado/pagador" },
          valor_total: { type: "number", description: "Valor total da nota fiscal" },
          data_emissao: { type: "string", description: "Data de emissão no formato YYYY-MM-DD" },
          data_vencimento: { type: "string", description: "Data de vencimento no formato YYYY-MM-DD" },
        }
      };

      const extractResult = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: schema,
      });

      if (extractResult.status === 'error') {
        toast.error(extractResult.details || 'Erro ao processar PDF');
        setUploading(false);
        return;
      }

      const dados = extractResult.output;
      
      // 3. Preencher campos automaticamente
      setNumeroTitulo(dados.numero_nota_fiscal || '');
      setValorNominal(dados.valor_total?.toString() || '');
      setDataEmissao(dados.data_emissao || '');
      setDataVencimento(dados.data_vencimento || '');

      // 4. Tentar encontrar cedente e sacado por nome
      const cedenteEncontrado = cedentes.find(c => 
        c.nome?.toLowerCase().includes(dados.nome_cedente?.toLowerCase())
      );
      const sacadoEncontrado = sacados.find(s => 
        s.nome?.toLowerCase().includes(dados.nome_sacado?.toLowerCase())
      );

      if (cedenteEncontrado) setCedenteId(cedenteEncontrado.id);
      if (sacadoEncontrado) setSacadoId(sacadoEncontrado.id);

      setDadosExtraidos({
        ...dados,
        cedenteEncontrado: !!cedenteEncontrado,
        sacadoEncontrado: !!sacadoEncontrado,
      });

      toast.success('PDF processado! Revise os dados antes de salvar.');
    } catch (error) {
      toast.error('Erro ao processar PDF');
    } finally {
      setUploading(false);
    }
  };

  const handleSalvar = () => {
    if (!numeroTitulo || !cedenteId || !sacadoId || !valorNominal || !dataVencimento) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    onSave({
      numero_titulo: numeroTitulo,
      cedente_id: cedenteId,
      sacado_id: sacadoId,
      valor_nominal: parseFloat(valorNominal),
      data_emissao: dataEmissao || new Date().toISOString().split('T')[0],
      data_vencimento: dataVencimento,
    });
  };

  return (
    <div className="space-y-6">
      {/* Upload */}
      <Card className="border-purple-200 bg-purple-50">
        <CardContent className="p-6">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
              <FileText className="w-8 h-8 text-purple-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-lg">Upload de PDF</h3>
              <p className="text-sm text-slate-600 mt-1">
                A IA irá extrair automaticamente todos os dados da nota fiscal
              </p>
            </div>

            <input
              type="file"
              id="upload-pdf"
              className="hidden"
              accept=".pdf"
              onChange={handleUpload}
              disabled={uploading}
            />
            
            <label htmlFor="upload-pdf">
              <Button
                type="button"
                className="bg-purple-600 hover:bg-purple-700 w-full"
                disabled={uploading}
                asChild
              >
                <span>
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processando PDF...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Selecionar PDF
                    </>
                  )}
                </span>
              </Button>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Dados extraídos - editáveis */}
      {dadosExtraidos && (
        <>
          <Card className="bg-white border-slate-200">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold text-slate-900">Dados Extraídos - Revise e Edite</h3>
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  Número da NF
                  <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                </Label>
                <Input
                  value={numeroTitulo}
                  onChange={(e) => setNumeroTitulo(e.target.value)}
                  placeholder="Número da nota fiscal"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    Cedente
                    <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                    {!dadosExtraidos.cedenteEncontrado && (
                      <Badge className="bg-amber-100 text-amber-800 text-xs">
                        Não encontrado
                      </Badge>
                    )}
                  </Label>
                  <Select value={cedenteId} onValueChange={setCedenteId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o cedente" />
                    </SelectTrigger>
                    <SelectContent>
                      {cedentes.map((cedente) => (
                        <SelectItem key={cedente.id} value={cedente.id}>
                          {cedente.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500 mt-1">PDF: {dadosExtraidos.nome_cedente}</p>
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    Sacado
                    <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                    {!dadosExtraidos.sacadoEncontrado && (
                      <Badge className="bg-amber-100 text-amber-800 text-xs">
                        Não encontrado
                      </Badge>
                    )}
                  </Label>
                  <Select value={sacadoId} onValueChange={setSacadoId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o sacado" />
                    </SelectTrigger>
                    <SelectContent>
                      {sacados.map((sacado) => (
                        <SelectItem key={sacado.id} value={sacado.id}>
                          {sacado.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500 mt-1">PDF: {dadosExtraidos.nome_sacado}</p>
                </div>
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  Valor (R$)
                  <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  value={valorNominal}
                  onChange={(e) => setValorNominal(e.target.value)}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">
                    Data de Emissão
                  </Label>
                  <Input
                    type="date"
                    value={dataEmissao}
                    onChange={(e) => setDataEmissao(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    Data de Vencimento
                    <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                  </Label>
                  <Input
                    type="date"
                    value={dataVencimento}
                    onChange={(e) => setDataVencimento(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSalvar}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Salvar Título
            </Button>
          </div>
        </>
      )}
    </div>
  );
}