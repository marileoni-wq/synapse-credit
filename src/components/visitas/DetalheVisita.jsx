import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Calendar, Clock, MapPin, Users, FileText, Upload, Save, Download } from 'lucide-react';
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatarValor } from '@/components/utils/formatters';
import InputValor from '@/components/ui/InputValor';

export default function DetalheVisita({ visita, onClose }) {
  const queryClient = useQueryClient();
  const [modoEdicao, setModoEdicao] = useState(visita.status === 'Agendada');
  const [uploading, setUploading] = useState(false);

  const [dados, setDados] = useState({
    status: visita.status || 'Agendada',
    tipo_resultado: visita.tipo_resultado || 'Pendente',
    observacoes_visita: visita.observacoes_visita || '',
    parecer_final: visita.parecer_final || '',
    decisao_credito: visita.decisao_credito || '',
    novo_limite_sugerido: visita.novo_limite_sugerido || 0,
    data_realizada: visita.data_realizada || '',
    arquivos_urls: visita.arquivos_urls || [],
  });

  const atualizarVisitaMutation = useMutation({
    mutationFn: (dadosAtualizados) => base44.entities.VisitaEmLoco.update(visita.id, dadosAtualizados),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visitas'] });
      toast.success('Visita atualizada com sucesso!');
      setModoEdicao(false);
    },
    onError: () => {
      toast.error('Erro ao atualizar visita');
    },
  });

  const handleUploadArquivo = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setDados({
        ...dados,
        arquivos_urls: [...dados.arquivos_urls, file_url]
      });
      toast.success('Arquivo enviado!');
    } catch (error) {
      toast.error('Erro ao enviar arquivo');
    } finally {
      setUploading(false);
    }
  };

  const handleSalvar = () => {
    atualizarVisitaMutation.mutate(dados);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <MapPin className="w-7 h-7 text-blue-600" />
            {visita.cedente_nome}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          <div className="grid md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-xl">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-slate-600" />
              <div>
                <p className="text-xs text-slate-600">Data Agendada</p>
                <p className="font-bold text-slate-900">
                  {format(new Date(visita.data_agendada + 'T00:00:00'), 'dd/MM/yyyy', { locale: ptBR })}
                </p>
              </div>
            </div>
            {visita.hora_agendada && (
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-slate-600" />
                <div>
                  <p className="text-xs text-slate-600">Horário</p>
                  <p className="font-bold text-slate-900">{visita.hora_agendada}</p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3 md:col-span-2">
              <MapPin className="w-5 h-5 text-slate-600" />
              <div>
                <p className="text-xs text-slate-600">Local</p>
                <p className="font-bold text-slate-900">{visita.local_visita}</p>
              </div>
            </div>
            {visita.responsaveis_visita && visita.responsaveis_visita.length > 0 && (
              <div className="flex items-start gap-3 md:col-span-2">
                <Users className="w-5 h-5 text-slate-600 mt-1" />
                <div>
                  <p className="text-xs text-slate-600 mb-1">Responsáveis</p>
                  <div className="flex flex-wrap gap-2">
                    {visita.responsaveis_visita.map((resp, idx) => (
                      <Badge key={idx} className="bg-blue-100 text-blue-800">{resp}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {modoEdicao ? (
            <>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Status da Visita</Label>
                  <Select value={dados.status} onValueChange={(v) => setDados({ ...dados, status: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Agendada">Agendada</SelectItem>
                      <SelectItem value="Realizada">Realizada</SelectItem>
                      <SelectItem value="Cancelada">Cancelada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {dados.status === 'Realizada' && (
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">Data Realizada</Label>
                    <Input
                      type="date"
                      value={dados.data_realizada}
                      onChange={(e) => setDados({ ...dados, data_realizada: e.target.value })}
                    />
                  </div>
                )}

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Resultado</Label>
                  <Select value={dados.tipo_resultado} onValueChange={(v) => setDados({ ...dados, tipo_resultado: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pendente">Pendente</SelectItem>
                      <SelectItem value="Favorável">Favorável</SelectItem>
                      <SelectItem value="Desfavorável">Desfavorável</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Decisão de Crédito</Label>
                  <Select value={dados.decisao_credito} onValueChange={(v) => setDados({ ...dados, decisao_credito: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Continuar sem alteração">Continuar sem alteração</SelectItem>
                      <SelectItem value="Aumentar limite">Aumentar limite</SelectItem>
                      <SelectItem value="Reduzir limite">Reduzir limite</SelectItem>
                      <SelectItem value="Criar operação personalizada">Criar operação personalizada</SelectItem>
                      <SelectItem value="Suspender operações">Suspender operações</SelectItem>
                      <SelectItem value="Encerrar relacionamento">Encerrar relacionamento</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {(dados.decisao_credito === 'Aumentar limite' || dados.decisao_credito === 'Reduzir limite') && (
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Novo Limite Sugerido</Label>
                  <InputValor value={dados.novo_limite_sugerido} onChange={(v) => setDados({ ...dados, novo_limite_sugerido: v })} />
                </div>
              )}

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">Observações da Visita</Label>
                <Textarea
                  value={dados.observacoes_visita}
                  onChange={(e) => setDados({ ...dados, observacoes_visita: e.target.value })}
                  placeholder="Descreva os principais pontos observados durante a visita..."
                  className="min-h-32"
                />
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">Parecer Final</Label>
                <Textarea
                  value={dados.parecer_final}
                  onChange={(e) => setDados({ ...dados, parecer_final: e.target.value })}
                  placeholder="Elabore o parecer técnico completo sobre a visita..."
                  className="min-h-40"
                />
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Documentos e Fotos
                </Label>
                <input
                  type="file"
                  id="upload-arquivo-visita"
                  className="hidden"
                  onChange={handleUploadArquivo}
                  disabled={uploading}
                />
                <label htmlFor="upload-arquivo-visita">
                  <Button type="button" variant="outline" className="w-full" disabled={uploading} asChild>
                    <span>
                      {uploading ? (
                        <>Enviando...</>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-2" />
                          Enviar Arquivo (Foto ou Documento)
                        </>
                      )}
                    </span>
                  </Button>
                </label>
                {dados.arquivos_urls.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {dados.arquivos_urls.map((url, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-slate-100 rounded-lg">
                        <span className="text-sm text-slate-700 truncate flex-1">Arquivo {idx + 1}</span>
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="outline">
                            <Download className="w-4 h-4 mr-2" />
                            Visualizar
                          </Button>
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={onClose} className="flex-1">
                  Cancelar
                </Button>
                <Button 
                  onClick={handleSalvar} 
                  disabled={atualizarVisitaMutation.isPending}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {atualizarVisitaMutation.isPending ? 'Salvando...' : 'Salvar Parecer'}
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-lg text-slate-900">Resultado e Decisões</h3>
                  <Button onClick={() => setModoEdicao(true)} size="sm">Editar</Button>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600 mb-1">Status</p>
                    <Badge className={visita.status === 'Realizada' ? 'bg-emerald-500' : 'bg-blue-500'}>{dados.status}</Badge>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600 mb-1">Resultado</p>
                    <Badge className={
                      dados.tipo_resultado === 'Favorável' ? 'bg-emerald-500' :
                      dados.tipo_resultado === 'Desfavorável' ? 'bg-rose-500' : 'bg-amber-500'
                    }>
                      {dados.tipo_resultado}
                    </Badge>
                  </div>
                  {dados.decisao_credito && (
                    <div className="p-4 bg-slate-50 rounded-lg md:col-span-2">
                      <p className="text-xs text-slate-600 mb-1">Decisão de Crédito</p>
                      <p className="font-bold text-slate-900">{dados.decisao_credito}</p>
                      {dados.novo_limite_sugerido > 0 && (
                        <p className="text-sm text-slate-600 mt-1">
                          Novo limite: {formatarValor(dados.novo_limite_sugerido)}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {dados.observacoes_visita && (
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-2">Observações</h4>
                    <p className="text-slate-700 bg-slate-50 p-4 rounded-lg">{dados.observacoes_visita}</p>
                  </div>
                )}

                {dados.parecer_final && (
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-2">Parecer Final</h4>
                    <p className="text-slate-700 bg-slate-50 p-4 rounded-lg whitespace-pre-wrap">{dados.parecer_final}</p>
                  </div>
                )}

                {dados.arquivos_urls.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-2">Arquivos Anexados</h4>
                    <div className="space-y-2">
                      {dados.arquivos_urls.map((url, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-slate-100 rounded-lg">
                          <span className="text-sm text-slate-700">Arquivo {idx + 1}</span>
                          <a href={url} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="outline">
                              <Download className="w-4 h-4 mr-2" />
                              Visualizar
                            </Button>
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <Button onClick={onClose} className="w-full">Fechar</Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}