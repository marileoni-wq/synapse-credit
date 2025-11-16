import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Upload, FileText, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";

export default function UploadSerasa() {
  const queryClient = useQueryClient();
  const [tipoEntidade, setTipoEntidade] = useState("Cedente");
  const [entidadeSelecionada, setEntidadeSelecionada] = useState(null);
  const [arquivo, setArquivo] = useState(null);
  const [processando, setProcessando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState(null);

  const { data: cedentes = [] } = useQuery({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ["sacados"],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const criarDadosSerasaMutation = useMutation({
    mutationFn: (dados) => base44.entities.DadosSerasa.create(dados),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dados-serasa"] });
      toast.success("Dados Serasa salvos com sucesso!");
      setArquivo(null);
      setEntidadeSelecionada(null);
      setResultado(null);
    },
  });

  const entidades = tipoEntidade === "Cedente" ? cedentes : sacados;

  const handleArquivoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ["application/pdf", "text/csv", "application/vnd.ms-excel"];
      if (!validTypes.includes(file.type)) {
        toast.error("Tipo de arquivo não suportado. Use PDF ou CSV.");
        return;
      }
      setArquivo(file);
      setErro(null);
      setResultado(null);
    }
  };

  const handleProcessar = async () => {
    if (!arquivo || !entidadeSelecionada) {
      toast.error("Selecione uma entidade e um arquivo");
      return;
    }

    setProcessando(true);
    setErro(null);
    setResultado(null);

    try {
      // Upload do arquivo
      const { file_url } = await base44.integrations.Core.UploadFile({ file: arquivo });

      // Schema para extração
      const schema = {
        type: "object",
        properties: {
          score_serasa: { type: "number" },
          classificacao_risco: { type: "string" },
          protestos: { type: "number" },
          valor_protestos: { type: "number" },
          acoes_judiciais: { type: "number" },
          valor_acoes_judiciais: { type: "number" },
          cheques_sem_fundo: { type: "number" },
          valor_cheques_sem_fundo: { type: "number" },
          pendencias_financeiras: { type: "number" },
          valor_pendencias: { type: "number" },
          consultas_credito: { type: "number" },
          falencias_concordatas: { type: "number" },
        },
      };

      // Extrair dados
      const { status, output, details } = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: schema,
      });

      if (status === "error") {
        setErro(details || "Erro ao processar o arquivo");
        toast.error("Erro ao processar o arquivo");
        return;
      }

      setResultado({ ...output, arquivo_url: file_url });
      toast.success("Arquivo processado com sucesso!");
    } catch (error) {
      setErro(error.message || "Erro ao processar arquivo");
      toast.error("Erro ao processar arquivo");
    } finally {
      setProcessando(false);
    }
  };

  const handleSalvar = async () => {
    if (!resultado || !entidadeSelecionada) return;

    const entidade = entidades.find((e) => e.id === entidadeSelecionada);

    // Classificar risco baseado no score
    let classificacaoRisco = "Baixo";
    let statusAnalise = "Aprovado";

    if (resultado.score_serasa) {
      if (resultado.score_serasa < 300) {
        classificacaoRisco = "Muito Alto";
        statusAnalise = "Reprovado";
      } else if (resultado.score_serasa < 500) {
        classificacaoRisco = "Alto";
        statusAnalise = "Atenção";
      } else if (resultado.score_serasa < 700) {
        classificacaoRisco = "Médio";
        statusAnalise = "Atenção";
      }
    }

    // Considerar protestos e ações judiciais
    if (resultado.protestos > 0 || resultado.acoes_judiciais > 0) {
      statusAnalise = "Atenção";
    }
    if (resultado.protestos > 3 || resultado.acoes_judiciais > 2) {
      statusAnalise = "Reprovado";
    }

    const dadosSerasa = {
      tipo_entidade: tipoEntidade,
      entidade_id: entidadeSelecionada,
      entidade_nome: entidade.nome,
      documento: entidade.documento,
      score_serasa: resultado.score_serasa || 0,
      classificacao_risco: resultado.classificacao_risco || classificacaoRisco,
      protestos: resultado.protestos || 0,
      valor_protestos: resultado.valor_protestos || 0,
      acoes_judiciais: resultado.acoes_judiciais || 0,
      valor_acoes_judiciais: resultado.valor_acoes_judiciais || 0,
      cheques_sem_fundo: resultado.cheques_sem_fundo || 0,
      valor_cheques_sem_fundo: resultado.valor_cheques_sem_fundo || 0,
      pendencias_financeiras: resultado.pendencias_financeiras || 0,
      valor_pendencias: resultado.valor_pendencias || 0,
      consultas_credito: resultado.consultas_credito || 0,
      falencias_concordatas: resultado.falencias_concordatas || 0,
      data_consulta: new Date().toISOString().split("T")[0],
      arquivo_url: resultado.arquivo_url,
      status_analise: statusAnalise,
    };

    criarDadosSerasaMutation.mutate(dadosSerasa);
  };

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link to={createPageUrl("Dashboard")}>
            <Button variant="outline" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Upload Relatório Serasa</h1>
            <p className="text-slate-600 mt-1">Extraia dados de crédito automaticamente</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>1. Selecione a Entidade</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Tipo de Entidade</Label>
              <Select value={tipoEntidade} onValueChange={setTipoEntidade}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cedente">Cedente</SelectItem>
                  <SelectItem value="Sacado">Sacado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{tipoEntidade}</Label>
              <Select value={entidadeSelecionada || ""} onValueChange={setEntidadeSelecionada}>
                <SelectTrigger>
                  <SelectValue placeholder={`Selecione um ${tipoEntidade.toLowerCase()}`} />
                </SelectTrigger>
                <SelectContent>
                  {entidades.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.nome} - {e.documento}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Upload do Relatório</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Arquivo (PDF ou CSV)</Label>
              <Input type="file" accept=".pdf,.csv" onChange={handleArquivoChange} />
              {arquivo && (
                <p className="text-sm text-slate-600 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  {arquivo.name}
                </p>
              )}
            </div>

            <Button
              onClick={handleProcessar}
              disabled={!arquivo || !entidadeSelecionada || processando}
              className="w-full"
            >
              {processando ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Processar Arquivo
                </>
              )}
            </Button>

            {erro && (
              <Alert variant="destructive">
                <AlertCircle className="w-4 h-4" />
                <AlertDescription>{erro}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {resultado && (
          <Card className="border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-900">
                <CheckCircle2 className="w-5 h-5" />
                3. Dados Extraídos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-700">Score Serasa</Label>
                  <p className="text-2xl font-bold text-slate-900">{resultado.score_serasa || "N/A"}</p>
                </div>
                <div>
                  <Label className="text-slate-700">Classificação de Risco</Label>
                  <p className="text-lg font-semibold text-slate-900">{resultado.classificacao_risco || "N/A"}</p>
                </div>
                <div>
                  <Label className="text-slate-700">Protestos</Label>
                  <p className="text-lg font-semibold text-slate-900">{resultado.protestos || 0}</p>
                </div>
                <div>
                  <Label className="text-slate-700">Valor Protestos</Label>
                  <p className="text-lg font-semibold text-slate-900">
                    R$ {(resultado.valor_protestos || 0).toLocaleString("pt-BR")}
                  </p>
                </div>
                <div>
                  <Label className="text-slate-700">Ações Judiciais</Label>
                  <p className="text-lg font-semibold text-slate-900">{resultado.acoes_judiciais || 0}</p>
                </div>
                <div>
                  <Label className="text-slate-700">Valor Ações</Label>
                  <p className="text-lg font-semibold text-slate-900">
                    R$ {(resultado.valor_acoes_judiciais || 0).toLocaleString("pt-BR")}
                  </p>
                </div>
                <div>
                  <Label className="text-slate-700">Cheques Sem Fundo</Label>
                  <p className="text-lg font-semibold text-slate-900">{resultado.cheques_sem_fundo || 0}</p>
                </div>
                <div>
                  <Label className="text-slate-700">Pendências Financeiras</Label>
                  <p className="text-lg font-semibold text-slate-900">{resultado.pendencias_financeiras || 0}</p>
                </div>
                <div>
                  <Label className="text-slate-700">Consultas Crédito (90d)</Label>
                  <p className="text-lg font-semibold text-slate-900">{resultado.consultas_credito || 0}</p>
                </div>
                <div>
                  <Label className="text-slate-700">Falências/Concordatas</Label>
                  <p className="text-lg font-semibold text-slate-900">{resultado.falencias_concordatas || 0}</p>
                </div>
              </div>

              <Button onClick={handleSalvar} className="w-full" disabled={criarDadosSerasaMutation.isPending}>
                {criarDadosSerasaMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar Dados Serasa"
                )}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}