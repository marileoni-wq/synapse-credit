import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, CheckCircle, Loader2, History, Image } from 'lucide-react';
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { formatarValor, formatarDataBR } from '@/components/utils/formatters';
import InputValor from '@/components/ui/InputValor';

export default function UploadPDFTitulo({ onCancel }) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [dadosExtraidos, setDadosExtraidos] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [parcelasSelecionadas, setParcelasSelecionadas] = useState([]);
  const [previewUrl, setPreviewUrl] = useState(null);
  
  const [numeroTitulo, setNumeroTitulo] = useState('');
  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [valorNominal, setValorNominal] = useState(0);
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

  const criarTituloMutation = useMutation({
    mutationFn: async (data) => {
      const valorEmAberto = ['Aberto', 'Em Atraso'].includes(data.status) ? data.valor_nominal : 0;
      
      const titulo = await base44.entities.Titulo.create({
        ...data,
        valor_em_aberto: valorEmAberto
      });
      
      // Criar parcelas se houver
      if (data.parcelas && data.parcelas.length > 0) {
        const parcelasParaCriar = data.parcelas.map(p => ({
          titulo_id: titulo.id,
          numero_parcela: p.numero_parcela,
          valor: p.valor,
          data_vencimento: p.data_vencimento,
          status: 'Aberta',
          dias_ate_vencimento: Math.ceil((new Date(p.data_vencimento) - new Date()) / (1000 * 60 * 60 * 24))
        }));
        
        await Promise.all(
          parcelasParaCriar.map(parcela => base44.entities.Parcela.create(parcela))
        );
      }
      
      const cedente = cedentes.find(c => c.id === data.cedente_id);
      if (cedente) {
        const novoValorAberto = (cedente.valor_em_aberto || 0) + valorEmAberto;
        const novoPercUtilizado = cedente.limite_credito > 0 
          ? (novoValorAberto / cedente.limite_credito) * 100 
          : 0;
        
        await base44.entities.Cedente.update(cedente.id, {
          valor_em_aberto: novoValorAberto,
          percentual_limite_utilizado: novoPercUtilizado,
          data_ultima_operacao: new Date().toISOString().split('T')[0]
        });

        if (novoPercUtilizado <= 20) {
          await base44.entities.Alerta.create({
            tipo: 'Oportunidade de Expansão',
            prioridade: 'Média',
            cedente_id: data.cedente_id,
            cedente_nome: cedente.nome,
            descricao: `Cedente ${cedente.nome} está utilizando apenas ${novoPercUtilizado.toFixed(1)}% do limite. Oportunidade de aumentar operação.`,
            acao_sugerida: 'Contatar para oferecer aumento de limite ou incentivar mais operações',
            tipo_contato_sugerido: 'Reunião Executiva',
            status: 'Novo',
          });
        } else if (novoPercUtilizado >= 90) {
          await base44.entities.Alerta.create({
            tipo: 'Atenção Operacional',
            prioridade: 'Alta',
            cedente_id: data.cedente_id,
            cedente_nome: cedente.nome,
            descricao: `Cedente ${cedente.nome} está utilizando ${novoPercUtilizado.toFixed(1)}% do limite. Próximo ao esgotamento.`,
            acao_sugerida: 'Avaliar aumento de limite ou monitorar operações',
            tipo_contato_sugerido: 'Reunião Operacional',
            status: 'Novo',
          });
        }
      }

      const sacado = sacados.find(s => s.id === data.sacado_id);
      if (sacado) {
        const novoValorAbertoSacado = (sacado.valor_em_aberto || 0) + valorEmAberto;
        await base44.entities.Sacado.update(sacado.id, {
          valor_em_aberto: novoValorAbertoSacado,
          quantidade_titulos_total: (sacado.quantidade_titulos_total || 0) + 1
        });
      }

      const diasAteVencimento = Math.ceil((new Date(data.data_vencimento) - new Date()) / (1000 * 60 * 60 * 24));
      if (diasAteVencimento <= 5 && diasAteVencimento > 0) {
        await base44.entities.Alerta.create({
          tipo: 'Atenção Operacional',
          prioridade: 'Alta',
          cedente_id: data.cedente_id,
          cedente_nome: cedente.nome,
          descricao: `Título ${data.numero_titulo} vence em ${diasAteVencimento} dias (${formatarDataBR(data.data_vencimento)})`,
          acao_sugerida: 'Ação de cobrança preventiva',
          tipo_contato_sugerido: 'Follow-up',
          status: 'Novo',
        });
      }

      return titulo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      toast.success('Título e parcelas cadastrados com sucesso!');
      onCancel();
    },
    onError: () => {
      toast.error('Erro ao cadastrar título');
    },
  });

  useEffect(() => {
    if (dadosExtraidos?.parcelas && parcelasSelecionadas.length > 0) {
      const parcelas = dadosExtraidos.parcelas.filter((_, idx) => parcelasSelecionadas.includes(idx));
      const valorTotal = parcelas.reduce((sum, p) => sum + (p.valor || 0), 0);
      const ultimaData = parcelas.sort((a, b) => new Date(b.data_vencimento) - new Date(a.data_vencimento))[0]?.data_vencimento;
      
      setValorNominal(valorTotal);
      if (ultimaData) setDataVencimento(ultimaData);
    } else if (dadosExtraidos && !dadosExtraidos.parcelas) {
      setValorNominal(dadosExtraidos.valor_total || 0);
      setDataVencimento(dadosExtraidos.data_vencimento || '');
    }
  }, [parcelasSelecionadas, dadosExtraidos]);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setDadosExtraidos(null);
    setParcelasSelecionadas([]);
    setPreviewUrl(null);

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setPreviewUrl(file_url);

      const prompt = `
        Analise este documento financeiro COM EXTREMA PRECISÃO e extraia as seguintes informações EXATAMENTE como aparecem no documento:
        
        TÍTULO:
        - Número da nota fiscal ou título
        - Valor total EXATO em reais
        - Data de emissão NO FORMATO EXATO YYYY-MM-DD
        - Data de vencimento NO FORMATO EXATO YYYY-MM-DD
        
        CEDENTE (Emissor):
        - Nome completo
        - Razão social (se disponível)
        - CNPJ ou CPF (apenas números)
        - E-mail de contato (se disponível)
        - Telefone de contato (se disponível)
        - CNAE (se disponível)
        - Endereço completo: logradouro, número, cidade, UF, CEP
        
        SACADO (Pagador):
        - Nome completo
        - Razão social (se disponível)
        - CNPJ ou CPF (apenas números)
        - E-mail de contato (se disponível)
        - Telefone de contato (se disponível)
        - CNAE (se disponível)
        - Endereço completo: logradouro, número, cidade, UF, CEP
        
        PARCELAS (se houver):
        - Para cada parcela: número, valor e data de vencimento EXATA
        
        IMPORTANTE: As datas devem ser extraídas EXATAMENTE como aparecem no documento.
      `;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        file_urls: [file_url],
        response_json_schema: {
          type: "object",
          properties: {
            numero_nota_fiscal: { type: "string" },
            valor_total: { type: "number" },
            data_emissao: { type: "string" },
            data_vencimento: { type: "string" },
            nome_cedente: { type: "string" },
            razao_social_cedente: { type: "string" },
            documento_cedente: { type: "string" },
            email_cedente: { type: "string" },
            telefone_cedente: { type: "string" },
            cnae_cedente: { type: "string" },
            endereco_cedente: {
              type: "object",
              properties: {
                logradouro: { type: "string" },
                numero: { type: "string" },
                cidade: { type: "string" },
                uf: { type: "string" },
                cep: { type: "string" }
              }
            },
            nome_sacado: { type: "string" },
            razao_social_sacado: { type: "string" },
            documento_sacado: { type: "string" },
            email_sacado: { type: "string" },
            telefone_sacado: { type: "string" },
            cnae_sacado: { type: "string" },
            endereco_sacado: {
              type: "object",
              properties: {
                logradouro: { type: "string" },
                numero: { type: "string" },
                cidade: { type: "string" },
                uf: { type: "string" },
                cep: { type: "string" }
              }
            },
            parcelas: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  numero_parcela: { type: "number" },
                  valor: { type: "number" },
                  data_vencimento: { type: "string" }
                }
              }
            }
          }
        }
      });

      const dados = response;
      
      setNumeroTitulo(dados.numero_nota_fiscal || '');
      setDataEmissao(dados.data_emissao || '');

      if (dados.parcelas && dados.parcelas.length > 0) {
        setParcelasSelecionadas(dados.parcelas.map((_, idx) => idx));
      } else {
        setValorNominal(dados.valor_total || 0);
        setDataVencimento(dados.data_vencimento || '');
      }

      let cedenteEncontrado = cedentes.find(c => 
        (dados.documento_cedente && c.documento === dados.documento_cedente) ||
        (dados.nome_cedente && c.nome?.toLowerCase() === dados.nome_cedente?.toLowerCase())
      );

      if (!cedenteEncontrado && dados.nome_cedente) {
        const novoCedente = await base44.entities.Cedente.create({
          nome: dados.nome_cedente,
          razao_social: dados.razao_social_cedente || dados.nome_cedente,
          documento: dados.documento_cedente || '',
          limite_credito: 0,
          arquetipo_sugerido: 'Conservador Consistente',
          status_atividade: 'Ativo',
          health_cedente: 'Atenção',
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
          percentual_limite_utilizado: 0,
          conflitos_totais: 0,
          interacoes_totais: 0,
          cnae_principal: dados.cnae_cedente || null,
          endereco_logradouro: dados.endereco_cedente?.logradouro || null,
          endereco_numero: dados.endereco_cedente?.numero || null,
          endereco_cidade: dados.endereco_cedente?.cidade || null,
          endereco_uf: dados.endereco_cedente?.uf || null,
          endereco_cep: dados.endereco_cedente?.cep || null,
          email_contato: dados.email_cedente || null,
          telefone_contato: dados.telefone_cedente || null,
        });
        cedenteEncontrado = novoCedente;
        await refetchCedentes();
        toast.success(`Cedente "${dados.nome_cedente}" criado!`);
      } else if (cedenteEncontrado) {
        toast.info(`Cedente "${cedenteEncontrado.nome}" já existe`);
      }

      let sacadoEncontrado = sacados.find(s => 
        (dados.documento_sacado && s.documento === dados.documento_sacado) ||
        (dados.nome_sacado && s.nome?.toLowerCase() === dados.nome_sacado?.toLowerCase())
      );

      if (!sacadoEncontrado && dados.nome_sacado && cedenteEncontrado) {
        const novoSacado = await base44.entities.Sacado.create({
          nome: dados.nome_sacado,
          razao_social: dados.razao_social_sacado || dados.nome_sacado,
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
          cnae_principal: dados.cnae_sacado || null,
          endereco_logradouro: dados.endereco_sacado?.logradouro || null,
          endereco_numero: dados.endereco_sacado?.numero || null,
          endereco_cidade: dados.endereco_sacado?.cidade || null,
          endereco_uf: dados.endereco_sacado?.uf || null,
          endereco_cep: dados.endereco_sacado?.cep || null,
          email_contato: dados.email_sacado || null,
          telefone_contato: dados.telefone_sacado || null,
        });
        sacadoEncontrado = novoSacado;
        await refetchSacados();
        toast.success(`Sacado "${dados.nome_sacado}" criado!`);
      } else if (sacadoEncontrado) {
        toast.info(`Sacado "${sacadoEncontrado.nome}" já existe`);
      }

      if (cedenteEncontrado) setCedenteId(cedenteEncontrado.id);
      if (sacadoEncontrado) setSacadoId(sacadoEncontrado.id);

      setDadosExtraidos({
        ...dados,
        cedenteEncontrado: !!cedenteEncontrado,
        sacadoEncontrado: !!sacadoEncontrado,
      });

      setHistorico(prev => [{
        nome_arquivo: file.name,
        data: new Date().toLocaleString('pt-BR'),
        dados: dados
      }, ...prev]);

      toast.success('Arquivo processado com IA!');
    } catch (error) {
      toast.error('Erro ao processar arquivo');
    } finally {
      setUploading(false);
    }
  };

  const handleToggleParcela = (idx) => {
    setParcelasSelecionadas(prev => 
      prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
    );
  };

  const handleSalvar = async () => {
    if (!numeroTitulo || !cedenteId || !sacadoId || !valorNominal || !dataVencimento) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    // Preparar parcelas selecionadas
    const parcelasSelecionadasData = dadosExtraidos?.parcelas && parcelasSelecionadas.length > 0
      ? dadosExtraidos.parcelas
          .filter((_, idx) => parcelasSelecionadas.includes(idx))
          .map(p => ({
            numero_parcela: p.numero_parcela,
            valor: p.valor,
            data_vencimento: p.data_vencimento
          }))
      : [];

    criarTituloMutation.mutate({
      numero_titulo: numeroTitulo,
      cedente_id: cedenteId,
      sacado_id: sacadoId,
      valor_nominal: valorNominal,
      data_emissao: dataEmissao || new Date().toISOString().split('T')[0],
      data_vencimento: dataVencimento,
      status: 'Aberto',
      atraso_dias: 0,
      flag_duvida_cobranca: false,
      flag_conflito: false,
      flag_cobranca_pesada: false,
      flag_pago_em_dia: false,
      flag_pago_com_atraso: false,
      flag_aberto_atrasado: false,
      interacao_ponderada: 0,
      parcelas: parcelasSelecionadasData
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
              <h3 className="font-semibold text-slate-900 text-lg">Upload com IA</h3>
              <p className="text-sm text-slate-600 mt-1">Aceita PDF, imagens, Excel, Word e mais</p>
            </div>

            <input type="file" id="upload-file" className="hidden" onChange={handleUpload} disabled={uploading} />
            
            <label htmlFor="upload-file">
              <Button type="button" className="bg-purple-600 hover:bg-purple-700 w-full" disabled={uploading} asChild>
                <span>
                  {uploading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processando...</>) : (<><Upload className="w-4 h-4 mr-2" />Selecionar Arquivo</>)}
                </span>
              </Button>
            </label>
          </div>
        </CardContent>
      </Card>

      {previewUrl && (
        <Card className="bg-white border-slate-200">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Image className="w-5 h-5 text-slate-600" />
              <h3 className="font-semibold text-slate-900">Preview do Documento</h3>
            </div>
            <div className="border-2 border-slate-200 rounded-lg overflow-hidden">
              <img src={previewUrl} alt="Preview" className="w-full h-auto max-h-96 object-contain" />
            </div>
          </CardContent>
        </Card>
      )}

      {historico.length > 0 && (
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-slate-600" />
              <h4 className="font-semibold text-sm text-slate-900">Histórico de Uploads</h4>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {historico.map((item, idx) => (
                <div key={idx} className="bg-white rounded p-2 text-xs">
                  <p className="font-medium text-slate-900">{item.nome_arquivo}</p>
                  <p className="text-slate-500">{item.data}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {dadosExtraidos && (
        <>
          {dadosExtraidos.parcelas && dadosExtraidos.parcelas.length > 0 && (
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-blue-900">Parcelas Detectadas</h3>
                </div>
                <p className="text-sm text-blue-800">Selecione as parcelas que deseja incluir neste título</p>
                <div className="space-y-2">
                  {dadosExtraidos.parcelas.map((p, idx) => (
                    <label key={idx} className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${parcelasSelecionadas.includes(idx) ? 'bg-blue-100 border-blue-400' : 'bg-white border-blue-200 hover:border-blue-300'}`}>
                      <Checkbox checked={parcelasSelecionadas.includes(idx)} onCheckedChange={() => handleToggleParcela(idx)} />
                      <div className="flex-1">
                        <p className="font-semibold text-sm text-slate-900">Parcela {p.numero_parcela}</p>
                        <div className="flex items-center gap-4 mt-1 text-xs text-slate-600">
                          <span>{formatarValor(p.valor)}</span>
                          <span>Vencimento: {formatarDataBR(p.data_vencimento)}</span>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
                <div className="bg-blue-100 border border-blue-300 rounded-lg p-3 mt-3">
                  <p className="text-sm font-semibold text-blue-900">Total selecionado: {formatarValor(valorNominal)}</p>
                  <p className="text-xs text-blue-800 mt-1">Vencimento (última parcela): {formatarDataBR(dataVencimento)}</p>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="bg-white border-slate-200">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold text-slate-900">Dados do Título</h3>
              </div>

              <div>
                <Label>Número da NF</Label>
                <Input value={numeroTitulo} onChange={(e) => setNumeroTitulo(e.target.value)} />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Cedente</Label>
                  <Select value={cedenteId} onValueChange={setCedenteId}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {cedentes.map((c) => (<SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Sacado</Label>
                  <Select value={sacadoId} onValueChange={setSacadoId}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {sacados.map((s) => (<SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Valor Total</Label>
                <InputValor value={valorNominal} onChange={setValorNominal} disabled={dadosExtraidos.parcelas && dadosExtraidos.parcelas.length > 0} />
                {dadosExtraidos.parcelas && dadosExtraidos.parcelas.length > 0 && (
                  <p className="text-xs text-slate-500 mt-1">Valor calculado automaticamente pelas parcelas selecionadas</p>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Data Emissão</Label>
                  <Input type="date" value={dataEmissao} onChange={(e) => setDataEmissao(e.target.value)} />
                </div>
                <div>
                  <Label>Data Vencimento</Label>
                  <Input type="date" value={dataVencimento} onChange={(e) => setDataVencimento(e.target.value)} disabled={dadosExtraidos.parcelas && dadosExtraidos.parcelas.length > 0} />
                  {dadosExtraidos.parcelas && dadosExtraidos.parcelas.length > 0 && (
                    <p className="text-xs text-slate-500 mt-1">Data da última parcela selecionada</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">Cancelar</Button>
            <Button onClick={handleSalvar} disabled={criarTituloMutation.isPending} className="flex-1 bg-green-600 hover:bg-green-700">
              <CheckCircle className="w-4 h-4 mr-2" />
              {criarTituloMutation.isPending ? 'Salvando...' : 'Salvar Título'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}