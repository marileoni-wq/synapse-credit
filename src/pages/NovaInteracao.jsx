
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MessageSquare, Save, Plus, Building2, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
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
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import SeletorArea from "../components/interacoes/SeletorArea";
import CheckboxGroupDinamico from "../components/interacoes/CheckboxGroupDinamico";
import SeletorClimaDinamico from "../components/interacoes/SeletorClimaDinamico";
import ResultadosDinamicos from "../components/interacoes/ResultadosDinamicos";
import CamposVisitaAgendada from "../components/interacoes/CamposVisitaAgendada";

export default function NovaInteracao() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tipoEntidade, setTipoEntidade] = useState('cedente');
  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [tituloId, setTituloId] = useState('');
  const [areaResponsavel, setAreaResponsavel] = useState('');
  const [tiposInteracao, setTiposInteracao] = useState([]);
  const [clima, setClima] = useState('');
  const [resultados, setResultados] = useState([]);
  const [impactos, setImpactos] = useState([]);
  const [observacao, setObservacao] = useState('');
  const [dadosVisita, setDadosVisita] = useState({
    data: '',
    hora: '',
    local: '',
    responsaveis: []
  });

  const [modalCedente, setModalCedente] = useState(false);
  const [modalSacado, setModalSacado] = useState(false);
  const [novoCedente, setNovoCedente] = useState({ nome: '', documento: '' });
  const [novoSacado, setNovoSacado] = useState({ nome: '', documento: '' });

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const criarCedenteMutation = useMutation({
    mutationFn: (data) => base44.entities.Cedente.create(data),
    onSuccess: (cedente) => {
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      setCedenteId(cedente.id);
      setTipoEntidade('cedente');
      setModalCedente(false);
      setNovoCedente({ nome: '', documento: '' });
      toast.success('Cedente criado com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao criar cedente');
    },
  });

  const criarSacadoMutation = useMutation({
    mutationFn: (data) => base44.entities.Sacado.create(data),
    onSuccess: (sacado) => {
      queryClient.invalidateQueries({ queryKey: ['sacados'] });
      setSacadoId(sacado.id);
      setTipoEntidade('sacado');
      setModalSacado(false);
      setNovoSacado({ nome: '', documento: '' });
      toast.success('Sacado criado com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao criar sacado');
    },
  });

  const criarInteracaoMutation = useMutation({
    mutationFn: async (data) => {
      const interacao = await base44.entities.Interacao.create(data);
      
      const indicaBloqueio = data.tipos_interacao?.includes('Bloqueio de limite por risco');
      const indicaBloqueioPermamente = data.resultados?.includes('Bloqueio permanente aplicado');
      
      if ((indicaBloqueio || indicaBloqueioPermamente) && data.cedente_id) {
        await base44.entities.Cedente.update(data.cedente_id, {
          limite_bloqueado: true,
        });
      }

      // Se for visita in loco agendada, criar registro em VisitaEmLoco
      if (data.tipos_interacao?.includes('Visita in Loco Agendada') && data.dadosVisita) {
        const visitaData = {
          cedente_id: data.cedente_id,
          cedente_nome: data.cedente_nome,
          data_agendada: data.dadosVisita.data,
          hora_agendada: data.dadosVisita.hora || null,
          local_visita: data.dadosVisita.local,
          responsaveis_visita: data.dadosVisita.responsaveis || [],
          status: 'Agendada',
          tipo_resultado: 'Pendente',
          interacao_origem_id: interacao.id,
        };
        
        await base44.entities.VisitaEmLoco.create(visitaData);
        queryClient.invalidateQueries({ queryKey: ['visitas'] });
      }
      
      return interacao;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      queryClient.invalidateQueries({ queryKey: ['cedentes'] });
      toast.success('Interação registrada com sucesso!');
      if (sacadoId && tipoEntidade === 'sacado') {
        navigate(`${createPageUrl('DetalhesSacado')}?id=${sacadoId}`);
      } else if (cedenteId) {
        navigate(`${createPageUrl('DetalhesCedente')}?id=${cedenteId}`);
      } else {
        navigate(createPageUrl('ListaInteracoes'));
      }
    },
    onError: () => {
      toast.error('Erro ao registrar interação');
    },
  });

  const handleCriarCedente = () => {
    if (!novoCedente.nome || !novoCedente.documento) {
      toast.error('Preencha nome e documento do cedente');
      return;
    }
    criarCedenteMutation.mutate(novoCedente);
  };

  const handleCriarSacado = () => {
    if (!novoSacado.nome || !novoSacado.documento) {
      toast.error('Preencha nome e documento do sacado');
      return;
    }
    
    const cedenteAssociado = tipoEntidade === 'sacado' && sacadoId 
      ? sacados.find(s => s.id === sacadoId)?.cedente_id
      : cedenteId;
    
    if (!cedenteAssociado) {
      toast.error('Selecione um cedente para vincular ao sacado');
      return;
    }
    
    const cedente = cedentes.find(c => c.id === cedenteAssociado);
    criarSacadoMutation.mutate({
      ...novoSacado,
      cedente_id: cedenteAssociado,
      cedente_nome: cedente?.nome,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const finalCedenteId = tipoEntidade === 'cedente' 
      ? cedenteId 
      : sacados.find(s => s.id === sacadoId)?.cedente_id;

    if (!finalCedenteId || !areaResponsavel || tiposInteracao.length === 0 || !clima) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    // Validar dados da visita se for visita in loco agendada
    const isVisitaAgendada = tiposInteracao.includes('Visita in Loco Agendada');
    if (isVisitaAgendada) {
      if (!dadosVisita.data || !dadosVisita.local) {
        toast.error('Preencha a data e o local da visita');
        return;
      }
    }

    const cedenteSelecionado = cedentes.find(c => c.id === finalCedenteId);
    const sacadoSelecionado = sacados.find(s => s.id === sacadoId);

    const pesoAtrito = calcularPesoAtrito(tiposInteracao, clima, resultados, impactos, areaResponsavel);
    const eCritica = clima === 'Crítico' || 
                     resultados.includes('Cedente ameaçou encerrar relação') || 
                     resultados.includes('Sacado ameaçou inadimplência') ||
                     resultados.includes('Risco de cedente identificado') ||
                     resultados.includes('Entrou em recuperação judicial') ||
                     resultados.includes('Cedente em deterioração');
    const ePositiva = (clima === 'Suave' && resultados.includes('Resolvido no primeiro contato')) ||
                      resultados.includes('Cedente satisfeito com solução') ||
                      resultados.includes('Pagamento confirmado pelo sacado') ||
                      resultados.includes('Relacionamento fortalecido');

    criarInteracaoMutation.mutate({
      cedente_id: finalCedenteId,
      cedente_nome: cedenteSelecionado?.nome,
      sacado_id: tipoEntidade === 'sacado' ? sacadoId : null,
      sacado_nome: tipoEntidade === 'sacado' ? sacadoSelecionado?.nome : null,
      titulo_id: tituloId || null,
      area_responsavel: areaResponsavel,
      tipos_interacao: tiposInteracao,
      clima,
      resultados,
      impactos,
      observacao,
      peso_atrito: pesoAtrito,
      e_critica: eCritica,
      e_positiva: ePositiva,
      dadosVisita: isVisitaAgendada ? dadosVisita : null,
    });
  };

  const calcularPesoAtrito = (tipos, climaVal, resultadosVal, impactosVal, area) => {
    let peso = 0;

    // Peso do clima
    if (climaVal === 'Crítico') peso += 4;
    else if (climaVal === 'Tenso') peso += 2;
    else if (climaVal === 'Neutro') peso += 1;

    // Peso dos tipos de interação
    if (tipos.includes('Conflito / Discussão tensa')) peso += 3;
    if (tipos.includes('Reclamação / Insatisfação')) peso += 2;
    if (tipos.includes('Dúvida sobre título vencido')) peso += 1;
    if (tipos.includes('Contestação de cobrança')) peso += 2;
    if (tipos.includes('Notificação de protesto')) peso += 3;
    if (tipos.includes('Bloqueio de limite por risco')) peso += 4;
    if (tipos.includes('Atrito com cedente')) peso += 2;
    if (tipos.includes('Atrito com sacado')) peso += 2;

    // Peso dos resultados críticos
    if (resultadosVal.includes('Cedente ameaçou encerrar relação')) peso += 3;
    if (resultadosVal.includes('Sacado ameaçou inadimplência')) peso += 3;
    if (resultadosVal.includes('Risco de cedente identificado')) peso += 4;
    if (resultadosVal.includes('Risco de sacado identificado')) peso += 3;
    if (resultadosVal.includes('Entrou em recuperação judicial')) peso += 5;
    if (resultadosVal.includes('Cedente em deterioração')) peso += 4;
    if (resultadosVal.includes('Protestos recentes identificados')) peso += 3;
    if (resultadosVal.includes('Processos relevantes recentes')) peso += 2;
    if (resultadosVal.includes('Bloqueio permanente aplicado')) peso += 5;
    if (resultadosVal.includes('Limite negado')) peso += 2;
    if (resultadosVal.includes('Cedente sem limite para operar')) peso += 3;
    if (resultadosVal.includes('NF com erro')) peso += 1;
    if (resultadosVal.includes('Escalado para jurídico')) peso += 2;
    if (resultadosVal.includes('Escalado para gestão comercial')) peso += 1;
    if (resultadosVal.includes('Protesto realizado')) peso += 4;

    // Ajuste para resultados positivos
    if (resultadosVal.includes('Resolvido no primeiro contato')) peso -= 1;
    if (resultadosVal.includes('Cedente satisfeito com solução')) peso -= 1;
    if (resultadosVal.includes('Relacionamento fortalecido')) peso -= 2;
    if (resultadosVal.includes('Pagamento confirmado pelo sacado')) peso -= 1;
    if (resultadosVal.includes('Limite aprovado')) peso -= 1;
    if (resultadosVal.includes('Limite ampliado')) peso -= 1;
    if (resultadosVal.includes('Fomento concedido')) peso -= 1;
    if (resultadosVal.includes('Aumento de limite liberado')) peso -= 1;

    // Peso dos impactos (se houver na plataforma)
    if (impactosVal.includes('Impacto na confiança do cliente')) peso += 2;
    if (impactosVal.includes('Impacto na percepção de justiça da cobrança')) peso += 1;

    return Math.max(0, Math.min(peso, 10));
  };

  const sacadosFiltrados = tipoEntidade === 'cedente' && cedenteId 
    ? sacados.filter(s => s.cedente_id === cedenteId)
    : sacados;

  const titulosFiltrados = tituloId
    ? titulos.filter(t => t.id === tituloId)
    : tipoEntidade === 'sacado' && sacadoId
    ? titulos.filter(t => t.sacado_id === sacadoId)
    : tipoEntidade === 'cedente' && cedenteId
    ? titulos.filter(t => t.cedente_id === cedenteId)
    : [];

  const entidadeSelecionadaValida = tipoEntidade === 'cedente' ? cedenteId : sacadoId;
  const isVisitaAgendada = tiposInteracao.includes('Visita in Loco Agendada');

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(createPageUrl('ListaInteracoes'))}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                Registrar Interação
              </h1>
              <p className="text-slate-600 mt-1">Nova interação com cliente</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                Tipo de Interação
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setTipoEntidade('cedente');
                    setSacadoId('');
                    setTituloId('');
                  }}
                  className={`p-6 rounded-xl border-2 transition-all duration-200 flex flex-col items-center gap-3 ${
                    tipoEntidade === 'cedente'
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500'
                      : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/50'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    tipoEntidade === 'cedente' ? 'bg-blue-500' : 'bg-slate-200'
                  }`}>
                    <Building2 className={`w-6 h-6 ${
                      tipoEntidade === 'cedente' ? 'text-white' : 'text-slate-600'
                    }`} />
                  </div>
                  <div className="text-center">
                    <p className={`font-bold text-lg ${
                      tipoEntidade === 'cedente' ? 'text-blue-900' : 'text-slate-900'
                    }`}>
                      Com Cedente
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Interação direta com o cedente
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTipoEntidade('sacado');
                    setCedenteId('');
                    setTituloId('');
                  }}
                  className={`p-6 rounded-xl border-2 transition-all duration-200 flex flex-col items-center gap-3 ${
                    tipoEntidade === 'sacado'
                      ? 'border-purple-500 bg-purple-50 ring-2 ring-purple-500'
                      : 'border-slate-200 bg-white hover:border-purple-300 hover:bg-purple-50/50'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    tipoEntidade === 'sacado' ? 'bg-purple-500' : 'bg-slate-200'
                  }`}>
                    <Users className={`w-6 h-6 ${
                      tipoEntidade === 'sacado' ? 'text-white' : 'text-slate-600'
                    }`} />
                  </div>
                  <div className="text-center">
                    <p className={`font-bold text-lg ${
                      tipoEntidade === 'sacado' ? 'text-purple-900' : 'text-slate-900'
                    }`}>
                      Com Sacado
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Interação direta com o sacado
                    </p>
                  </div>
                </button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                Selecione a Entidade
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              {tipoEntidade === 'cedente' ? (
                <>
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">
                      Cedente * <span className="text-red-500">obrigatório</span>
                    </Label>
                    <div className="flex gap-2">
                      <Select value={cedenteId} onValueChange={setCedenteId}>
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
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setModalCedente(true)}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {cedenteId && (
                    <>
                      <div>
                        <Label className="text-sm font-semibold text-slate-700 mb-2">
                          Sacado (opcional)
                        </Label>
                        <div className="flex gap-2">
                          <Select value={sacadoId} onValueChange={setSacadoId}>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione o sacado (opcional)" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={null}>Nenhum (apenas cedente)</SelectItem>
                              {sacadosFiltrados.map((sacado) => (
                                <SelectItem key={sacado.id} value={sacado.id}>
                                  {sacado.nome}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => setModalSacado(true)}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-semibold text-slate-700 mb-2">
                          Título (opcional)
                        </Label>
                        <Select value={tituloId} onValueChange={setTituloId}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o título (opcional)" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={null}>Nenhum</SelectItem>
                            {titulosFiltrados.map((titulo) => (
                              <SelectItem key={titulo.id} value={titulo.id}>
                                {titulo.numero_titulo} - R$ {titulo.valor_nominal?.toFixed(2)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2">
                      Sacado * <span className="text-red-500">obrigatório</span>
                    </Label>
                    <div className="flex gap-2">
                      <Select value={sacadoId} onValueChange={setSacadoId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o sacado" />
                        </SelectTrigger>
                        <SelectContent>
                          {sacados.map((sacado) => (
                            <SelectItem key={sacado.id} value={sacado.id}>
                              {sacado.nome} ({sacado.cedente_nome})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setModalSacado(true)}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {sacadoId && (
                    <div>
                      <Label className="text-sm font-semibold text-slate-700 mb-2">
                        Título (opcional)
                      </Label>
                      <Select value={tituloId} onValueChange={setTituloId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o título (opcional)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>Nenhum</SelectItem>
                          {titulosFiltrados.map((titulo) => (
                            <SelectItem key={titulo.id} value={titulo.id}>
                              {titulo.numero_titulo} - R$ {titulo.valor_nominal?.toFixed(2)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                Dados da Interação
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <SeletorArea 
                areaResponsavel={areaResponsavel}
                setAreaResponsavel={setAreaResponsavel}
              />

              <CheckboxGroupDinamico
                area={areaResponsavel}
                selected={tiposInteracao}
                onChange={setTiposInteracao}
              />

              {isVisitaAgendada && (
                <CamposVisitaAgendada 
                  dadosVisita={dadosVisita}
                  setDadosVisita={setDadosVisita}
                />
              )}

              <SeletorClimaDinamico
                area={areaResponsavel}
                clima={clima}
                setClima={setClima}
              />

              <ResultadosDinamicos
                area={areaResponsavel}
                selected={resultados}
                onChange={setResultados}
              />

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">
                  Observações (opcional)
                </Label>
                <Textarea
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Detalhes adicionais sobre a interação..."
                  className="h-24"
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(createPageUrl('ListaInteracoes'))}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!entidadeSelecionadaValida || !areaResponsavel || tiposInteracao.length === 0 || !clima || criarInteracaoMutation.isPending}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              {criarInteracaoMutation.isPending ? 'Salvando...' : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Registrar Interação
                </>
              )}
            </Button>
          </div>
        </form>
      </div>

      <Dialog open={modalCedente} onOpenChange={setModalCedente}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Novo Cedente</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label>Nome *</Label>
              <Input
                value={novoCedente.nome}
                onChange={(e) => setNovoCedente({ ...novoCedente, nome: e.target.value })}
                placeholder="Nome do cedente"
              />
            </div>
            <div>
              <Label>Documento (CPF/CNPJ) *</Label>
              <Input
                value={novoCedente.documento}
                onChange={(e) => setNovoCedente({ ...novoCedente, documento: e.target.value })}
                placeholder="00.000.000/0000-00"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalCedente(false)}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleCriarCedente}
                disabled={criarCedenteMutation.isPending}
                className="flex-1"
              >
                {criarCedenteMutation.isPending ? 'Criando...' : 'Criar Cedente'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={modalSacado} onOpenChange={setModalSacado}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Novo Sacado</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label>Nome *</Label>
              <Input
                value={novoSacado.nome}
                onChange={(e) => setNovoSacado({ ...novoSacado, nome: e.target.value })}
                placeholder="Nome do sacado"
              />
            </div>
            <div>
              <Label>Documento (CPF/CNPJ) *</Label>
              <Input
                value={novoSacado.documento}
                onChange={(e) => setNovoSacado({ ...novoSacado, documento: e.target.value })}
                placeholder="00.000.000/0000-00"
              />
            </div>
            {tipoEntidade === 'cedente' && (
              <div>
                <Label>Cedente Vinculado</Label>
                <Input
                  value={cedentes.find(c => c.id === cedenteId)?.nome || ''}
                  disabled
                  className="bg-slate-50"
                />
              </div>
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalSacado(false)}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleCriarSacado}
                disabled={criarSacadoMutation.isPending}
                className="flex-1"
              >
                {criarSacadoMutation.isPending ? 'Criando...' : 'Criar Sacado'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
