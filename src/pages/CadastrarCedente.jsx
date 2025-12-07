import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Save, Building2, Search } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "../components/navigation/PageHeader";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import InputValor from "@/components/ui/InputValor";
import InputCNPJ from "@/components/ui/InputCNPJ";
import { formatarTelefone } from "@/components/utils/formatters";

export default function CadastrarCedente() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const [nome, setNome] = useState('');
  const [documento, setDocumento] = useState('');
  const [segmentoCedente, setSegmentoCedente] = useState('');
  const [limiteCredito, setLimiteCredito] = useState(0);
  const [faturamentoMensal, setFaturamentoMensal] = useState(0);
  const [emailContato, setEmailContato] = useState('');
  const [telefoneContato, setTelefoneContato] = useState('');
  const [gestorResponsavel, setGestorResponsavel] = useState('');
  const [statusAtividade, setStatusAtividade] = useState('Ativo');
  const [arquetipo, setArquetipo] = useState('Conservador Consistente');
  const [analisandoRisco, setAnalisandoRisco] = useState(false);
  const [analiseRisco, setAnaliseRisco] = useState(null);

  const [razaoSocial, setRazaoSocial] = useState('');
  const [enderecoLogradouro, setEnderecoLogradouro] = useState('');
  const [enderecoNumero, setEnderecoNumero] = useState('');
  const [enderecoComplemento, setEnderecoComplemento] = useState('');
  const [enderecoBairro, setEnderecoBairro] = useState('');
  const [enderecoCidade, setEnderecoCidade] = useState('');
  const [enderecoUf, setEnderecoUf] = useState('');
  const [enderecoCep, setEnderecoCep] = useState('');
  const [cnae, setCnae] = useState('');
  const [cnaeDescricao, setCnaeDescricao] = useState('');
  const [dadosAPI, setDadosAPI] = useState(null);

  const buscarDadosCNPJ = async (cnpj) => {
    if (!cnpj || cnpj.replace(/\D/g, '').length < 14) return;

    try {
      const response = await base44.functions.invoke('buscarDadosCNPJ', { cnpj });
      const dados = response.data;
      
      setNome(dados.nome || '');
      setRazaoSocial(dados.razao_social || '');
      setEmailContato(dados.email || '');
      setTelefoneContato(dados.telefone1 || '');
      setCnae(dados.cnae_principal || '');
      setCnaeDescricao(dados.cnae_descricao || '');
      setEnderecoLogradouro(dados.endereco?.logradouro || '');
      setEnderecoNumero(dados.endereco?.numero || '');
      setEnderecoComplemento(dados.endereco?.complemento || '');
      setEnderecoBairro(dados.endereco?.bairro || '');
      setEnderecoCidade(dados.endereco?.cidade || '');
      setEnderecoUf(dados.endereco?.uf || '');
      setEnderecoCep(dados.endereco?.cep || '');
      
      setDadosAPI({
        razao_social_api: dados.razao_social || '',
        cnae_principal: dados.cnae_principal || '',
        atividade_principal: dados.atividade_principal || '',
        endereco_completo: dados.endereco_completo || ''
      });
      
      toast.success('Dados da empresa carregados!');
    } catch (error) {
      console.error('Erro ao buscar CNPJ:', error);
    }
  };

  const analisarRiscoCNAE = async () => {
    if (!documento) {
      toast.error('Informe o CNPJ para analisar o risco do segmento');
      return;
    }

    setAnalisandoRisco(true);
    try {
      const response = await base44.functions.invoke('analisarRiscoCNAE', { cnpj: documento });
      setAnaliseRisco(response.data);
      toast.success('Análise de risco concluída!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao analisar risco do segmento');
    } finally {
      setAnalisandoRisco(false);
    }
  };

  const criarCedenteMutation = useMutation({
    mutationFn: async (data) => {
      const cedente = await base44.entities.Cedente.create(data);
      
      // Calcular health inicial via healthEngine
      await base44.functions.invoke('healthEngine', {
        tipo: 'cedente',
        entidade_id: cedente.id
      });
      
      return cedente;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      toast.success('Cedente cadastrado com sucesso!');
      navigate(createPageUrl('Cedentes'));
    },
    onError: () => {
      toast.error('Erro ao cadastrar cedente');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!nome) {
      toast.error('Nome é obrigatório');
      return;
    }

    if (!segmentoCedente) {
      toast.error('Segmento do Cedente é obrigatório');
      return;
    }

    criarCedenteMutation.mutate({
      nome,
      razao_social: razaoSocial || null,
      documento,
      segmento_cedente: segmentoCedente,
      limite_credito: limiteCredito || 0,
      faturamento_mensal: faturamentoMensal || 0,
      email_contato: emailContato || null,
      telefone_contato: telefoneContato.replace(/\D/g, ''),
      gestor_responsavel: gestorResponsavel || null,
      status_atividade: statusAtividade,
      arquetipo_sugerido: arquetipo,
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
      cnae_principal: analiseRisco?.cnae_codigo || cnae || null,
      cnae_descricao: analiseRisco?.cnae_descricao || cnaeDescricao || null,
      analise_risco_cnae: analiseRisco?.analise || null,
      data_analise_cnae: analiseRisco?.data_analise || null,
      endereco_logradouro: enderecoLogradouro || null,
      endereco_numero: enderecoNumero || null,
      endereco_complemento: enderecoComplemento || null,
      endereco_bairro: enderecoBairro || null,
      endereco_cidade: enderecoCidade || null,
      endereco_uf: enderecoUf || null,
      endereco_cep: enderecoCep || null,
      razao_social_api: dadosAPI?.razao_social_api || null,
      atividade_principal: dadosAPI?.atividade_principal || null,
      endereco_completo: dadosAPI?.endereco_completo || null,
    });
  };

  const breadcrumbs = [
    { label: "Cedentes", url: createPageUrl("Cedentes") },
    { label: "Cadastrar" }
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-6">
        <PageHeader
          titulo="Cadastrar Cedente"
          subtitulo="Novo cliente na carteira"
          icon={Building2}
          breadcrumbs={breadcrumbs}
          voltarPara={createPageUrl("Cedentes")}
          voltarLabel="Voltar para Cedentes"
        />

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="bg-white border-slate-200 shadow-sm">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">Dados Básicos</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid md:grid-cols-2 gap-x-6 gap-y-5">
                {/* Coluna Esquerda */}
                <div className="space-y-5">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      Nome do Cedente
                      <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                    </Label>
                    <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Empresa XYZ Ltda" className="h-11" />
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">CNPJ / CPF</Label>
                    <div className="flex gap-2">
                      <InputCNPJ 
                        value={documento} 
                        onChange={(valor) => {
                          setDocumento(valor);
                          if (valor.replace(/\D/g, '').length === 14) {
                            buscarDadosCNPJ(valor);
                          }
                        }}
                        className="h-11"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={analisarRiscoCNAE}
                        disabled={!documento || analisandoRisco}
                        className="shrink-0 h-11"
                      >
                        <Search className="w-4 h-4 mr-2" />
                        {analisandoRisco ? 'Analisar' : 'Análise'}
                      </Button>
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      Segmento do Cedente
                      <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                    </Label>
                    <Select value={segmentoCedente} onValueChange={setSegmentoCedente}>
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Selecione o segmento" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Fabricante">Fabricante</SelectItem>
                        <SelectItem value="Distribuidor">Distribuidor</SelectItem>
                        <SelectItem value="Serviço">Serviço</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-slate-500 mt-1.5">
                      {segmentoCedente === 'Fabricante' && 'Produz bens físicos'}
                      {segmentoCedente === 'Distribuidor' && 'Compra e revende produtos'}
                      {segmentoCedente === 'Serviço' && 'Presta serviços'}
                      {!segmentoCedente && 'Tipo de atividade econômica principal do cedente'}
                    </p>
                  </div>
                </div>

                {/* Coluna Direita */}
                <div className="space-y-5">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      Limite de Crédito
                      <Badge variant="outline" className="text-blue-600 text-xs">Importante</Badge>
                    </Label>
                    <InputValor value={limiteCredito} onChange={setLimiteCredito} className="h-11" />
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      Faturamento Mensal
                      <Badge variant="outline" className="text-purple-600 text-xs">Análise Comercial</Badge>
                    </Label>
                    <InputValor value={faturamentoMensal} onChange={setFaturamentoMensal} className="h-11" />
                    <p className="text-xs text-slate-500 mt-1.5">
                      Usado para análise de oportunidades comerciais e inteligência de operações
                    </p>
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">E-mail de Contato</Label>
                    <Input type="email" value={emailContato} onChange={(e) => setEmailContato(e.target.value)} placeholder="contato@empresa.com" className="h-11" />
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">Telefone</Label>
                    <Input value={telefoneContato} onChange={(e) => setTelefoneContato(e.target.value)} placeholder="(00) 00000-0000" className="h-11" />
                  </div>
                </div>

                {/* Campos que ocupam linha completa */}
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Gestor Responsável</Label>
                  <Input value={gestorResponsavel} onChange={(e) => setGestorResponsavel(e.target.value)} placeholder="Nome do gestor" className="h-11" />
                </div>
                
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Status de Atividade</Label>
                  <Select value={statusAtividade} onValueChange={setStatusAtividade}>
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Ativo">Ativo</SelectItem>
                      <SelectItem value="Inativo">Inativo</SelectItem>
                      <SelectItem value="Em Reativação">Em Reativação</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {dadosAPI && (
            <Card className="bg-gradient-to-br from-slate-50 to-white border-slate-200 shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-bold text-slate-900">Dados do CNPJ (API)</CardTitle>
                  <Badge variant="outline" className="text-xs text-slate-600">Preenchido automaticamente</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-x-6 gap-y-4">
                  <div>
                    <Label className="text-xs font-medium text-slate-600 mb-1.5">Razão Social</Label>
                    <Input value={dadosAPI.razao_social_api} readOnly className="bg-white border-slate-200 text-slate-700 h-10" />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600 mb-1.5">CNAE Principal</Label>
                    <Input value={dadosAPI.cnae_principal} readOnly className="bg-white border-slate-200 text-slate-700 h-10" />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs font-medium text-slate-600 mb-1.5">Atividade Principal</Label>
                    <Input value={dadosAPI.atividade_principal} readOnly className="bg-white border-slate-200 text-slate-700 h-10" />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs font-medium text-slate-600 mb-1.5">Endereço Completo</Label>
                    <Input value={dadosAPI.endereco_completo} readOnly className="bg-white border-slate-200 text-slate-700 h-10" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {analiseRisco && (
            <Card className="bg-white border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle className="text-lg font-bold text-slate-900">Análise de Risco do Segmento</CardTitle>
              </CardHeader>
              <CardContent className="pt-5 space-y-5">
                <div>
                  <p className="text-sm text-slate-600 mb-1">CNAE</p>
                  <p className="font-semibold text-slate-900 mb-4">{analiseRisco.cnae_codigo} - {analiseRisco.cnae_descricao}</p>
                </div>

                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{analiseRisco.analise}</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-white border border-slate-200 rounded-lg p-3">
                    <p className="text-xs text-slate-600 mb-1">Volatilidade</p>
                    <p className="text-lg font-bold text-slate-900">{analiseRisco.indicadores?.volatilidade_setor || 0}/10</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-3">
                    <p className="text-xs text-slate-600 mb-1">Exposição Câmbio</p>
                    <p className="text-lg font-bold text-slate-900">{analiseRisco.indicadores?.exposicao_cambio || 0}/10</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-3">
                    <p className="text-xs text-slate-600 mb-1">Sensib. Juros</p>
                    <p className="text-lg font-bold text-slate-900">{analiseRisco.indicadores?.sensibilidade_juros || 0}/10</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-3">
                    <p className="text-xs text-slate-600 mb-1">Impacto Regul.</p>
                    <p className="text-lg font-bold text-slate-900">{analiseRisco.indicadores?.impacto_regulatorio || 0}/10</p>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-xs text-blue-800">
                    <strong>Nota:</strong> Esta análise será salva junto com o cadastro do cedente e pode ser consultada posteriormente.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="bg-white border-slate-200 shadow-sm">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">Classificação Inicial</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Arquétipo de Relacionamento</Label>
                  <Select value={arquetipo} onValueChange={setArquetipo}>
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Expansão Estruturada">Expansão Estruturada</SelectItem>
                      <SelectItem value="Conservador Consistente">Conservador Consistente</SelectItem>
                      <SelectItem value="Sensível a Condições">Sensível a Condições</SelectItem>
                      <SelectItem value="Transacional de Baixo Engajamento">Transacional</SelectItem>
                      <SelectItem value="Crítico em Ajuste">Crítico em Ajuste</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Status de Atividade</Label>
                  <Select value={statusAtividade} onValueChange={setStatusAtividade}>
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Ativo">Ativo</SelectItem>
                      <SelectItem value="Inativo">Inativo</SelectItem>
                      <SelectItem value="Em Reativação">Em Reativação</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={() => navigate(createPageUrl('Cedentes'))} className="flex-1">Cancelar</Button>
            <Button type="submit" disabled={!nome || !segmentoCedente || criarCedenteMutation.isPending} className="flex-1 bg-blue-600 hover:bg-blue-700">
              {criarCedenteMutation.isPending ? 'Salvando...' : (<><Save className="w-4 h-4 mr-2" />Cadastrar Cedente</>)}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}