import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MessageSquare, Save, Plus } from "lucide-react";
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

export default function NovaInteracao() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [tituloId, setTituloId] = useState('');
  const [areaResponsavel, setAreaResponsavel] = useState('');
  const [tiposInteracao, setTiposInteracao] = useState([]);
  const [clima, setClima] = useState('');
  const [resultados, setResultados] = useState([]);
  const [impactos, setImpactos] = useState([]);
  const [observacao, setObservacao] = useState('');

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
      setModalSacado(false);
      setNovoSacado({ nome: '', documento: '' });
      toast.success('Sacado criado com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao criar sacado');
    },
  });

  const criarInteracaoMutation = useMutation({
    mutationFn: (data) => base44.entities.Interacao.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      toast.success('Interação registrada com sucesso!');
      if (sacadoId) {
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
    if (!novoSacado.nome || !novoSacado.documento || !cedenteId) {
      toast.error('Preencha nome, documento e selecione um cedente');
      return;
    }
    const cedente = cedentes.find(c => c.id === cedenteId);
    criarSacadoMutation.mutate({
      ...novoSacado,
      cedente_id: cedenteId,
      cedente_nome: cedente?.nome,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!cedenteId || !areaResponsavel || tiposInteracao.length === 0 || !clima) {
      toast.error('Preencha todos os campos obrigatórios (Cedente, Área, Tipos de Interação e Clima)');
      return;
    }

    const cedenteSelecionado = cedentes.find(c => c.id === cedenteId);
    const sacadoSelecionado = sacados.find(s => s.id === sacadoId);

    const pesoAtrito = calcularPesoAtrito(tiposInteracao, clima, resultados, impactos);
    const eCritica = clima === 'Crítico' || resultados.includes('Cliente ameaçou encerrar relação') || resultados.includes('Cliente efetivamente encerrou relação');
    const ePositiva = clima === 'Suave' && resultados.includes('Resolvido no primeiro contato');

    criarInteracaoMutation.mutate({
      cedente_id: cedenteId,
      cedente_nome: cedenteSelecionado?.nome,
      sacado_id: sacadoId || null,
      sacado_nome: sacadoSelecionado?.nome || null,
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
    });
  };

  const calcularPesoAtrito = (tipos, climaVal, resultadosVal, impactosVal) => {
    let peso = 0;

    if (climaVal === 'Crítico') peso += 4;
    else if (climaVal === 'Tenso') peso += 2;
    else if (climaVal === 'Neutro') peso += 1;

    if (tipos.includes('Conflito / Discussão tensa')) peso += 3;
    if (tipos.includes('Reclamação / Insatisfação')) peso += 2;
    if (tipos.includes('Dúvida de cobrança')) peso += 1;

    if (resultadosVal.includes('Cliente ameaçou encerrar relação')) peso += 3;
    if (resultadosVal.includes('Cliente efetivamente encerrou relação')) peso += 5;
    if (resultadosVal.includes('Escalado internamente')) peso += 1;

    if (impactosVal.includes('Impacto na confiança do cliente')) peso += 2;
    if (impactosVal.includes('Impacto na percepção de justiça da cobrança')) peso += 1;

    return Math.min(peso, 10);
  };

  const sacadosFiltrados = cedenteId 
    ? sacados.filter(s => s.cedente_id === cedenteId)
    : [];

  const titulosFiltrados = sacadoId
    ? titulos.filter(t => t.sacado_id === sacadoId)
    : cedenteId
    ? titulos.filter(t => t.cedente_id === cedenteId)
    : [];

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
                Entidade Relacionada
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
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

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">
                  Sacado (opcional)
                </Label>
                <div className="flex gap-2">
                  <Select 
                    value={sacadoId} 
                    onValueChange={setSacadoId}
                    disabled={!cedenteId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={cedenteId ? "Selecione o sacado" : "Selecione um cedente primeiro"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sem-sacado">Sem sacado específico</SelectItem>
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
                    disabled={!cedenteId}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2">
                  Título (opcional)
                </Label>
                <Select 
                  value={tituloId} 
                  onValueChange={setTituloId}
                  disabled={!cedenteId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={cedenteId ? "Selecione o título" : "Selecione um cedente primeiro"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sem-titulo">Sem título específico</SelectItem>
                    {titulosFiltrados.map((titulo) => (
                      <SelectItem key={titulo.id} value={titulo.id}>
                        {titulo.numero_titulo} - R$ {titulo.valor_nominal?.toFixed(2)}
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
              disabled={!cedenteId || !areaResponsavel || tiposInteracao.length === 0 || !clima || criarInteracaoMutation.isPending}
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

      {/* Modal Criar Cedente */}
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

      {/* Modal Criar Sacado */}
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