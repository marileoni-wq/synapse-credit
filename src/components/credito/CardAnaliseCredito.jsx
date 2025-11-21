import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, AlertTriangle, CheckCircle, XCircle, Loader2 } from "lucide-react";

export default function CardAnaliseCredito({ documento, entidadeNome }) {
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState(null);

  const executarAnalise = async () => {
    setLoading(true);
    setErro(null);
    setResultado(null);

    try {
      const response = await base44.functions.invoke('analisarCredito', { documento });
      
      if (response.data.success) {
        setResultado(response.data);
      } else {
        setErro(response.data.error || 'Erro ao consultar análise');
      }
    } catch (error) {
      console.error('Erro na análise:', error);
      setErro('Erro ao executar análise de crédito');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    if (!status) return 'bg-gray-100 text-gray-800';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('aprovado') || statusLower.includes('positivo')) {
      return 'bg-green-100 text-green-800';
    }
    if (statusLower.includes('atenção') || statusLower.includes('moderado')) {
      return 'bg-amber-100 text-amber-800';
    }
    if (statusLower.includes('reprovado') || statusLower.includes('negativo')) {
      return 'bg-red-100 text-red-800';
    }
    return 'bg-blue-100 text-blue-800';
  };

  const getStatusIcon = (status) => {
    if (!status) return <AlertTriangle className="w-4 h-4" />;
    const statusLower = status.toLowerCase();
    if (statusLower.includes('aprovado') || statusLower.includes('positivo')) {
      return <CheckCircle className="w-4 h-4" />;
    }
    if (statusLower.includes('reprovado') || statusLower.includes('negativo')) {
      return <XCircle className="w-4 h-4" />;
    }
    return <AlertTriangle className="w-4 h-4" />;
  };

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold text-slate-900">
            Análise de Crédito Externa
          </CardTitle>
          <Button
            onClick={executarAnalise}
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Consultando...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                Consultar
              </>
            )}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {erro && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <XCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-red-900">Erro na Consulta</p>
              <p className="text-sm text-red-700 mt-1">{erro}</p>
            </div>
          </div>
        )}

        {!resultado && !erro && !loading && (
          <div className="text-center py-8">
            <Search className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">
              Clique em "Consultar" para realizar análise de crédito de <strong>{entidadeNome}</strong>
            </p>
            <p className="text-sm text-slate-400 mt-1">Documento: {documento}</p>
          </div>
        )}

        {resultado && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <p className="text-sm text-slate-500">Tipo de Consulta</p>
                <p className="font-semibold text-slate-900">{resultado.tipo}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">Documento</p>
                <p className="font-mono text-slate-900">{documento}</p>
              </div>
            </div>

            {resultado.resultado && (
              <div className="space-y-3">
                {/* Status geral */}
                {resultado.resultado.status && (
                  <div className="flex items-center gap-2">
                    <Badge className={`${getStatusColor(resultado.resultado.status)} flex items-center gap-2`}>
                      {getStatusIcon(resultado.resultado.status)}
                      {resultado.resultado.status}
                    </Badge>
                  </div>
                )}

                {/* Score */}
                {resultado.resultado.score !== undefined && (
                  <div>
                    <p className="text-sm text-slate-500 mb-1">Score de Crédito</p>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-slate-100 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            resultado.resultado.score >= 700 ? 'bg-green-500' :
                            resultado.resultado.score >= 400 ? 'bg-amber-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${(resultado.resultado.score / 1000) * 100}%` }}
                        />
                      </div>
                      <span className="font-bold text-slate-900">{resultado.resultado.score}</span>
                    </div>
                  </div>
                )}

                {/* Mensagem */}
                {resultado.resultado.mensagem && (
                  <div className="bg-slate-50 rounded-lg p-4">
                    <p className="text-sm text-slate-700">{resultado.resultado.mensagem}</p>
                  </div>
                )}

                {/* Recomendação */}
                {resultado.resultado.recomendacao && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm font-medium text-blue-900 mb-1">Recomendação</p>
                    <p className="text-sm text-blue-700">{resultado.resultado.recomendacao}</p>
                  </div>
                )}

                {/* Detalhes adicionais */}
                {resultado.resultado.detalhes && (
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                    {Object.entries(resultado.resultado.detalhes).map(([key, value]) => (
                      <div key={key}>
                        <p className="text-xs text-slate-500 mb-0.5 capitalize">{key.replace(/_/g, ' ')}</p>
                        <p className="text-sm font-medium text-slate-900">{value}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}