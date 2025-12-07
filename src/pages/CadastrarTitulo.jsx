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
import { Save, FileText, UserPlus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "../components/navigation/PageHeader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import InputValor from "@/components/ui/InputValor";

import UploadNFeIA from "../components/upload/UploadNFeIA";
import CadastrarSacadoModal from "../components/titulos/CadastrarSacadoModal";
import UploadParcelasIA from "../components/parcelas/UploadParcelasIA";
import CadastroParcelasManual from "@/components/titulos/CadastroParcelasManual";

export default function CadastrarTitulo() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [numeroTitulo, setNumeroTitulo] = useState('');
  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [valorNominal, setValorNominal] = useState(0);
  const [dataEmissao, setDataEmissao] = useState('');
  const [dataVencimento, setDataVencimento] = useState('');
  const [showCadastroSacado, setShowCadastroSacado] = useState(false);
  const [tituloCriado, setTituloCriado] = useState(null);
  const [showUploadParcelas, setShowUploadParcelas] = useState(false);
  const [parcelasManual, setParcelasManual] = useState([]);

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados', cedenteId],
    queryFn: () => base44.entities.Sacado.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId,
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list(),
  });

  const criarTituloMutation = useMutation({
    mutationFn: async (data) => {
      const valorEmAberto = ['Aberto', 'Em Atraso'].includes(data.status) ? data.valor_nominal : 0;
      
      const titulo = await base44.entities.Titulo.create({
        ...data,
        valor_em_aberto: valorEmAberto
      });
      
      const cedente = cedentes.find(c => c.id === data.cedente_id);
      if (cedente) {
        const titulosCedente = titulos.filter(t => t.cedente_id === data.cedente_id);
        const novoValorAberto = titulosCedente
          .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
          .reduce((sum, t) => sum + (t.valor_nominal || 0), 0) + valorEmAberto;
        
        const novoPercUtilizado = cedente.limite_credito > 0 
          ? (novoValorAberto / cedente.limite_credito) * 100 
          : 0;
        
        await base44.entities.Cedente.update(cedente.id, {
          valor_em_aberto: novoValorAberto,
          percentual_limite_utilizado: novoPercUtilizado,
          data_ultima_operacao: new Date().toISOString().split('T')[0]
        });

        // Verificar e gerar alertas automaticamente após criar título
        await verificarEGerarAlertas(cedente, novoValorAberto, novoPercUtilizado);
      }

      const sacado = sacados.find(s => s.id === data.sacado_id);
      if (sacado) {
        const novoValorAbertoSacado = (sacado.valor_em_aberto || 0) + valorEmAberto;
        await base44.entities.Sacado.update(sacado.id, {
          valor_em_aberto: novoValorAbertoSacado,
          quantidade_titulos_total: (sacado.quantidade_titulos_total || 0) + 1
        });
      }

      return titulo;
    },
    onSuccess: (titulo) => {
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
      toast.success('Título cadastrado com sucesso!');
      setTituloCriado(titulo);
      setShowUploadParcelas(true);
    },
    onError: () => {
      toast.error('Erro ao cadastrar título');
    },
  });

  const verificarEGerarAlertas = async (cedente, valorEmAberto, percUtilizado) => {
    try {
      const alertasExistentes = await base44.entities.Alerta.filter({ 
        cedente_id: cedente.id, 
        status: 'Novo' 
      });
      
      const temAlertaAtivo = alertasExistentes.length > 0;
      
      // Alerta de limite próximo ou esgotado
      if (!temAlertaAtivo && percUtilizado >= 85) {
        await base44.entities.Alerta.create({
          tipo: percUtilizado >= 100 ? 'Crítico Crédito' : 'Atenção Operacional',
          prioridade: percUtilizado >= 95 ? 'Alta' : 'Média',
          cedente_id: cedente.id,
          cedente_nome: cedente.nome,
          descricao: percUtilizado >= 100 
            ? `🔒 BLOQUEIO DE LIMITE POR RISCO - Cedente ${cedente.nome} atingiu ${percUtilizado.toFixed(0)}% de utilização após novo título. Limite: R$ ${((cedente.limite_credito || 0) / 1000).toFixed(0)}k, em aberto: R$ ${(valorEmAberto / 1000).toFixed(0)}k.`
            : `⚠️ LIMITE PRÓXIMO DO ESGOTAMENTO - Cedente ${cedente.nome} está com ${percUtilizado.toFixed(0)}% do limite utilizado após novo título.`,
          acao_sugerida: percUtilizado >= 100
            ? 'URGENTE: Reunião emergencial com comitê de crédito. Novas operações suspensas até revisão.'
            : 'Contato urgente para avaliar necessidade de aumento de limite ou redução de exposição.',
          tipo_contato_sugerido: percUtilizado >= 100 ? 'Reunião Executiva' : 'Reunião Operacional',
          status: 'Novo',
        });
        
        queryClient.invalidateQueries({ queryKey: ['alertas'] });
        
        if (percUtilizado >= 100) {
          toast.warning('⚠️ Alerta crítico gerado: Limite do cedente esgotado!', {
            description: 'Um novo alerta foi criado automaticamente na Central de Alertas'
          });
        }
      }
    } catch (error) {
      console.error('Erro ao verificar alertas:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!numeroTitulo || !cedenteId || !sacadoId || !valorNominal || !dataVencimento) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    // VALIDAÇÃO 1: Datas
    try {
      const validacaoDatas = await base44.functions.invoke('creditRules', {
        action: 'validate_dates',
        data: {
          data_emissao: dataEmissao || new Date().toISOString().split('T')[0],
          data_vencimento: dataVencimento
        }
      });

      if (!validacaoDatas.data.valido) {
        toast.error(validacaoDatas.data.erros.join('; '));
        return;
      }
    } catch (error) {
      console.error('Erro na validação de datas:', error);
    }

    // VALIDAÇÃO 2: Limite de crédito e bloqueios
    try {
      const validacaoCompleta = await base44.functions.invoke('creditRules', {
        action: 'validate_creation',
        data: {
          cedente_id: cedenteId,
          sacado_id: sacadoId,
          valor_nominal: valorNominal,
          data_emissao: dataEmissao || new Date().toISOString().split('T')[0],
          data_vencimento: dataVencimento
        }
      });

      if (!validacaoCompleta.data.valido) {
        const detalhes = validacaoCompleta.data.detalhes;
        
        if (detalhes.bloqueio) {
          toast.error(`Operação bloqueada: ${detalhes.motivo}`, {
            description: 'Não é possível criar títulos para sacado/cedente bloqueado'
          });
          return;
        }

        if (detalhes.limite_ultrapassado) {
          toast.error('Limite de crédito ultrapassado', {
            description: detalhes.motivo,
            action: {
              label: 'Solicitar Override',
              onClick: () => toast.info('Funcionalidade em desenvolvimento')
            }
          });
          return;
        }

        toast.error('Validação falhou: ' + detalhes.motivo);
        return;
      }

      // Se tem warning de override, mostrar
      if (validacaoCompleta.data.warnings && validacaoCompleta.data.warnings.length > 0) {
        toast.warning(validacaoCompleta.data.warnings[0]);
      }

    } catch (error) {
      console.error('Erro na validação de crédito:', error);
    }

    // Validar parcelas se houver
    if (parcelasManual.length > 0) {
      const totalParcelas = parcelasManual.reduce((sum, p) => sum + (p.valor || 0), 0);
      if (Math.abs(valorNominal - totalParcelas) > 0.01) {
        toast.error('O total das parcelas não confere com o valor do título');
        return;
      }

      const parcelasIncompletas = parcelasManual.some(p => !p.data_vencimento || !p.valor);
      if (parcelasIncompletas) {
        toast.error('Preencha todos os dados das parcelas');
        return;
      }
    }

    // Criar título
    const tituloData = {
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
    };

    // Criar título e parcelas
    try {
      const valorEmAberto = ['Aberto', 'Em Atraso'].includes(tituloData.status) ? tituloData.valor_nominal : 0;
      const titulo = await base44.entities.Titulo.create({ ...tituloData, valor_em_aberto: valorEmAberto });

      // Criar parcelas se houver
      if (parcelasManual.length > 0) {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        for (const parcela of parcelasManual) {
          const dataVenc = new Date(parcela.data_vencimento);
          dataVenc.setHours(0, 0, 0, 0);
          const status = dataVenc < hoje ? 'Em Atraso' : 'Aberta';

          await base44.entities.Parcela.create({
            titulo_id: titulo.id,
            numero_parcela: parcela.numero_parcela,
            valor: parcela.valor,
            data_vencimento: parcela.data_vencimento,
            status: status,
          });
        }
      }

      // Atualizar cedente e sacado
      const cedente = cedentes.find(c => c.id === cedenteId);
      if (cedente) {
        const titulosCedente = titulos.filter(t => t.cedente_id === cedenteId);
        const novoValorAberto = titulosCedente
          .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
          .reduce((sum, t) => sum + (t.valor_nominal || 0), 0) + valorEmAberto;
        
        const novoPercUtilizado = cedente.limite_credito > 0 
          ? (novoValorAberto / cedente.limite_credito) * 100 
          : 0;
        
        await base44.entities.Cedente.update(cedente.id, {
          valor_em_aberto: novoValorAberto,
          percentual_limite_utilizado: novoPercUtilizado,
          data_ultima_operacao: new Date().toISOString().split('T')[0]
        });

        await verificarEGerarAlertas(cedente, novoValorAberto, novoPercUtilizado);
      }

      const sacado = sacados.find(s => s.id === sacadoId);
      if (sacado) {
        const novoValorAbertoSacado = (sacado.valor_em_aberto || 0) + valorEmAberto;
        await base44.entities.Sacado.update(sacado.id, {
          valor_em_aberto: novoValorAbertoSacado,
          quantidade_titulos_total: (sacado.quantidade_titulos_total || 0) + 1
        });
      }

      // CRÍTICO: Disparar recálculo de métricas via Metrics Engine
      try {
        await base44.functions.invoke('metricsEngine', {
          evento: 'titulo_alterado',
          entidade_id: titulo.id,
          data: {}
        });
      } catch (error) {
        console.error('Erro ao recalcular métricas:', error);
      }

      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['parcelas'] });
      
      toast.success(`Título cadastrado${parcelasManual.length > 0 ? ` com ${parcelasManual.length} parcela(s)` : ''}!`);
      navigate(createPageUrl('Titulos'));
    } catch (error) {
      toast.error('Erro ao cadastrar título: ' + error.message);
    }
  };

  const cedenteAtual = cedentes.find(c => c.id === cedenteId);

  const handleSacadoCriado = (novoSacado) => {
    queryClient.invalidateQueries({ queryKey: ['sacados', cedenteId] });
    setSacadoId(novoSacado.id);
  };

  const breadcrumbs = [
    { label: "Títulos", url: createPageUrl("Titulos") },
    { label: "Cadastrar" }
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-5xl mx-auto space-y-6">
        <PageHeader
          titulo="Cadastrar Título"
          subtitulo="Manual ou NF com IA"
          icon={FileText}
          breadcrumbs={breadcrumbs}
          voltarPara={createPageUrl("Titulos")}
          voltarLabel="Voltar para Títulos"
        />

        <Tabs defaultValue="manual" className="space-y-6">
          <TabsList className="grid w-full grid-cols-1 md:grid-cols-2 gap-2 md:gap-0 bg-white p-2 rounded-lg shadow-sm">
            <TabsTrigger value="manual" className="data-[state=active]:bg-slate-900 data-[state=active]:text-white">
              Cadastro Manual
            </TabsTrigger>
            <TabsTrigger value="nfe" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              Upload NF (PDF/XML + IA)
            </TabsTrigger>
          </TabsList>

          <TabsContent value="manual">
            <form onSubmit={handleSubmit} className="space-y-6">
              <Card className="bg-white border-slate-200">
                <CardHeader className="border-b border-slate-100 pb-4">
                  <CardTitle className="text-lg font-bold text-slate-900">
                    Identificação do Título
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-5 space-y-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      Número do Título / NF
                      <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                    </Label>
                    <Input
                      value={numeroTitulo}
                      onChange={(e) => setNumeroTitulo(e.target.value)}
                      placeholder="Ex: NF-2025-001234"
                    />
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      Cedente (Emissor)
                      <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                    </Label>
                    <Select value={cedenteId} onValueChange={(value) => {
                      setCedenteId(value);
                      setSacadoId('');
                    }}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o cedente" />
                      </SelectTrigger>
                      <SelectContent>
                        {cedentes.map((cedente) => (
                          <SelectItem key={cedente.id} value={cedente.id}>
                            {cedente.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                        Sacado (Pagador)
                        <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                      </Label>
                      {cedenteId && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowCadastroSacado(true)}
                          className="text-blue-600 border-blue-300 hover:bg-blue-50"
                        >
                          <UserPlus className="w-4 h-4 mr-2" />
                          Cadastrar Sacado
                        </Button>
                      )}
                    </div>
                    <Select value={sacadoId} onValueChange={setSacadoId} disabled={!cedenteId}>
                      <SelectTrigger>
                        <SelectValue placeholder={
                          cedenteId 
                            ? sacados.length > 0 
                              ? "Selecione o sacado" 
                              : "Nenhum sacado cadastrado - cadastre um novo"
                            : "Selecione um cedente primeiro"
                        } />
                      </SelectTrigger>
                      <SelectContent>
                        {sacados.map((sacado) => (
                          <SelectItem key={sacado.id} value={sacado.id}>
                            {sacado.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border-slate-200">
                <CardHeader className="border-b border-slate-100 pb-4">
                  <CardTitle className="text-lg font-bold text-slate-900">
                    Valores e Prazos
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-5 space-y-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      Valor Nominal (R$)
                      <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                    </Label>
                    <InputValor value={valorNominal} onChange={setValorNominal} />
                    <p className="text-xs text-slate-500 mt-1">
                      Valor em aberto do título = valor do título ainda não pago
                    </p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-semibold text-slate-700 mb-2">
                        Data de Emissão
                      </Label>
                      <Input
                        type="date"
                        value={dataEmissao}
                        onChange={(e) => setDataEmissao(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                        Data de Vencimento
                        <Badge variant="outline" className="text-red-600 text-xs">Obrigatório</Badge>
                      </Label>
                      <Input
                        type="date"
                        value={dataVencimento}
                        onChange={(e) => setDataVencimento(e.target.value)}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <CadastroParcelasManual 
                valorTotal={valorNominal} 
                onParcelasChange={setParcelasManual}
              />

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(createPageUrl('Titulos'))}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={criarTituloMutation.isPending}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  {criarTituloMutation.isPending ? 'Salvando...' : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Cadastrar Título
                    </>
                  )}
                </Button>
              </div>
            </form>

            {showUploadParcelas && tituloCriado && (
              <Card className="bg-white border-slate-200 mt-6">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-lg font-bold text-slate-900">
                    Cadastrar Parcelas do Título
                  </CardTitle>
                  <p className="text-sm text-slate-600 mt-1">
                    Título <strong>{tituloCriado.numero_titulo}</strong> criado com sucesso! 
                    Agora você pode adicionar as parcelas usando IA.
                  </p>
                </CardHeader>
                <CardContent className="pt-6">
                  <UploadParcelasIA 
                    tituloId={tituloCriado.id}
                    onSuccess={() => {
                      toast.success('Parcelas cadastradas! Redirecionando...');
                      setTimeout(() => navigate(createPageUrl('Titulos')), 1500);
                    }}
                  />
                  <div className="mt-4 flex justify-end">
                    <Button
                      variant="outline"
                      onClick={() => navigate(createPageUrl('Titulos'))}
                    >
                      Pular e ir para Títulos
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="nfe">
            <UploadNFeIA 
              onCancel={() => navigate(createPageUrl('Titulos'))}
            />
          </TabsContent>


        </Tabs>
      </div>

      {cedenteAtual && (
        <CadastrarSacadoModal
          open={showCadastroSacado}
          onClose={() => setShowCadastroSacado(false)}
          cedenteId={cedenteId}
          cedenteNome={cedenteAtual.nome}
          onSacadoCreated={handleSacadoCriado}
        />
      )}
    </div>
  );
}