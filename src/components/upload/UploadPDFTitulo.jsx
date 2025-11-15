import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, CheckCircle, AlertCircle, Loader2, Plus } from 'lucide-react';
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
  
  const [numeroTitulo, setNumeroTitulo] = useState('');
  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [valorNominal, setValorNominal] = useState('');
  const [dataEmissao, setDataEmissao] = useState('');
  const [dataVencimento, setDataVencimento] = useState('');

  const { data: cedentes = [], refetch: refetchCedentes } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [], refetch: refetchSacados } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setDadosExtraidos(null);

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      const schema = {
        type: "object",
        properties: {
          numero_nota_fiscal: { type: "string" },
          nome_cedente: { type: "string" },
          documento_cedente: { type: "string" },
          nome_sacado: { type: "string" },
          documento_sacado: { type: "string" },
          valor_total: { type: "number" },
          data_emissao: { type: "string" },
          data_vencimento: { type: "string" },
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
      
      setNumeroTitulo(dados.numero_nota_fiscal || '');
      setValorNominal(dados.valor_total?.toString() || '');
      setDataEmissao(dados.data_emissao || '');
      setDataVencimento(dados.data_vencimento || '');

      // Buscar ou criar cedente
      let cedenteEncontrado = cedentes.find(c => 
        c.nome?.toLowerCase().includes(dados.nome_cedente?.toLowerCase()) ||
        c.documento === dados.documento_cedente
      );

      if (!cedenteEncontrado && dados.nome_cedente) {
        // Criar cedente automaticamente
        const novoCedente = await base44.entities.Cedente.create({
          nome: dados.nome_cedente,
          documento: dados.documento_cedente || '',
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
        });
        cedenteEncontrado = novoCedente;
        await refetchCedentes();
        toast.success(`Cedente "${dados.nome_cedente}" criado automaticamente!`);
      }

      // Buscar ou criar sacado
      let sacadoEncontrado = sacados.find(s => 
        s.nome?.toLowerCase().includes(dados.nome_sacado?.toLowerCase()) ||
        s.documento === dados.documento_sacado
      );

      if (!sacadoEncontrado && dados.nome_sacado && cedenteEncontrado) {
        // Criar sacado automaticamente
        const novoSacado = await base44.entities.Sacado.create({
          nome: dados.nome_sacado,
          documento: dados.documento_sacado || '',
          cedente_id: cedenteEncontrado.id,
          cedente_nome: cedenteEncontrado.nome,
          quantidade_titulos_total: 0,
          quantidade_titulos_periodo: 0,
          titulos_aberto_atrasados: 0,
          titulos_pagos_com_atraso: 0,
          soma_duvidas: 0,
          soma_conflitos: 0,
          soma_interacoes: 0,
          percentual_titulos_duvida: 0,
          percentual_conflituosos: 0,
          percentual_problematicos: 0,
          interacoes_por_titulo: 0,
          percentual_titulos_digitais: 0,
          score_digital: 0,
          flag_digital_suave_ok: false,
          indice_atrito: 0,
          score_interacoes: 0,
          health_cedente: cedenteEncontrado.health_cedente,
          engajamento: 'Médio',
          categoria_relacionamento: 'Novo',
          flag_critico: false,
          flag_atencao: false,
          flag_saudavel: true,
          valor_em_aberto: 0,
          media_interacao_ponderada: 0,
        });
        sacadoEncontrado = novoSacado;
        await refetchSacados();
        toast.success(`Sacado "${dados.nome_sacado}" criado automaticamente!`);
      }

      if (cedenteEncontrado) setCedenteId(cedenteEncontrado.id);
      if (sacadoEncontrado) setSacadoId(sacadoEncontrado.id);

      setDadosExtraidos({
        ...dados,
        cedenteEncontrado: !!cedenteEncontrado,
        sacadoEncontrado: !!sacadoEncontrado,
        cedenteCriado: !cedentes.find(c => c.id === cedenteEncontrado?.id),
        sacadoCriado: !sacados.find(s => s.id === sacadoEncontrado?.id),
      });

      toast.success('PDF processado! Dados preenchidos automaticamente.');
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
      <Card className="border-purple-200 bg-purple-50">
        <CardContent className="p-6">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
              <FileText className="w-8 h-8 text-purple-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-lg">Upload de PDF com IA</h3>
              <p className="text-sm text-slate-600 mt-1">
                Extração automática + criação de cedente/sacado se não existirem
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
                      Processando...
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

      {dadosExtraidos && (
        <>
          <Card className="bg-white border-slate-200">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold text-slate-900">Dados Extraídos e Preenchidos</h3>
              </div>

              {(dadosExtraidos.cedenteCriado || dadosExtraidos.sacadoCriado) && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <Plus className="w-4 h-4 text-green-600 mt-0.5" />
                    <div className="text-sm text-green-800">
                      {dadosExtraidos.cedenteCriado && <p>✓ Cedente criado automaticamente</p>}
                      {dadosExtraidos.sacadoCriado && <p>✓ Sacado criado automaticamente</p>}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">Número da NF</Label>
                <Input value={numeroTitulo} onChange={(e) => setNumeroTitulo(e.target.value)} />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Cedente</Label>
                  <Select value={cedenteId} onValueChange={setCedenteId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {cedentes.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Sacado</Label>
                  <Select value={sacadoId} onValueChange={setSacadoId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {sacados.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">Valor (R$)</Label>
                <Input type="number" step="0.01" value={valorNominal} onChange={(e) => setValorNominal(e.target.value)} />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Data Emissão</Label>
                  <Input type="date" value={dataEmissao} onChange={(e) => setDataEmissao(e.target.value)} />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Data Vencimento</Label>
                  <Input type="date" value={dataVencimento} onChange={(e) => setDataVencimento(e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancelar
            </Button>
            <Button onClick={handleSalvar} className="flex-1 bg-green-600 hover:bg-green-700">
              <CheckCircle className="w-4 h-4 mr-2" />
              Salvar Título
            </Button>
          </div>
        </>
      )}
    </div>
  );
}