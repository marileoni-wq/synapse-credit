import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Save, Users } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "../components/navigation/PageHeader";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import InputCNPJ from "@/components/ui/InputCNPJ";

export default function CadastrarSacado() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const [nome, setNome] = useState('');
  const [documento, setDocumento] = useState('');
  const [cedenteId, setCedenteId] = useState('');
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
  const [emailContato, setEmailContato] = useState('');
  const [telefoneContato, setTelefoneContato] = useState('');
  const [telefoneContato2, setTelefoneContato2] = useState('');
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
      setTelefoneContato2(dados.telefone2 || '');
      setEnderecoLogradouro(dados.endereco?.logradouro || '');
      setEnderecoNumero(dados.endereco?.numero || '');
      setEnderecoComplemento(dados.endereco?.complemento || '');
      setEnderecoBairro(dados.endereco?.bairro || '');
      setEnderecoCidade(dados.endereco?.cidade || '');
      setEnderecoUf(dados.endereco?.uf || '');
      setEnderecoCep(dados.endereco?.cep || '');
      setCnae(dados.cnae_principal || '');
      setCnaeDescricao(dados.cnae_descricao || '');
      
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

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const criarSacadoMutation = useMutation({
    mutationFn: async (data) => {
      const sacado = await base44.entities.Sacado.create(data);
      
      // Calcular health inicial via healthEngine
      await base44.functions.invoke('healthEngine', {
        tipo: 'sacado',
        entidade_id: sacado.id
      });
      
      // Atualizar contadores do cedente
      await base44.functions.invoke('metricsEngine', {
        evento: 'recalcular_manual',
        entidade_tipo: 'cedente',
        entidade_id: data.cedente_id
      });
      
      return sacado;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      toast.success('Sacado cadastrado com sucesso!');
      navigate(createPageUrl('Sacados'));
    },
    onError: () => {
      toast.error('Erro ao cadastrar sacado');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!nome || !cedenteId) {
      toast.error('Nome e Cedente são obrigatórios');
      return;
    }

    const cedente = cedentes.find(c => c.id === cedenteId);

    criarSacadoMutation.mutate({
      nome,
      razao_social: razaoSocial || null,
      documento,
      cedente_id: cedenteId,
      cedente_nome: cedente?.nome,
      email_contato: emailContato || null,
      telefone_contato: telefoneContato || null,
      telefone_contato_2: telefoneContato2 || null,
      endereco_logradouro: enderecoLogradouro || null,
      endereco_numero: enderecoNumero || null,
      endereco_complemento: enderecoComplemento || null,
      endereco_bairro: enderecoBairro || null,
      endereco_cidade: enderecoCidade || null,
      endereco_uf: enderecoUf || null,
      endereco_cep: enderecoCep || null,
      cnae_principal: cnae || null,
      atividade_principal: cnaeDescricao || null,
      razao_social_api: dadosAPI?.razao_social_api || null,
      endereco_completo: dadosAPI?.endereco_completo || null,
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
      health_cedente: cedente?.health_cedente || 'Atenção',
      engajamento: 'Médio',
      categoria_relacionamento: 'Novo',
      flag_critico: false,
      flag_atencao: false,
      flag_saudavel: true,
      valor_em_aberto: 0,
      media_interacao_ponderada: 0,
    });
  };

  const breadcrumbs = [
    { label: "Sacados", url: createPageUrl("Sacados") },
    { label: "Cadastrar" }
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-6">
        <PageHeader
          titulo="Cadastrar Sacado"
          subtitulo="Novo pagador vinculado a um cedente"
          icon={Users}
          breadcrumbs={breadcrumbs}
          voltarPara={createPageUrl("Sacados")}
          voltarLabel="Voltar para Sacados"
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
                      Nome do Sacado
                      <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                    </Label>
                    <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Empresa XYZ Ltda" className="h-11" />
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">CNPJ / CPF</Label>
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
                  </div>
                </div>

                {/* Coluna Direita */}
                <div className="space-y-5">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      Cedente Vinculado
                      <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                    </Label>
                    <Select value={cedenteId} onValueChange={setCedenteId}>
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Selecione o cedente" />
                      </SelectTrigger>
                      <SelectContent>
                        {cedentes.map((cedente) => (
                          <SelectItem key={cedente.id} value={cedente.id}>{cedente.nome}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-slate-500 mt-2">O sacado será vinculado a este cedente</p>
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">Razão Social</Label>
                    <Input value={razaoSocial} onChange={(e) => setRazaoSocial(e.target.value)} placeholder="Razão social da empresa" className="h-11" />
                  </div>
                </div>

                <div className="col-span-2">
                  <Label className="text-sm font-semibold text-slate-700 mb-2">E-mail de Contato</Label>
                  <Input type="email" value={emailContato} onChange={(e) => setEmailContato(e.target.value)} placeholder="contato@empresa.com" className="h-11" />
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Telefone</Label>
                  <Input value={telefoneContato} onChange={(e) => setTelefoneContato(e.target.value)} placeholder="(00) 00000-0000" className="h-11" />
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2">Telefone 2</Label>
                  <Input value={telefoneContato2} onChange={(e) => setTelefoneContato2(e.target.value)} placeholder="(00) 00000-0000" className="h-11" />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-6 mt-6">
                <p className="text-sm text-slate-600 mb-3 font-semibold">Endereço</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="col-span-2">
                    <Label className="text-sm">Logradouro</Label>
                    <Input value={enderecoLogradouro} onChange={(e) => setEnderecoLogradouro(e.target.value)} placeholder="Rua, Avenida, etc" className="h-10" />
                  </div>
                  <div>
                    <Label className="text-sm">Número</Label>
                    <Input value={enderecoNumero} onChange={(e) => setEnderecoNumero(e.target.value)} placeholder="123" className="h-10" />
                  </div>
                  <div>
                    <Label className="text-sm">Complemento</Label>
                    <Input value={enderecoComplemento} onChange={(e) => setEnderecoComplemento(e.target.value)} placeholder="Sala, Bloco" className="h-10" />
                  </div>
                  <div>
                    <Label className="text-sm">Bairro</Label>
                    <Input value={enderecoBairro} onChange={(e) => setEnderecoBairro(e.target.value)} placeholder="Centro" className="h-10" />
                  </div>
                  <div>
                    <Label className="text-sm">Cidade</Label>
                    <Input value={enderecoCidade} onChange={(e) => setEnderecoCidade(e.target.value)} placeholder="São Paulo" className="h-10" />
                  </div>
                  <div>
                    <Label className="text-sm">UF</Label>
                    <Input value={enderecoUf} onChange={(e) => setEnderecoUf(e.target.value)} placeholder="SP" maxLength={2} className="h-10" />
                  </div>
                  <div>
                    <Label className="text-sm">CEP</Label>
                    <Input value={enderecoCep} onChange={(e) => setEnderecoCep(e.target.value)} placeholder="00000-000" className="h-10" />
                  </div>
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
                    <Input value={dadosAPI.razao_social_api} readOnly className="bg-white border-slate-200 text-slate-700" />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600 mb-1.5">CNAE Principal</Label>
                    <Input value={dadosAPI.cnae_principal} readOnly className="bg-white border-slate-200 text-slate-700" />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs font-medium text-slate-600 mb-1.5">Atividade Principal</Label>
                    <Input value={dadosAPI.atividade_principal} readOnly className="bg-white border-slate-200 text-slate-700" />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs font-medium text-slate-600 mb-1.5">Endereço Completo</Label>
                    <Input value={dadosAPI.endereco_completo} readOnly className="bg-white border-slate-200 text-slate-700" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={() => navigate(createPageUrl('Sacados'))} className="flex-1">Cancelar</Button>
            <Button type="submit" disabled={!nome || !cedenteId || criarSacadoMutation.isPending} className="flex-1 bg-purple-600 hover:bg-purple-700">
              {criarSacadoMutation.isPending ? 'Salvando...' : (<><Save className="w-4 h-4 mr-2" />Cadastrar Sacado</>)}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}