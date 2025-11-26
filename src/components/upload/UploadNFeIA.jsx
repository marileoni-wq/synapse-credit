import React, { useState, useEffect } from 'react';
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
import { parseXMLNFe } from '../titulos/parseXMLNFe';

export default function UploadNFeIA({ onCancel }) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [documentoProcessado, setDocumentoProcessado] = useState(null);
  const [erro, setErro] = useState(null);

  // Campos do formulário
  const [numeroTitulo, setNumeroTitulo] = useState('');
  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [valorNominal, setValorNominal] = useState(0);
  const [dataEmissao, setDataEmissao] = useState('');
  const [dataVencimento, setDataVencimento] = useState('');
  const [parcelasSelecionadas, setParcelasSelecionadas] = useState([]);

  const { data: cedentes = [], refetch: refetchCedentes } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [], refetch: refetchSacados } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  // Buscar cedente por CNPJ na lista atualizada
  const buscarCedentePorCNPJ = (cnpj, listaCedentes) => {
    if (!cnpj) return null;
    const cnpjLimpo = cnpj.replace(/\D/g, '');
    return listaCedentes.find(c => {
      const cDoc = c.documento?.replace(/\D/g, '') || '';
      return cDoc === cnpjLimpo;
    });
  };

  // Buscar sacado por CNPJ na lista atualizada
  const buscarSacadoPorCNPJ = (cnpj, listaSacados) => {
    if (!cnpj) return null;
    const cnpjLimpo = cnpj.replace(/\D/g, '');
    return listaSacados.find(s => {
      const sDoc = s.documento?.replace(/\D/g, '') || '';
      return sDoc === cnpjLimpo;
    });
  };

  // Criar cedente se não existir
  const criarCedenteSePreciso = async (dados) => {
    const cnpjLimpo = dados.cnpj?.replace(/\D/g, '') || '';
    
    // Buscar na lista atual
    let cedente = buscarCedentePorCNPJ(cnpjLimpo, cedentes);
    if (cedente) return cedente;

    // Não existe, criar
    if (!cnpjLimpo && !dados.nome) return null;

    try {
      cedente = await base44.entities.Cedente.create({
        nome: dados.nome || dados.razao_social || 'Cedente NF-e',
        razao_social: dados.razao_social || dados.nome || '',
        documento: cnpjLimpo,
        segmento_cedente: 'Distribuidor',
        endereco_logradouro: dados.logradouro || '',
        endereco_numero: dados.numero || '',
        endereco_complemento: dados.complemento || '',
        endereco_bairro: dados.bairro || '',
        endereco_cidade: dados.cidade || '',
        endereco_uf: dados.uf || '',
        endereco_cep: dados.cep || '',
        email_contato: dados.email || '',
        telefone_contato: dados.telefone || '',
        limite_credito: 0,
        status_atividade: 'Ativo',
        health_cedente: 'Atenção',
        valor_em_aberto: 0,
      });
      
      toast.success(`Cedente "${cedente.nome}" criado!`);
      return cedente;
    } catch (error) {
      console.error('Erro ao criar cedente:', error);
      return null;
    }
  };

  // Criar sacado se não existir
  const criarSacadoSePreciso = async (dados, cedenteVinculado) => {
    if (!cedenteVinculado) return null;
    
    const docLimpo = dados.cnpj?.replace(/\D/g, '') || '';
    
    // Buscar na lista atual
    let sacado = buscarSacadoPorCNPJ(docLimpo, sacados);
    if (sacado) return sacado;

    // Não existe, criar
    if (!docLimpo && !dados.nome) return null;

    try {
      sacado = await base44.entities.Sacado.create({
        nome: dados.nome || dados.razao_social || 'Sacado NF-e',
        razao_social: dados.razao_social || dados.nome || '',
        documento: docLimpo,
        cedente_id: cedenteVinculado.id,
        cedente_nome: cedenteVinculado.nome,
        endereco_logradouro: dados.logradouro || '',
        endereco_numero: dados.numero || '',
        endereco_complemento: dados.complemento || '',
        endereco_bairro: dados.bairro || '',
        endereco_cidade: dados.cidade || '',
        endereco_uf: dados.uf || '',
        endereco_cep: dados.cep || '',
        email_contato: dados.email || '',
        telefone_contato: dados.telefone || '',
        valor_em_aberto: 0,
        health_sacado: 'Atenção',
      });
      
      toast.success(`Sacado "${sacado.nome}" criado!`);
      return sacado;
    } catch (error) {
      console.error('Erro ao criar sacado:', error);
      return null;
    }
  };

  // Processar arquivo XML
  const processarXML = async (file) => {
    const texto = await file.text();
    const dadosNFe = await parseXMLNFe(texto);

    if (dadosNFe.status === 'Erro') {
      throw new Error(dadosNFe.erro || 'Erro ao processar XML');
    }

    // Criar cedente e sacado
    const cedente = await criarCedenteSePreciso({
      cnpj: dadosNFe.cedente_cnpj,
      nome: dadosNFe.cedente_nome,
      ...dadosNFe.cedente_dados,
    });

    const sacado = await criarSacadoSePreciso({
      cnpj: dadosNFe.sacado_cnpj,
      nome: dadosNFe.sacado_nome,
      ...dadosNFe.sacado_dados,
    }, cedente);

    // Refetch das listas
    await Promise.all([refetchCedentes(), refetchSacados()]);

    return {
      ...dadosNFe,
      cedente_id: cedente?.id,
      sacado_id: sacado?.id,
    };
  };

  // Processar arquivo PDF com IA
  const processarPDF = async (file) => {
    console.log('📤 Iniciando upload do arquivo PDF...');
    const uploadResult = await base44.integrations.Core.UploadFile({ file });
    const file_url = uploadResult.file_url;
    console.log('✅ Arquivo enviado, URL:', file_url);

    console.log('🤖 Extraindo dados do PDF com IA...');
    
    // Usar ExtractDataFromUploadedFile que suporta PDF
    const extractResult = await base44.integrations.Core.ExtractDataFromUploadedFile({
      file_url: file_url,
      json_schema: {
        type: "object",
        properties: {
          numero_nf: { type: "string", description: "Número da nota fiscal" },
          serie_nf: { type: "string", description: "Série da nota fiscal" },
          data_emissao: { type: "string", description: "Data de emissão no formato YYYY-MM-DD" },
          valor_total: { type: "number", description: "Valor total da nota fiscal" },
          cedente_cnpj: { type: "string", description: "CNPJ do emitente (apenas números)" },
          cedente_nome: { type: "string", description: "Razão social ou nome do emitente" },
          cedente_logradouro: { type: "string", description: "Logradouro do emitente" },
          cedente_numero: { type: "string", description: "Número do endereço do emitente" },
          cedente_complemento: { type: "string", description: "Complemento do endereço do emitente" },
          cedente_bairro: { type: "string", description: "Bairro do emitente" },
          cedente_cidade: { type: "string", description: "Cidade do emitente" },
          cedente_uf: { type: "string", description: "UF do emitente" },
          cedente_cep: { type: "string", description: "CEP do emitente" },
          cedente_telefone: { type: "string", description: "Telefone do emitente" },
          cedente_email: { type: "string", description: "Email do emitente" },
          sacado_cnpj: { type: "string", description: "CNPJ ou CPF do destinatário (apenas números)" },
          sacado_nome: { type: "string", description: "Razão social ou nome do destinatário" },
          sacado_logradouro: { type: "string", description: "Logradouro do destinatário" },
          sacado_numero: { type: "string", description: "Número do endereço do destinatário" },
          sacado_complemento: { type: "string", description: "Complemento do endereço do destinatário" },
          sacado_bairro: { type: "string", description: "Bairro do destinatário" },
          sacado_cidade: { type: "string", description: "Cidade do destinatário" },
          sacado_uf: { type: "string", description: "UF do destinatário" },
          sacado_cep: { type: "string", description: "CEP do destinatário" },
          sacado_telefone: { type: "string", description: "Telefone do destinatário" },
          sacado_email: { type: "string", description: "Email do destinatário" },
          parcelas: {
            type: "array",
            description: "Lista de duplicatas/parcelas de pagamento",
            items: {
              type: "object",
              properties: {
                numero_parcela: { type: "string", description: "Número da parcela" },
                valor: { type: "number", description: "Valor da parcela" },
                data_vencimento: { type: "string", description: "Data de vencimento no formato YYYY-MM-DD" }
              }
            }
          }
        }
      }
    });

    console.log('✅ Resultado da extração:', extractResult);
    
    if (extractResult.status === 'error') {
      throw new Error(extractResult.details || 'Erro ao extrair dados do PDF');
    }

    const response = extractResult.output || {};
    console.log('✅ Dados extraídos:', response);

    // Criar cedente e sacado com TODOS os dados extraídos
    const cedente = await criarCedenteSePreciso({
      cnpj: response.cedente_cnpj,
      nome: response.cedente_nome,
      razao_social: response.cedente_nome,
      logradouro: response.cedente_logradouro,
      numero: response.cedente_numero,
      complemento: response.cedente_complemento,
      bairro: response.cedente_bairro,
      cidade: response.cedente_cidade,
      uf: response.cedente_uf,
      cep: response.cedente_cep,
      telefone: response.cedente_telefone,
      email: response.cedente_email,
    });

    const sacado = await criarSacadoSePreciso({
      cnpj: response.sacado_cnpj,
      nome: response.sacado_nome,
      razao_social: response.sacado_nome,
      logradouro: response.sacado_logradouro,
      numero: response.sacado_numero,
      complemento: response.sacado_complemento,
      bairro: response.sacado_bairro,
      cidade: response.sacado_cidade,
      uf: response.sacado_uf,
      cep: response.sacado_cep,
      telefone: response.sacado_telefone,
      email: response.sacado_email,
    }, cedente);

    // Refetch das listas
    await Promise.all([refetchCedentes(), refetchSacados()]);

    return {
      ...response,
      cedente_id: cedente?.id,
      sacado_id: sacado?.id,
    };
  };

  // Handler de upload
  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErro(null);
    setDocumentoProcessado(null);

    try {
      const isXML = file.name.toLowerCase().endsWith('.xml');
      const dados = isXML ? await processarXML(file) : await processarPDF(file);

      setDocumentoProcessado(dados);

      // Preencher formulário automaticamente
      setNumeroTitulo(dados.numero_nf || '');
      setValorNominal(dados.valor_total || 0);
      setDataEmissao(dados.data_emissao || '');
      
      // Data de vencimento: última parcela ou data de emissão
      const ultimaParcela = dados.parcelas?.sort((a, b) => 
        new Date(b.data_vencimento) - new Date(a.data_vencimento)
      )[0];
      setDataVencimento(ultimaParcela?.data_vencimento || dados.data_emissao || '');
      
      // Selecionar todas as parcelas por padrão
      setParcelasSelecionadas(dados.parcelas?.map((_, i) => i) || []);

      // IDs do cedente e sacado
      setCedenteId(dados.cedente_id || '');
      setSacadoId(dados.sacado_id || '');

      toast.success('NF-e processada com sucesso!');
    } catch (error) {
      console.error('Erro ao processar:', error);
      setErro(error.message || 'Erro ao processar arquivo');
      toast.error('Erro ao processar arquivo');
    } finally {
      setUploading(false);
      // Limpar input para permitir reupload do mesmo arquivo
      e.target.value = '';
    }
  };

  // Atualizar cedente/sacado quando as listas forem atualizadas
  useEffect(() => {
    if (!documentoProcessado) return;

    // Se não tiver cedenteId mas tiver CNPJ, buscar na lista atualizada
    if (!cedenteId && documentoProcessado.cedente_cnpj) {
      const cedente = buscarCedentePorCNPJ(documentoProcessado.cedente_cnpj, cedentes);
      if (cedente) setCedenteId(cedente.id);
    }

    // Se não tiver sacadoId mas tiver CNPJ, buscar na lista atualizada
    if (!sacadoId && documentoProcessado.sacado_cnpj) {
      const sacado = buscarSacadoPorCNPJ(documentoProcessado.sacado_cnpj, sacados);
      if (sacado) setSacadoId(sacado.id);
    }
  }, [cedentes, sacados, documentoProcessado, cedenteId, sacadoId]);

  // Mutation para criar título
  const criarTituloMutation = useMutation({
    mutationFn: async (data) => {
      const valorEmAberto = data.valor_nominal;
      
      // Criar título
      const titulo = await base44.entities.Titulo.create({
        numero_titulo: data.numero_titulo,
        cedente_id: data.cedente_id,
        sacado_id: data.sacado_id,
        valor_nominal: data.valor_nominal,
        valor_em_aberto: valorEmAberto,
        data_emissao: data.data_emissao,
        data_vencimento: data.data_vencimento,
        status: 'Aberto',
        status_oportunidade: 'Operação já realizada',
      });
      
      // Criar parcelas
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      
      if (data.parcelas && data.parcelas.length > 0) {
        for (const p of data.parcelas) {
          const dataVenc = new Date(p.data_vencimento);
          await base44.entities.Parcela.create({
            titulo_id: titulo.id,
            numero_parcela: p.numero_parcela || 1,
            valor: p.valor,
            data_vencimento: p.data_vencimento,
            status: dataVenc < hoje ? 'Em Atraso' : 'Aberta',
            dias_ate_vencimento: Math.ceil((dataVenc - hoje) / (1000 * 60 * 60 * 24))
          });
        }
      } else {
        // Parcela única
        const dataVenc = new Date(data.data_vencimento);
        await base44.entities.Parcela.create({
          titulo_id: titulo.id,
          numero_parcela: 1,
          valor: data.valor_nominal,
          data_vencimento: data.data_vencimento,
          status: dataVenc < hoje ? 'Em Atraso' : 'Aberta',
          dias_ate_vencimento: Math.ceil((dataVenc - hoje) / (1000 * 60 * 60 * 24))
        });
      }

      // Atualizar valor em aberto do cedente e sacado
      const cedente = cedentes.find(c => c.id === data.cedente_id);
      if (cedente) {
        await base44.entities.Cedente.update(cedente.id, {
          valor_em_aberto: (cedente.valor_em_aberto || 0) + valorEmAberto,
          data_ultima_operacao: new Date().toISOString().split('T')[0]
        });
      }

      const sacado = sacados.find(s => s.id === data.sacado_id);
      if (sacado) {
        await base44.entities.Sacado.update(sacado.id, {
          valor_em_aberto: (sacado.valor_em_aberto || 0) + valorEmAberto,
          quantidade_titulos_total: (sacado.quantidade_titulos_total || 0) + 1
        });
      }

      // CRÍTICO: Verificar bloqueio e recalcular métricas após criar título
      const { recalcularMetricasSacado, recalcularMetricasCedente } = await import('@/components/utils/consistenciaDados');
      
      // Recalcular sacado (verifica bloqueio por parcelas em atraso)
      if (data.sacado_id) {
        await recalcularMetricasSacado(data.sacado_id);
      }
      
      // Recalcular cedente (verifica bloqueio por sacados críticos)
      if (data.cedente_id) {
        await recalcularMetricasCedente(data.cedente_id);
      }
      
      return titulo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      toast.success('Título criado com sucesso!');
      
      // Limpar tudo
      setDocumentoProcessado(null);
      setNumeroTitulo('');
      setCedenteId('');
      setSacadoId('');
      setValorNominal(0);
      setDataEmissao('');
      setDataVencimento('');
      setParcelasSelecionadas([]);
    },
    onError: (error) => {
      console.error('Erro ao criar título:', error);
      toast.error('Erro ao criar título');
    },
  });

  const handleSalvar = () => {
    if (!numeroTitulo || !valorNominal || !dataVencimento) {
      toast.error('Preencha número, valor e data de vencimento');
      return;
    }

    if (!cedenteId || !sacadoId) {
      toast.error('Selecione o cedente e o sacado');
      return;
    }

    const parcelasData = documentoProcessado?.parcelas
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
      parcelas: parcelasData
    });
  };

  return (
    <div className="space-y-6">
      {/* Área de Upload */}
      <Card className="border-2 border-dashed border-blue-300 bg-gradient-to-br from-blue-50 to-white">
        <CardContent className="p-6">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
              <FileText className="w-8 h-8 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-lg">Upload de NF-e</h3>
              <p className="text-sm text-slate-600 mt-1">
                Aceita <strong>XML</strong> (ideal) ou <strong>PDF</strong>
              </p>
            </div>

            <input 
              type="file" 
              id="upload-nfe" 
              className="hidden" 
              onChange={handleUpload}
              disabled={uploading}
              accept=".pdf,.xml"
            />
            
            <label htmlFor="upload-nfe">
              <Button 
                type="button" 
                className="bg-blue-600 hover:bg-blue-700 w-full md:w-auto px-8" 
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
                      Selecionar Arquivo
                    </>
                  )}
                </span>
              </Button>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Erro */}
      {erro && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3 text-red-700">
              <AlertCircle className="w-5 h-5" />
              <span>{erro}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Documento Processado */}
      {documentoProcessado && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-green-800">NF-e processada!</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2 text-sm text-green-700">
                  <div>NF: <strong>{documentoProcessado.numero_nf}</strong></div>
                  <div>Valor: <strong>{formatarValor(documentoProcessado.valor_total)}</strong></div>
                  <div>Cedente: <strong>{documentoProcessado.cedente_nome?.substring(0, 20)}</strong></div>
                  <div>Sacado: <strong>{documentoProcessado.sacado_nome?.substring(0, 20)}</strong></div>
                </div>
                {documentoProcessado.parcelas?.length > 0 && (
                  <p className="text-xs text-green-600 mt-2">
                    {documentoProcessado.parcelas.length} parcela(s) encontrada(s)
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Formulário de Edição */}
      {documentoProcessado && (
        <>
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                Confirmar Dados do Título
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <div>
                <Label>Número do Título/NF</Label>
                <Input value={numeroTitulo} onChange={(e) => setNumeroTitulo(e.target.value)} />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Cedente {!cedenteId && <span className="text-red-500">*</span>}</Label>
                  <Select value={cedenteId} onValueChange={setCedenteId}>
                    <SelectTrigger className={!cedenteId ? 'border-red-300' : ''}>
                      <SelectValue placeholder="Selecione o cedente" />
                    </SelectTrigger>
                    <SelectContent>
                      {cedentes.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {documentoProcessado.cedente_cnpj && !cedenteId && (
                    <p className="text-xs text-amber-600 mt-1">
                      CNPJ: {documentoProcessado.cedente_cnpj} - selecione ou aguarde criação
                    </p>
                  )}
                </div>
                <div>
                  <Label>Sacado {!sacadoId && <span className="text-red-500">*</span>}</Label>
                  <Select value={sacadoId} onValueChange={setSacadoId}>
                    <SelectTrigger className={!sacadoId ? 'border-red-300' : ''}>
                      <SelectValue placeholder="Selecione o sacado" />
                    </SelectTrigger>
                    <SelectContent>
                      {sacados.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {documentoProcessado.sacado_cnpj && !sacadoId && (
                    <p className="text-xs text-amber-600 mt-1">
                      CNPJ: {documentoProcessado.sacado_cnpj} - selecione ou aguarde criação
                    </p>
                  )}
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

              {/* Parcelas */}
              {documentoProcessado.parcelas?.length > 1 && (
                <div>
                  <Label className="mb-2 block">Parcelas ({documentoProcessado.parcelas.length})</Label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {documentoProcessado.parcelas.map((p, idx) => (
                      <label key={idx} className="flex items-center gap-3 p-2 bg-slate-50 rounded cursor-pointer hover:bg-slate-100">
                        <input 
                          type="checkbox" 
                          checked={parcelasSelecionadas.includes(idx)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setParcelasSelecionadas(prev => [...prev, idx]);
                            } else {
                              setParcelasSelecionadas(prev => prev.filter(i => i !== idx));
                            }
                          }}
                          className="rounded"
                        />
                        <span className="text-sm">
                          Parcela {p.numero_parcela} - {formatarValor(p.valor)} - Venc: {p.data_vencimento}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancelar
            </Button>
            <Button 
              onClick={handleSalvar} 
              disabled={criarTituloMutation.isPending || !cedenteId || !sacadoId} 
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