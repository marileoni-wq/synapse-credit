import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle2, Save } from "lucide-react";
import { toast } from "sonner";

import SeletorEntidades from "../components/interacoes/SeletorEntidades";
import SeletorArea from "../components/interacoes/SeletorArea";
import CheckboxGroup from "../components/interacoes/CheckboxGroup";
import SeletorClima from "../components/interacoes/SeletorClima";

const tiposInteracao = [
  "Dúvida de cobrança",
  "Reclamação / Insatisfação",
  "Conflito / Discussão tensa",
  "Pedido de protesto",
  "Pedido de renegociação",
  "Reajuste de condição",
  "Ajuste operacional",
  "Elogio / Feedback positivo",
  "Reunião realizada",
  "Reunião cancelada"
];

const resultados = [
  "Resolvido no primeiro contato",
  "Em acompanhamento",
  "Escalado internamente",
  "Gerou ajuste operacional",
  "Gerou revisão de condição de crédito",
  "Cliente ameaçou encerrar relação",
  "Cliente efetivamente encerrou relação"
];

const impactos = [
  "Impacto na confiança do cliente",
  "Impacto na percepção de justiça da cobrança",
  "Impacto na percepção de segurança do sistema",
  "Impacto positivo (cliente se sentiu cuidado)"
];

export default function NovaInteracao() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [cedenteId, setCedenteId] = useState('');
  const [sacadoId, setSacadoId] = useState('');
  const [tituloId, setTituloId] = useState('');
  const [area, setArea] = useState('');
  const [tiposSelecionados, setTiposSelecionados] = useState([]);
  const [clima, setClima] = useState('');
  const [resultadosSelecionados, setResultadosSelecionados] = useState([]);
  const [impactosSelecionados, setImpactosSelecionados] = useState([]);
  const [observacao, setObservacao] = useState('');

  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const cedenteNome = cedentes.find(c => c.id === cedenteId)?.nome || '';

  const criarInteracaoMutation = useMutation({
    mutationFn: async (data) => {
      // Calcular métricas automaticamente
      const pesoAtrito = calcularPesoAtrito(data);
      const ePositiva = verificarSePositiva(data);
      const eCritica = verificarSeCritica(data);

      return base44.entities.Interacao.create({
        ...data,
        peso_atrito: pesoAtrito,
        e_positiva: ePositiva,
        e_critica: eCritica,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interacoes'] });
      toast.success('Interação registrada com sucesso!');
      navigate(createPageUrl('ListaInteracoes'));
    },
    onError: () => {
      toast.error('Erro ao registrar interação');
    },
  });

  const calcularPesoAtrito = (data) => {
    let peso = 0;
    
    // Clima
    if (data.clima === 'Tenso') peso += 3;
    if (data.clima === 'Crítico') peso += 5;
    
    // Tipos de interação
    if (data.tipos_interacao.includes('Conflito / Discussão tensa')) peso += 4;
    if (data.tipos_interacao.includes('Reclamação / Insatisfação')) peso += 2;
    if (data.tipos_interacao.includes('Pedido de protesto')) peso += 5;
    if (data.tipos_interacao.includes('Reunião cancelada')) peso += 1;
    
    // Resultados
    if (data.resultados.includes('Cliente ameaçou encerrar relação')) peso += 5;
    if (data.resultados.includes('Cliente efetivamente encerrou relação')) peso += 10;
    if (data.resultados.includes('Gerou revisão de condição de crédito')) peso += 2;
    
    // Impactos
    if (data.impactos.includes('Impacto na confiança do cliente')) peso += 2;
    
    return Math.min(peso, 10); // Máximo 10
  };

  const verificarSePositiva = (data) => {
    return data.tipos_interacao.includes('Elogio / Feedback positivo') ||
           data.impactos.includes('Impacto positivo (cliente se sentiu cuidado)') ||
           (data.clima === 'Suave' && data.resultados.includes('Resolvido no primeiro contato'));
  };

  const verificarSeCritica = (data) => {
    return data.clima === 'Crítico' ||
           data.tipos_interacao.includes('Conflito / Discussão tensa') ||
           data.tipos_interacao.includes('Pedido de protesto') ||
           data.resultados.includes('Cliente ameaçou encerrar relação') ||
           data.resultados.includes('Cliente efetivamente encerrou relação');
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!cedenteId || !area || tiposSelecionados.length === 0 || !clima) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    criarInteracaoMutation.mutate({
      cedente_id: cedenteId,
      cedente_nome: cedenteNome,
      sacado_id: sacadoId || null,
      titulo_id: tituloId || null,
      area_responsavel: area,
      tipos_interacao: tiposSelecionados,
      clima,
      resultados: resultadosSelecionados,
      impactos: impactosSelecionados,
      observacao: observacao.trim() || null,
    });
  };

  const podeSubmeter = cedenteId && area && tiposSelecionados.length > 0 && clima;

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(createPageUrl('ListaInteracoes'))}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Nova Interação</h1>
            <p className="text-slate-600 mt-1">Registro rápido de contato com cedente/sacado</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Identificação */}
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-bold text-slate-900">
                  1. Identificação <Badge variant="outline" className="ml-2 text-red-600">Obrigatório</Badge>
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-5">
              <SeletorEntidades
                cedenteId={cedenteId}
                setCedenteId={setCedenteId}
                sacadoId={sacadoId}
                setSacadoId={setSacadoId}
                tituloId={tituloId}
                setTituloId={setTituloId}
                cedentes={cedentes}
              />
            </CardContent>
          </Card>

          {/* 2. Área Responsável */}
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                2. Área que está registrando <Badge variant="outline" className="ml-2 text-red-600">Obrigatório</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <SeletorArea area={area} setArea={setArea} />
            </CardContent>
          </Card>

          {/* 3. Tipo de Interação */}
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                3. Tipo de interação <Badge variant="outline" className="ml-2 text-red-600">Múltipla escolha</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <CheckboxGroup
                options={tiposInteracao}
                selected={tiposSelecionados}
                onChange={setTiposSelecionados}
              />
            </CardContent>
          </Card>

          {/* 4. Clima */}
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                4. Clima da interação <Badge variant="outline" className="ml-2 text-red-600">Obrigatório</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <SeletorClima clima={clima} setClima={setClima} />
            </CardContent>
          </Card>

          {/* 5. Resultado */}
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                5. Resultado da interação <Badge variant="outline" className="ml-2">Múltipla escolha</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <CheckboxGroup
                options={resultados}
                selected={resultadosSelecionados}
                onChange={setResultadosSelecionados}
              />
            </CardContent>
          </Card>

          {/* 6. Impacto */}
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                6. Impacto na relação <Badge variant="outline" className="ml-2">Múltipla escolha</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <CheckboxGroup
                options={impactos}
                selected={impactosSelecionados}
                onChange={setImpactosSelecionados}
              />
            </CardContent>
          </Card>

          {/* 7. Observação */}
          <Card className="bg-white border-slate-200">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                7. Observação <Badge variant="outline" className="ml-2 text-slate-500">Opcional</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <Textarea
                placeholder="Adicione contexto adicional se necessário (máximo 200 caracteres)..."
                value={observacao}
                onChange={(e) => setObservacao(e.target.value.slice(0, 200))}
                className="min-h-20"
                maxLength={200}
              />
              <p className="text-xs text-slate-500 mt-2">
                {observacao.length}/200 caracteres
              </p>
            </CardContent>
          </Card>

          {/* Botões */}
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
              disabled={!podeSubmeter || criarInteracaoMutation.isPending}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              {criarInteracaoMutation.isPending ? (
                <>Salvando...</>
              ) : (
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