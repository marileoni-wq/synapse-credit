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
import { ArrowLeft, Save, FileText, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import InputValor from "@/components/ui/InputValor";
import UploadTitulos from "../components/upload/UploadTitulos";
import UploadPDFTitulo from "../components/upload/UploadPDFTitulo";
import CadastrarSacadoModal from "../components/titulos/CadastrarSacadoModal";
import { verificarAlertaTitulo } from "@/components/utils/verificarAlertas";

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

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados', cedenteId],
    queryFn: () => base44.entities.Sacado.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId,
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
        const titulos = await base44.entities.Titulo.filter({ cedente_id: data.cedente_id });
        const novoValorAberto = titulos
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

        // Verificar e gerar alertas automaticamente
        const cedenteAtualizado = { ...cedente, valor_em_aberto: novoValorAberto, percentual_limite_utilizado: novoPercUtilizado };
        const alertaGerado = await verificarAlertaTitulo(titulo, cedenteAtualizado);
        
        if (alertaGerado && novoPercUtilizado >= 100) {
          toast.warning('⚠️ Alerta crítico gerado!', {
            description: 'Limite do cedente esgotado. Verifique a Central de Alertas.'
          });
        } else if (alertaGerado && novoPercUtilizado >= 85) {
          toast.info('📊 Alerta de atenção gerado', {
            description: 'Limite próximo do esgotamento.'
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

      return titulo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['titulos'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
      toast.success('Título cadastrado com sucesso!');
      navigate(createPageUrl('Titulos'));
    },
    onError: () => {
      toast.error('Erro ao cadastrar título');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!numeroTitulo || !cedenteId || !sacadoId || !valorNominal || !dataVencimento) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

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
    });
  };

  const cedenteAtual = cedentes.find(c => c.id === cedenteId);

  const handleSacadoCriado = (novoSacado) => {
    queryClient.invalidateQueries({ queryKey: ['sacados', cedenteId] });
    setSacadoId(novoSacado.id);
  };

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(createPageUrl('Titulos'))}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Cadastrar Título</h1>
              <p className="text-slate-600 mt-1">Manual, PDF ou upload em massa</p>
            </div>
          </div>
        </div>

        <Tabs defaultValue="manual" className="space-y-6">
          <TabsList className="grid w-full max-w-2xl grid-cols-3">
            <TabsTrigger value="manual">Cadastro Manual</TabsTrigger>
            <TabsTrigger value="pdf">Upload PDF (IA)</TabsTrigger>
            <TabsTrigger value="massa">Upload em Massa</TabsTrigger>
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
          </TabsContent>

          <TabsContent value="pdf">
            <UploadPDFTitulo 
              onCancel={() => navigate(createPageUrl('Titulos'))}
            />
          </TabsContent>

          <TabsContent value="massa">
            <UploadTitulos onClose={() => navigate(createPageUrl('Titulos'))} />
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