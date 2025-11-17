import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload, File, Image, FileText, Trash2, Download, Eye } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const categoriaIcons = {
  'Nota Fiscal': FileText,
  'Foto da Empresa': Image,
  'Relatório Serasa': FileText,
  'Contrato': FileText,
  'Certidão': FileText,
  'Documento de Identificação': FileText,
  'Comprovante de Endereço': FileText,
  'Balanço Patrimonial': FileText,
  'DRE': FileText,
  'Outros Documentos': File,
};

const categoriaColors = {
  'Nota Fiscal': 'bg-blue-100 text-blue-800',
  'Foto da Empresa': 'bg-purple-100 text-purple-800',
  'Relatório Serasa': 'bg-red-100 text-red-800',
  'Contrato': 'bg-green-100 text-green-800',
  'Certidão': 'bg-amber-100 text-amber-800',
  'Documento de Identificação': 'bg-indigo-100 text-indigo-800',
  'Comprovante de Endereço': 'bg-pink-100 text-pink-800',
  'Balanço Patrimonial': 'bg-cyan-100 text-cyan-800',
  'DRE': 'bg-teal-100 text-teal-800',
  'Outros Documentos': 'bg-slate-100 text-slate-800',
};

const formatarDataSegura = (data) => {
  if (!data) return '';
  try {
    const dataObj = new Date(data + 'T00:00:00');
    if (isNaN(dataObj.getTime())) return '';
    return dataObj.toLocaleDateString('pt-BR');
  } catch {
    return '';
  }
};

