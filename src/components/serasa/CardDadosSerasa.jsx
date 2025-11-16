import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, AlertTriangle, TrendingDown, FileText, ExternalLink } from "lucide-react";
import { formatarValor } from "@/components/utils/formatters";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const statusColors = {
  Aprovado: "bg-green-100 text-green-800 border-green-200",
  Atenção: "bg-amber-100 text-amber-800 border-amber-200",
  Reprovado: "bg-red-100 text-red-800 border-red-200",
};

const riscoColors = {
  Baixo: "text-green-600",
  Médio: "text-amber-600",
  Alto: "text-orange-600",
  "Muito Alto": "text-red-600",
};

export default function CardDadosSerasa({ tipoEntidade, entidadeId }) {
  const { data: dadosSerasa = [], isLoading } = useQuery({
    queryKey: ["dados-serasa", tipoEntidade, entidadeId],
    queryFn: async () => {
      const dados = await base44.entities.DadosSerasa.filter({
        tipo_entidade: tipoEntidade,
        entidade_id: entidadeId,
      });
      return dados.sort((a, b) => new Date(b.data_consulta) - new Date(a.data_consulta));
    },
    enabled: !!entidadeId,
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-slate-400 text-center">Carregando dados Serasa...</p>
        </CardContent>
      </Card>
    );
  }

  if (!dadosSerasa || dadosSerasa.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-6">
          <div className="text-center text-slate-400">
            <Shield className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">Nenhum dado Serasa cadastrado</p>
            <p className="text-sm mt-1">Faça upload de um relatório para análise de crédito</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const dadoMaisRecente = dadosSerasa[0];
  const temHistorico = dadosSerasa.length > 1;

  return (
    <Card className="border-slate-200">
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-600" />
            Análise Serasa
          </CardTitle>
          {dadoMaisRecente?.status_analise && (
            <Badge className={`${statusColors[dadoMaisRecente.status_analise]} border`}>
              {dadoMaisRecente.status_analise}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-5 space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-lg">
            <p className="text-sm text-slate-600 mb-1">Score Serasa</p>
            <p className="text-3xl font-bold text-slate-900">{dadoMaisRecente.score_serasa || "N/A"}</p>
            <p className="text-xs text-slate-500 mt-1">Escala 0-1000</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-lg">
            <p className="text-sm text-slate-600 mb-1">Classificação de Risco</p>
            <p className={`text-2xl font-bold ${dadoMaisRecente.classificacao_risco ? riscoColors[dadoMaisRecente.classificacao_risco] : 'text-slate-900'}`}>
              {dadoMaisRecente.classificacao_risco || "N/A"}
            </p>
            {dadoMaisRecente.data_consulta && (
              <p className="text-xs text-slate-500 mt-1">
                Consulta: {format(new Date(dadoMaisRecente.data_consulta), "dd/MM/yyyy", { locale: ptBR })}
              </p>
            )}
          </div>
        </div>

        {dadoMaisRecente.protestos > 0 && (
  <div className="flex justify-between">
    <span className="text-red-700">Protestos:</span>
    <span className="font-semibold text-red-900">
      {dadoMaisRecente.protestos} (
        {formatarValor(dadoMaisRecente?.valor_protestos ?? 0)}
      )
    </span>
  </div>
)}

         {dadoMaisRecente.acoes_judiciais > 0 && (
  <div className="flex justify-between">
    <span className="text-red-700">Ações Judiciais:</span>
    <span className="font-semibold text-red-900">
      {dadoMaisRecente.acoes_judiciais} (
        {formatarValor(dadoMaisRecente?.valor_acoes_judiciais ?? 0)}
      )
    </span>
  </div>
)}
          dadoMaisRecente.falencias_concordatas > 0) && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <p className="font-semibold text-red-900">Indicadores Críticos</p>
            </div>
            <div className="grid gap-2 text-sm">
              {dadoMaisRecente.protestos > 0 && (
                <div className="flex justify-between">
                  <span className="text-red-700">Protestos:</span>
                  <span className="font-semibold text-red-900">
                    {dadoMaisRecente.protestos} ({formatarValor(dadoMaisRecente?.valor_protestos)})
                  </span>
                </div>
              )}
              {dadoMaisRecente.acoes_judiciais > 0 && (
                <div className="flex justify-between">
                  <span className="text-red-700">Ações Judiciais:</span>
                  <span className="font-semibold text-red-900">
                    {dadoMaisRecente.acoes_judiciais} ({formatarValor(dadoMaisRecente?.valor_acoes_judiciais)})
                  </span>
                </div>
              )}
              {dadoMaisRecente.falencias_concordatas > 0 && (
                <div className="flex justify-between">
                  <span className="text-red-700">Falências/Concordatas:</span>
                  <span className="font-semibold text-red-900">{dadoMaisRecente.falencias_concordatas}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-700">Outras Informações</p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Cheques Sem Fundo:</span>
              <span className="font-medium text-slate-900">{dadoMaisRecente.cheques_sem_fundo || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Pendências:</span>
              <span className="font-medium text-slate-900">{dadoMaisRecente.pendencias_financeiras || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Consultas (90d):</span>
              <span className="font-medium text-slate-900">{dadoMaisRecente.consultas_credito || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Valor Pendências:</span>
              <span className="font-medium text-slate-900">{formatarValor(dadoMaisRecente?.valor_pendencias)}</span>
            </div>
          </div>
        </div>

        {dadoMaisRecente.arquivo_url && (
          <a
            href={dadoMaisRecente.arquivo_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 transition-colors"
          >
            <FileText className="w-4 h-4" />
            Ver Relatório Original
            <ExternalLink className="w-3 h-3" />
          </a>
        )}

        {temHistorico && (
          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 mb-3">
              <TrendingDown className="w-4 h-4 text-slate-600" />
              <p className="text-sm font-medium text-slate-700">Histórico ({dadosSerasa.length} consultas)</p>
            </div>
            <div className="space-y-2">
              {dadosSerasa.slice(1, 4).map((dado, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm p-2 bg-slate-50 rounded">
                  <span className="text-slate-600">
                    {dado.data_consulta && format(new Date(dado.data_consulta), "dd/MM/yyyy", { locale: ptBR })}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-slate-900">Score: {dado.score_serasa || "N/A"}</span>
                    {dado.classificacao_risco && (
                      <Badge variant="outline" className="text-xs">
                        {dado.classificacao_risco}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}