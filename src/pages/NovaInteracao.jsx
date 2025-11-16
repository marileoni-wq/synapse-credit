import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MessageSquare, Save } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

import SeletorEntidades from "../components/interacoes/SeletorEntidades";
import SeletorArea from "../components/interacoes/SeletorArea";
import CheckboxGroupDinamico from "../components/interacoes/CheckboxGroupDinamico";
import SeletorClimaDinamico from "../components/interacoes/SeletorClimaDinamico";
import ResultadosDinamicos from "../components/interacoes/ResultadosDinamicos";

export default function NovaInteracao() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tipoEntidade, setTipoEntidade] = useState('sacado');
  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [tituloId, setTituloId] = useState('');
  const [areaResponsavel, setAreaResponsavel] = useState('');
  const [tiposInteracao, setTiposInteracao] = useState([]);
  const [clima, setClima] = useState('');
  const [resultados, setResultados] = useState([]);
  const [impactos, setImpactos] = useState([]);
  const [observacao, setObservacao] = useState('');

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

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!areaResponsavel || tiposInteracao.length === 0 || !clima) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    const cedenteSelecionado = tipoEntidade === 'cedente' 
      ? cedentes.find(c => c.id === cedenteId)
      : sacados.find(s => s.id === sacadoId);

    const finalCedenteId = tipoEntidade === 'cedente' ? cedenteId : cedenteSelecionado?.cedente_id;
    const finalCedenteNome = tipoEntidade === 'cedente' 
      ? cedenteSelecionado?.nome 
      : cedenteSelecionado?.cedente_nome;

    const sacadoSelecionado = sacados.find(s => s.id === sacadoId);

    const pesoAtrito = calcularPesoAtrito(tiposInteracao, clima, resultados, impactos);
    const eCritica = clima === 'Crítico' || resultados.includes('Cliente ameaçou encerrar relação') || resultados.includes('Cliente efetivamente encerrou relação');
    const ePositiva = clima === 'Suave' && resultados.includes('Resolvido no primeiro contato');

    criarInteracaoMutation.mutate({
      cedente_id: finalCedenteId,
      cedente_nome: finalCedenteNome,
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
            <CardContent className="pt-5">
              <SeletorEntidades
                tipoEntidade={tipoEntidade}
                cedenteId={cedenteId}
                setCedenteId={setCedenteId}
                sacadoId={sacadoId}
                setSacadoId={setSacadoId}
                tituloId={tituloId}
                setTituloId={setTituloId}
                cedentes={cedentes}
                sacados={sacados}
                titulos={titulos}
              />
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
                areaResponsavel={areaResponsavel}
                tiposInteracao={tiposInteracao}
                setTiposInteracao={setTiposInteracao}
              />

              <SeletorClimaDinamico
                clima={clima}
                setClima={setClima}
                tiposInteracao={tiposInteracao}
              />

              <ResultadosDinamicos
                resultados={resultados}
                setResultados={setResultados}
                impactos={impactos}
                setImpactos={setImpactos}
                tiposInteracao={tiposInteracao}
                clima={clima}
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
              disabled={!areaResponsavel || tiposInteracao.length === 0 || !clima || criarInteracaoMutation.isPending}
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
    </div>
  );
}