export default function GerenciadorArquivos({ tipoEntidade, entidadeId, entidadeNome }) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [modalUpload, setModalUpload] = useState(false);
  const [categoria, setCategoria] = useState('');
  const [descricao, setDescricao] = useState('');
  const [arquivo, setArquivo] = useState(null);
  const [categoriaFilter, setCategoriaFilter] = useState('todos');

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: async () => await base44.auth.me(),
  });

  const { data: arquivos = [], isLoading } = useQuery({
    queryKey: ['arquivos', tipoEntidade, entidadeId],
    queryFn: async () => {
      const result = await base44.entities.Arquivo.filter({ 
        tipo_entidade: tipoEntidade, 
        entidade_id: entidadeId 
      }, '-created_date');
      return result || [];
    },
    enabled: !!entidadeId,
  });

  const uploadMutation = useMutation({
    mutationFn: async (data) => {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: arquivo });
      
      return await base44.entities.Arquivo.create({
        tipo_entidade: tipoEntidade,
        entidade_id: entidadeId,
        entidade_nome: entidadeNome,
        categoria: data.categoria,
        nome_arquivo: arquivo.name,
        arquivo_url: file_url,
        tamanho_bytes: arquivo.size,
        tipo_mime: arquivo.type,
        data_upload: new Date().toISOString().split('T')[0],
        descricao: data.descricao,
        usuario_upload: user?.email,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['arquivos'] });
      toast.success('Arquivo enviado com sucesso!');
      setModalUpload(false);
      setCategoria('');
      setDescricao('');
      setArquivo(null);
    },
    onError: () => {
      toast.error('Erro ao enviar arquivo');
    },
  });

  const excluirMutation = useMutation({
    mutationFn: async (id) => await base44.entities.Arquivo.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['arquivos'] });
      toast.success('Arquivo excluído');
    },
  });

  const handleUpload = () => {
    if (!arquivo || !categoria) {
      toast.error('Selecione um arquivo e uma categoria');
      return;
    }
    uploadMutation.mutate({ categoria, descricao });
  };

  const arquivosFiltrados = categoriaFilter === 'todos'
    ? arquivos
    : arquivos.filter(a => a.categoria === categoriaFilter);

  const arquivosPorCategoria = arquivos.reduce((acc, arquivo) => {
    acc[arquivo.categoria] = (acc[arquivo.categoria] || 0) + 1;
    return acc;
  }, {});

  if (isLoading) {
    return (
      <Card className="bg-white border-slate-200">
        <CardContent className="p-6">
          <p className="text-slate-400 text-center">Carregando arquivos...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <File className="w-5 h-5 text-blue-600" />
            Arquivos e Documentos
          </CardTitle>
          <Dialog open={modalUpload} onOpenChange={setModalUpload}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Upload className="w-4 h-4 mr-2" />
                Upload
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Enviar Arquivo</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <Label>Categoria *</Label>
                  <Select value={categoria} onValueChange={setCategoria}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Nota Fiscal">Nota Fiscal</SelectItem>
                      <SelectItem value="Foto da Empresa">Foto da Empresa</SelectItem>
                      <SelectItem value="Relatório Serasa">Relatório Serasa</SelectItem>
                      <SelectItem value="Contrato">Contrato</SelectItem>
                      <SelectItem value="Certidão">Certidão</SelectItem>
                      <SelectItem value="Documento de Identificação">Documento de Identificação</SelectItem>
                      <SelectItem value="Comprovante de Endereço">Comprovante de Endereço</SelectItem>
                      <SelectItem value="Balanço Patrimonial">Balanço Patrimonial</SelectItem>
                      <SelectItem value="DRE">DRE</SelectItem>
                      <SelectItem value="Outros Documentos">Outros Documentos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Arquivo *</Label>
                  <Input
                    type="file"
                    onChange={(e) => setArquivo(e.target.files[0])}
                  />
                  {arquivo && (
                    <p className="text-sm text-slate-600 mt-2">
                      {arquivo.name} ({(arquivo.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </div>
                <div>
                  <Label>Descrição (opcional)</Label>
                  <Textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Observações sobre o arquivo..."
                  />
                </div>
                <Button
                  onClick={handleUpload}
                  disabled={uploadMutation.isPending || !arquivo || !categoria}
                  className="w-full"
                >
                  {uploadMutation.isPending ? 'Enviando...' : 'Enviar Arquivo'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="pt-5 space-y-4">
        <div className="flex items-center gap-3">
          <Select value={categoriaFilter} onValueChange={setCategoriaFilter}>
            <SelectTrigger className="w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas as categorias</SelectItem>
              <SelectItem value="Nota Fiscal">Nota Fiscal ({arquivosPorCategoria['Nota Fiscal'] || 0})</SelectItem>
              <SelectItem value="Foto da Empresa">Foto da Empresa ({arquivosPorCategoria['Foto da Empresa'] || 0})</SelectItem>
              <SelectItem value="Relatório Serasa">Relatório Serasa ({arquivosPorCategoria['Relatório Serasa'] || 0})</SelectItem>
              <SelectItem value="Contrato">Contrato ({arquivosPorCategoria['Contrato'] || 0})</SelectItem>
              <SelectItem value="Outros Documentos">Outros ({arquivosPorCategoria['Outros Documentos'] || 0})</SelectItem>
            </SelectContent>
          </Select>
          <Badge variant="outline" className="text-slate-600">
            {arquivosFiltrados.length} arquivo(s)
          </Badge>
        </div>

        {arquivosFiltrados.length > 0 ? (
          <div className="grid gap-3">
            {arquivosFiltrados.map((arq) => {
              const Icon = categoriaIcons[arq.categoria] || File;
              return (
                <div key={arq.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{arq.nome_arquivo}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className={`${categoriaColors[arq.categoria]} text-xs`}>
                          {arq.categoria}
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {formatarDataSegura(arq.data_upload)}
                        </span>
                        {arq.tamanho_bytes && (
                          <span className="text-xs text-slate-500">
                            {(arq.tamanho_bytes / 1024 / 1024).toFixed(2)} MB
                          </span>
                        )}
                      </div>
                      {arq.descricao && (
                        <p className="text-sm text-slate-600 mt-1 truncate">{arq.descricao}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => window.open(arq.arquivo_url, '_blank')}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => excluirMutation.mutate(arq.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <File className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-400">Nenhum arquivo encontrado</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}