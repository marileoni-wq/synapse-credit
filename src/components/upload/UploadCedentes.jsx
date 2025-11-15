import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from "sonner";

export default function UploadCedentes({ onClose }) {
  const [uploading, setUploading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const queryClient = useQueryClient();

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setResultado(null);

    try {
      // 1. Upload do arquivo
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      // 2. Extrair dados
      const schema = {
        type: "object",
        properties: {
          cedentes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                nome: { type: "string" },
                documento: { type: "string" },
                email_contato: { type: "string" },
                telefone_contato: { type: "string" },
                gestor_responsavel: { type: "string" },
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

      // 3. Criar cedentes
      const cedentesData = extractResult.output.cedentes || [];
      const cedentesComDefaults = cedentesData.map(c => ({
        ...c,
        arquetipo_sugerido: 'Conservador Consistente',
        status_atividade: 'Ativo',
        health_cedente: 'Saudável',
        quantidade_sacados: 0,
        sacados_criticos: 0,
        sacados_atencao: 0,
        sacados_saudaveis: 0,
        percentual_sacados_criticos: 0,
        percentual_sacados_atencao: 0,
        percentual_sacados_saudaveis: 0,
        media_indice_atrito: 0,
        media_percentual_problematicos: 0,
        valor_em_aberto: 0,
        conflitos_totais: 0,
        interacoes_totais: 0,
      }));

      await base44.entities.Cedente.bulkCreate(cedentesComDefaults);
      
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      setResultado({ sucesso: cedentesData.length, falhas: 0 });
      toast.success(`${cedentesData.length} cedentes importados com sucesso!`);
      
      setTimeout(() => onClose(), 2000);
    } catch (error) {
      toast.error('Erro ao importar cedentes');
      setResultado({ sucesso: 0, falhas: 1 });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card className="border-blue-200 bg-blue-50">
      <CardContent className="p-6">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
            <FileSpreadsheet className="w-8 h-8 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-lg">Upload em Massa</h3>
            <p className="text-sm text-slate-600 mt-1">
              Envie arquivo CSV ou Excel com: nome, documento, email_contato, telefone_contato, gestor_responsavel
            </p>
          </div>

          <input
            type="file"
            id="upload-cedentes"
            className="hidden"
            accept=".csv,.xlsx,.xls"
            onChange={handleUpload}
            disabled={uploading}
          />
          
          <label htmlFor="upload-cedentes">
            <Button
              type="button"
              className="bg-blue-600 hover:bg-blue-700 w-full"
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