import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatarValor } from '@/components/utils/formatters';
import InputValor from '@/components/ui/InputValor';
import CardDocumentoImportado from '../titulos/CardDocumentoImportado';
import { parseXMLNFe } from '../titulos/parseXMLNFe';

export default function UploadNFeIA({ onCancel }) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [documentos, setDocumentos] = useState([]);
  const [documentoSelecionado, setDocumentoSelecionado] = useState(null);
  const [parcelasPorDocumento, setParcelasPorDocumento] = useState({});
  const [processandoCNPJ, setProcessandoCNPJ] = useState(false);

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

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const buscarOuCriarCedente = async (dados) => {
    let cedente = cedentes.find(c => 
      c.documento === dados.cnpj || 
      c.nome?.toLowerCase() === dados.nome?.toLowerCase()
    );

    if (!cedente) {
      setProcessandoCNPJ(true);
      try {
        const apiResponse = await base44.functions.invoke('buscarDadosCNPJ', { cnpj: dados.cnpj });
        const dadosAPI = apiResponse.data;

        cedente = await base44.entities.Cedente.create({
          nome: dadosAPI.nome || dados.nome,
          razao_social: dadosAPI.razao_social,
          documento: dados.cnpj,
          segmento_cedente: 'Distribuidor',
          cnae_principal: dadosAPI.cnae_principal,
          cnae_descricao: dadosAPI.cnae_descricao,
          atividade_principal: dadosAPI.atividade_principal,
          endereco_logradouro: dadosAPI.endereco?.logradouro,
          endereco_numero: dadosAPI.endereco?.numero,
          endereco_complemento: dadosAPI.endereco?.complemento,
          endereco_bairro: dadosAPI.endereco?.bairro,
          endereco_cidade: dadosAPI.endereco?.cidade,
          endereco_uf: dadosAPI.endereco?.uf,
          endereco_cep: dadosAPI.endereco?.cep,
          endereco_completo: dadosAPI.endereco_completo,
          email_contato: dadosAPI.email,
          telefone_contato: dadosAPI.telefone1,
          limite_credito: 0,
          arquetipo_sugerido: 'Conservador Consistente',
          status_atividade: 'Ativo',
          health_cedente: 'Atenção',
          quantidade_sacados: 0,
          valor_em_aberto: 0,
          percentual_limite_utilizado: 0,
        });

        await refetchCedentes();
        toast.success(`Cedente "${cedente.nome}" criado automaticamente!`);
      } catch (error) {
        toast.error('Erro ao buscar dados do cedente via CNPJ');
      } finally {
        setProcessandoCNPJ(false);
      }
    }

    return cedente;
  };

  const buscarOuCriarSacado = async (dados, cedenteVinculado) => {
    const documentoLimpo = dados.cnpj?.replace(/\D/g, '') || '';
    
    let sacado = sacados.find(s => 
      s.documento?.replace(/\D/g, '') === documentoLimpo || 
      (s.nome?.toLowerCase() === dados.nome?.toLowerCase() && s.cedente_id === cedenteVinculado.id)
    );

    if (!sacado) {
      setProcessandoCNPJ(true);
      try {
        let dadosAPI = {};
        const isCNPJ = documentoLimpo.length === 14;
        
        // Só busca na API se for CNPJ (14 dígitos)
        if (isCNPJ) {
          try {
            const apiResponse = await base44.functions.invoke('buscarDadosCNPJ', { cnpj: documentoLimpo });
            dadosAPI = apiResponse.data || {};
          } catch (apiError) {
            console.log('API CNPJ não retornou dados, usando dados da NF');
          }
        }

        // Criar sacado com dados da API ou da NF
        sacado = await base44.entities.Sacado.create({
          nome: dadosAPI.nome || dados.nome || 'Sacado sem nome',
          razao_social: dadosAPI.razao_social || dados.nome,
          documento: documentoLimpo,
          cedente_id: cedenteVinculado.id,
          cedente_nome: cedenteVinculado.nome,
          cnae_principal: dadosAPI.cnae_principal || '',
          atividade_principal: dadosAPI.atividade_principal || '',
          endereco_logradouro: dadosAPI.endereco?.logradouro || dados.endereco?.logradouro || '',
          endereco_numero: dadosAPI.endereco?.numero || dados.endereco?.numero || '',
          endereco_cidade: dadosAPI.endereco?.cidade || dados.endereco?.cidade || '',
          endereco_uf: dadosAPI.endereco?.uf || dados.endereco?.uf || '',
          endereco_cep: dadosAPI.endereco?.cep || dados.endereco?.cep || '',
          endereco_completo: dadosAPI.endereco_completo || '',
          email_contato: dadosAPI.email || '',
          telefone_contato: dadosAPI.telefone1 || '',
          quantidade_titulos_total: 0,
          valor_em_aberto: 0,
          health_sacado: 'Saudável',
          health_cedente: cedenteVinculado.health_cedente,
        });

        await refetchSacados();
        toast.success(`Sacado "${sacado.nome}" criado automaticamente!`);
      } catch (error) {
        console.error('Erro ao criar sacado:', error);
        toast.error('Erro ao criar sacado: ' + error.message);
      } finally {
        setProcessandoCNPJ(false);
      }
    }

    return sacado;
  };

  const processarArquivo = async (file) => {
    const tipoArquivo = file.name.endsWith('.xml') ? 'XML' : 'PDF';
    const docId = `doc-${Date.now()}-${Math.random()}`;

    setDocumentos(prev => [...prev, {
      id: docId,
      nome_arquivo: file.name,
      tipo_arquivo: tipoArquivo,
      status: 'Processando',
    }]);

    try {
      if (tipoArquivo === 'XML') {
        const texto = await file.text();
        const dadosNFe = await parseXMLNFe(texto);

        if (dadosNFe.status === 'Erro') {
          throw new Error(dadosNFe.erro);
        }

        const cedente = await buscarOuCriarCedente({
          cnpj: dadosNFe.cedente_cnpj,
          nome: dadosNFe.cedente_nome,
        });

        const sacado = await buscarOuCriarSacado({
          cnpj: dadosNFe.sacado_cnpj,
          nome: dadosNFe.sacado_nome,
        }, cedente);

        setDocumentos(prev => prev.map(d => 
          d.id === docId 
            ? {
                ...d,
                ...dadosNFe,
                cedente_id: cedente?.id,
                sacado_id: sacado?.id,
                status: 'OK'
              }
            : d
        ));

        // Selecionar automaticamente o documento e preencher formulário
        setTimeout(() => {
          setDocumentoSelecionado(docId);
          setNumeroTitulo(dadosNFe.numero_nf || '');
          setCedenteId(cedente?.id || '');
          setSacadoId(sacado?.id || '');
          setValorNominal(dadosNFe.valor_total || 0);
          setDataEmissao(dadosNFe.data_emissao || '');
          const ultimaParcela = dadosNFe.parcelas?.sort((a, b) => 
            new Date(b.data_vencimento) - new Date(a.data_vencimento)
          )[0];
          setDataVencimento(ultimaParcela?.data_vencimento || dadosNFe.data_emissao || '');
          setParcelasPorDocumento(prev => ({ 
            ...prev, 
            [docId]: dadosNFe.parcelas?.map((_, i) => i) || [] 
          }));
        }, 100);

      } else {
        // Upload e processamento com IA para PDF/imagem
        const { file_url } = await base44.integrations.Core.UploadFile({ file });

        const prompt = `
Analise este documento de Nota Fiscal COM EXTREMA PRECISÃO e extraia:

**NOTA FISCAL:**
- Número da NF
- Série da NF
- Data de emissão (formato YYYY-MM-DD)
- Valor total

**EMITENTE (Cedente):**
- CNPJ (apenas números)
- Razão Social
- Nome Fantasia
- Endereço: logradouro, número, bairro, cidade, UF, CEP

**DESTINATÁRIO (Sacado):**
- CNPJ ou CPF (apenas números)
- Razão Social ou Nome
- Endereço: logradouro, número, bairro, cidade, UF, CEP

**DUPLICATAS/PARCELAS:**
- Para cada duplicata: número, valor, data de vencimento (YYYY-MM-DD)

**ITENS/PRODUTOS:**
- Liste os 5 principais itens/produtos/serviços (descrição resumida)

Seja PRECISO nas datas e valores.
        `;

        const response = await base44.integrations.Core.InvokeLLM({
          prompt,
          file_urls: [file_url],
          response_json_schema: {
            type: "object",
            properties: {
              numero_nf: { type: "string" },
              serie_nf: { type: "string" },
              data_emissao: { type: "string" },
              valor_total: { type: "number" },
              cedente_cnpj: { type: "string" },
              cedente_nome: { type: "string" },
              cedente_endereco: {
                type: "object",
                properties: {
                  logradouro: { type: "string" },
                  numero: { type: "string" },
                  cidade: { type: "string" },
                  uf: { type: "string" },
                  cep: { type: "string" }
                }
              },
              sacado_cnpj: { type: "string" },
              sacado_nome: { type: "string" },
              sacado_endereco: {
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
                    numero_parcela: { type: "string" },
                    valor: { type: "number" },
                    data_vencimento: { type: "string" }
                  }
                }
              },
              itens_principais: {
                type: "array",
                items: { type: "string" }
              }
            }
          }
        });

        const cedente = await buscarOuCriarCedente({
          cnpj: response.cedente_cnpj,
          nome: response.cedente_nome,
        });

        const sacado = await buscarOuCriarSacado({
          cnpj: response.sacado_cnpj,
          nome: response.sacado_nome,
        }, cedente);

        setDocumentos(prev => prev.map(d => 
          d.id === docId 
            ? {
                ...d,
                ...response,
                cedente_id: cedente?.id,
                sacado_id: sacado?.id,
                cedente_dados: response.cedente_endereco,
                sacado_dados: response.sacado_endereco,
                tipo_arquivo: tipoArquivo,
                status: 'OK'
              }
            : d
        ));

        // Selecionar automaticamente o documento e preencher formulário
        setTimeout(() => {
          setDocumentoSelecionado(docId);
          setNumeroTitulo(response.numero_nf || '');
          setCedenteId(cedente?.id || '');
          setSacadoId(sacado?.id || '');
          setValorNominal(response.valor_total || 0);
          setDataEmissao(response.data_emissao || '');
          const ultimaParcela = response.parcelas?.sort((a, b) => 
            new Date(b.data_vencimento) - new Date(a.data_vencimento)
          )[0];
          setDataVencimento(ultimaParcela?.data_vencimento || response.data_emissao || '');
          setParcelasPorDocumento(prev => ({ 
            ...prev, 
            [docId]: response.parcelas?.map((_, i) => i) || [] 
          }));
        }, 100);
      }

      return docId;
    } catch (error) {
      console.error('Erro ao processar arquivo:', error);
      setDocumentos(prev => prev.map(d => 
        d.id === docId ? { ...d, status: 'Erro', erro: error.message } : d
      ));
      toast.error(`Erro ao processar ${file.name}`);
      return null;
    }
  };

  const handleUploadMultiplo = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);

    for (const file of files) {
      await processarArquivo(file);
    }

    setUploading(false);
    toast.success(`${files.length} arquivo(s) processado(s)!`);
  };

  const handleParcelasChange = (docId, parcelas) => {
    setParcelasPorDocumento(prev => ({ ...prev, [docId]: parcelas }));
    selecionarDocumento(docId, parcelas);
  };

  const selecionarDocumento = (docId, parcelas = []) => {
    const doc = documentos.find(d => d.id === docId);
    if (!doc) return;

    const parcelasSelecionadas = doc.parcelas?.filter((_, idx) => parcelas.includes(idx)) || [];
    const valorTotal = parcelasSelecionadas.length > 0
      ? parcelasSelecionadas.reduce((sum, p) => sum + (p.valor || 0), 0)
      : doc.valor_total || 0;
    
    const ultimaData = parcelasSelecionadas.length > 0
      ? parcelasSelecionadas.sort((a, b) => new Date(b.data_vencimento) - new Date(a.data_vencimento))[0]?.data_vencimento
      : doc.data_emissao;

    setDocumentoSelecionado(docId);
    setNumeroTitulo(doc.numero_nf || doc.numero_titulo || '');
    setCedenteId(doc.cedente_id || '');
    setSacadoId(doc.sacado_id || '');
    setValorNominal(valorTotal);
    setDataEmissao(doc.data_emissao || '');
    setDataVencimento(ultimaData || doc.data_emissao || '');
  };

  const criarTituloMutation = useMutation({
    mutationFn: async (data) => {
      const valorEmAberto = ['Aberto', 'Em Atraso'].includes(data.status) ? data.valor_nominal : 0;
      
      const titulo = await base44.entities.Titulo.create({
        ...data,
        valor_em_aberto: valorEmAberto
      });
      
      // Criar parcelas
      if (data.parcelas && data.parcelas.length > 0) {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        
        const parcelasParaCriar = data.parcelas.map(p => {
          const dataVenc = new Date(p.data_vencimento);
          const diasAteVencimento = Math.ceil((dataVenc - hoje) / (1000 * 60 * 60 * 24));
          const statusParcela = dataVenc < hoje ? 'Em Atraso' : 'Aberta';
          
          return {
            titulo_id: titulo.id,
            numero_parcela: p.numero_parcela,
            valor: p.valor,
            data_vencimento: p.data_vencimento,
            status: statusParcela,
            dias_ate_vencimento: diasAteVencimento
          };
        });
        
        await Promise.all(
          parcelasParaCriar.map(parcela => base44.entities.Parcela.create(parcela))
        );
        
        // Recalcular health do sacado se houver parcela vencida
        const parcelasVencidas = parcelasParaCriar.filter(p => p.status === 'Em Atraso');
        if (parcelasVencidas.length > 0) {
          const { recalcularMetricasSacado, recalcularMetricasCedente } = await import('@/components/utils/consistenciaDados');
          await recalcularMetricasSacado(data.sacado_id);
          await recalcularMetricasCedente(data.cedente_id);
        }
      } else {
        // Se não houver parcelas, criar uma parcela única como fallback
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        const dataVenc = new Date(data.data_vencimento);
        const diasAteVencimento = Math.ceil((dataVenc - hoje) / (1000 * 60 * 60 * 24));
        const statusParcela = dataVenc < hoje ? 'Em Atraso' : 'Aberta';
        
        await base44.entities.Parcela.create({
          titulo_id: titulo.id,
          numero_parcela: 1,
          valor: data.valor_nominal,
          data_vencimento: data.data_vencimento,
          status: statusParcela,
          dias_ate_vencimento: diasAteVencimento
        });
        
        // Recalcular health se parcela vencida
        if (statusParcela === 'Em Atraso') {
          const { recalcularMetricasSacado, recalcularMetricasCedente } = await import('@/components/utils/consistenciaDados');
          await recalcularMetricasSacado(data.sacado_id);
          await recalcularMetricasCedente(data.cedente_id);
        }
      }
      
      // Atualizar cedente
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
      }

      // Atualizar sacado
      const sacado = sacados.find(s => s.id === data.sacado_id);
      if (sacado) {
        const novoValorAbertoSacado = (sacado.valor_em_aberto || 0) + valorEmAberto;
        await base44.entities.Sacado.update(sacado.id, {
          valor_em_aberto: novoValorAbertoSacado,
          quantidade_titulos_total: (sacado.quantidade_titulos_total || 0) + 1
        });
      }

      // Gerar oportunidades comerciais após criar título
      try {
        await base44.functions.invoke('gerarOportunidadesComerciais', {});
      } catch (error) {
        console.log('Oportunidades serão geradas em background');
      }
      
      return titulo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      toast.success('Título criado com sucesso!');
      
      // Limpar seleção mas manter documentos
      setDocumentoSelecionado(null);
      setNumeroTitulo('');
      setCedenteId('');
      setSacadoId('');
      setValorNominal(0);
      setDataEmissao('');
      setDataVencimento('');
    },
    onError: () => {
      toast.error('Erro ao criar título');
    },
  });

  const handleSalvar = async () => {
    if (!numeroTitulo || !valorNominal || !dataVencimento) {
      toast.error('Preencha número, valor e data de vencimento');
      return;
    }

    if (!cedenteId || !sacadoId) {
      toast.error('Selecione o cedente e o sacado');
      return;
    }

    const doc = documentos.find(d => d.id === documentoSelecionado);
    const parcelasSelecionadas = parcelasPorDocumento[documentoSelecionado] || [];
    const parcelasData = doc?.parcelas
      ?.filter((_, idx) => parcelasSelecionadas.includes(idx))
      .map(p => ({
        numero_parcela: p.numero_parcela,
        valor: p.valor,
        data_vencimento: p.data_vencimento
      })) || [];

    criarTituloMutation.mutate({
      numero_titulo: numeroTitulo,
      cedente_id: cedenteId,
      sacado_id: sacadoId,
      valor_nominal: valorNominal,
      data_emissao: dataEmissao || new Date().toISOString().split('T')[0],
      data_vencimento: dataVencimento,
      status: 'Aberto',
      status_oportunidade: 'Operação já realizada',
      parcelas: parcelasData
    });
  };

  return (
    <div className="space-y-6">
      <Card className="border-2 border-dashed border-blue-300 bg-gradient-to-br from-blue-50 to-white">
        <CardContent className="p-6">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
              <FileText className="w-8 h-8 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-lg">Upload de NF com IA</h3>
              <p className="text-sm text-slate-600 mt-1">
                Aceita <strong>NF-e em PDF, XML</strong> (preferencial), imagens e mais
              </p>
              <p className="text-xs text-blue-600 mt-2">
                ✨ XML de NF-e é o formato ideal para extração precisa de dados
              </p>
            </div>

            <input 
              type="file" 
              id="upload-files" 
              className="hidden" 
              onChange={handleUploadMultiplo}
              disabled={uploading || processandoCNPJ}
              multiple
              accept=".pdf,.xml,.png,.jpg,.jpeg"
            />
            
            <label htmlFor="upload-files">
              <Button 
                type="button" 
                className="bg-blue-600 hover:bg-blue-700 w-full md:w-auto px-8" 
                disabled={uploading || processandoCNPJ}
                asChild
              >
                <span>
                  {uploading || processandoCNPJ ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processando...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Selecionar Arquivos
                    </>
                  )}
                </span>
              </Button>
            </label>
          </div>
        </CardContent>
      </Card>

      {documentos.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg text-slate-900">
              Documentos Importados ({documentos.length})
            </h3>
            <Badge variant="outline" className="text-sm">
              {documentos.filter(d => d.status === 'OK').length} processados
            </Badge>
          </div>

          {documentos.map((doc) => (
            <CardDocumentoImportado
              key={doc.id}
              documento={doc}
              onParcelasChange={handleParcelasChange}
            />
          ))}
        </div>
      )}

      {documentoSelecionado && (
        <>
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                Dados do Título
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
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
                      {cedentes.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Sacado</Label>
                  <Select value={sacadoId} onValueChange={setSacadoId}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {sacados.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Valor Total</Label>
                <InputValor value={valorNominal} onChange={setValorNominal} />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Data Emissão</Label>
                  <Input type="date" value={dataEmissao} onChange={(e) => setDataEmissao(e.target.value)} />
                </div>
                <div>
                  <Label>Data Vencimento</Label>
                  <Input type="date" value={dataVencimento} onChange={(e) => setDataVencimento(e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancelar
            </Button>
            <Button 
              onClick={handleSalvar} 
              disabled={criarTituloMutation.isPending} 
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              {criarTituloMutation.isPending ? 'Salvando...' : 'Salvar Título'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}