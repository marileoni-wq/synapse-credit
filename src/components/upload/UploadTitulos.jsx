import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from "sonner";

export default function UploadTitulos({ onClose }) {
  const [uploading, setUploading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const queryClient = useQueryClient();

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setResultado(null);

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      const schema = {
        type: "object",
        properties: {
          titulos: {
            type: "array",
            items: {
              type: "object",
              properties: {
                numero_titulo: { type: "string" },
                cedente_documento: { type: "string" },
                sacado_documento: { type: "string" },
                valor_nominal: { type: "number" },
                data_emissao: { type: "string" },
                data_vencimento: { type: "string" },
              }
            }
          }
        }
      };

      const extractResult = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: schema,
      });

      if (extractResult.status === 'error') {
        toast.error(extractResult.details || 'Erro ao processar arquivo');
        setUploading(false);
        return;
      }

      // Buscar cedentes e sacados
      const cedentes = await base44.entities.Cedente.list();
      const sacados = await base44.entities.Sacado.list();

      const titulosData = extractResult.output.titulos || [];
      const titulosComIds = titulosData.map(t => {
        const cedente = cedentes.find(c => c.documento === t.cedente_documento);
        const sacado = sacados.find(s => s.documento === t.sacado_documento);
        
        if (!cedente || !sacado) return null;
        
        return {
          numero_titulo: t.numero_titulo,
          cedente_id: cedente.id,
          sacado_id: sacado.id,
          valor_nominal: t.valor_nominal,
          data_emissao: t.data_emissao || new Date().toISOString().split('T')[0],
          data_vencimento: t.data_vencimento,
          status: 'Aberto',
          atraso_dias: 0,
          flag_duvida_cobranca: false,
          flag_conflito: false,
          flag_cobranca_pesada: false,
          flag_pago_em_dia: false,
          flag_pago_com_atraso: false,
          flag_aberto_atrasado: false,
          interacao_ponderada: 0,
        };
      }).filter(t => t !== null);

      await base44.entities.Titulo.bulkCreate(titulosComIds);
      
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      setResultado({ sucesso: titulosComIds.length, falhas: titulosData.length - titulosComIds.length });
      toast.success(`${titulosComIds.length} títulos importados!`);
      
      setTimeout(() => onClose(), 2000);
    } catch (error) {
      toast.error('Erro ao importar títulos');
      setResultado({ sucesso: 0, falhas: 1 });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card className="border-green-200 bg-green-50">
      <CardContent className="p-6">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <FileSpreadsheet className="w-8 h-8 text-green-600" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-lg">Upload de Títulos</h3>
            <p className="text-sm text-slate-600 mt-1">
              CSV/Excel com: numero_titulo, cedente_documento, sacado_documento, valor_nominal, data_vencimento
            </p>
          </div>

          <input
            type="file"
            id="upload-titulos"
            className="hidden"
            accept=".csv,.xlsx,.xls"
            onChange={handleUpload}
            disabled={uploading}
          />
          
          <label htmlFor="upload-titulos">
            <Button
              type="button"
              className="bg-green-600 hover:bg-green-700 w-full"
              disabled={uploading}
              asChild
            >
              <span>
                <Upload className="w-4 h-4 mr-2" />
                {uploading ? 'Processando...' : 'Selecionar Arquivo'}
              </span>
            </Button>
          </label>

          {resultado && (
            <div className={`p-4 rounded-lg border ${
              resultado.sucesso > 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-center gap-2 justify-center">
                {resultado.sucesso > 0 ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-green-900 font-medium">
                      {resultado.sucesso} importados
                      {resultado.falhas > 0 && ` • ${resultado.falhas} não encontrados`}
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-5 h-5 text-red-600" />
                    <span className="text-red-900 font-medium">Erro na importação</span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}