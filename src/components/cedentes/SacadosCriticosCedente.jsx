import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingDown, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { formatarValor } from "@/components/utils/formatters";
import { format, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";

/**
 * Componente que exibe os Sacados Críticos de um Cedente
 * Mostra quais sacados estão causando impacto no health do cedente
 */
export default function SacadosCriticosCedente({ sacados, titulos }) {
  // Filtrar sacados críticos ou bloqueados
  const sacadosCriticos = sacados.filter(s => 
    s.bloqueado === true || s.health_sacado === 'Crítico'
  );

  if (sacadosCriticos.length === 0) {
    return null; // Não exibir se não houver sacados críticos
  }

  // Calcular informações de cada sacado crítico
  const sacadosComInfo = sacadosCriticos.map(sacado => {
    const titulosSacado = titulos.filter(t => t.sacado_id === sacado.id);
    const titulosEmAtraso = titulosSacado.filter(t => t.status === 'Em Atraso');
    const valorAtraso = titulosEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    // Encontrar título mais antigo em atraso
    const tituloMaisAntigo = titulosEmAtraso.sort((a, b) => 
      new Date(a.data_vencimento) - new Date(b.data_vencimento)
    )[0];
    
    const diasAtraso = tituloMaisAntigo 
      ? differenceInDays(new Date(), new Date(tituloMaisAntigo.data_vencimento))
      : 0;

    return {
      ...sacado,
      valorAtraso,
      diasAtraso,
      qtdTitulosAtraso: titulosEmAtraso.length,
    };
  });

  // Ordenar por valor em atraso (maior primeiro)
  sacadosComInfo.sort((a, b) => b.valorAtraso - a.valorAtraso);

  return (
    <Card className="bg-white border-0 shadow-xl">
      <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-red-50 to-transparent">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-6 h-6 text-red-600" />
          <div>
            <CardTitle className="text-xl font-bold text-slate-900">
              Sacados Críticos deste Cedente
            </CardTitle>
            <p className="text-sm text-slate-600 mt-1">
              {sacadosCriticos.length} sacado(s) em situação crítica impactando o health do cedente
            </p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-6">
        <div className="space-y-4">
          {sacadosComInfo.map((sacado) => (
            <Link
              key={sacado.id}
              to={`${createPageUrl('DetalhesSacado')}?id=${sacado.id}`}
              className="block p-5 border-2 border-red-200 bg-red-50/30 rounded-xl hover:shadow-lg hover:border-red-300 transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-3">
                    <h3 className="font-bold text-lg text-slate-900">{sacado.nome}</h3>
                    {sacado.bloqueado && (
                      <Badge className="bg-red-600 text-white border-0">
                        🔒 BLOQUEADO
                      </Badge>
                    )}
                    <Badge className="bg-red-100 text-red-800 border-red-200">
                      {sacado.health_sacado}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="flex items-center gap-2 bg-white rounded-lg p-3 border border-red-200">
                      <TrendingDown className="w-5 h-5 text-red-600" />
                      <div>
                        <p className="text-xs text-slate-500">Valor em Atraso</p>
                        <p className="text-base font-bold text-red-900">
                          {formatarValor(sacado.valorAtraso)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 bg-white rounded-lg p-3 border border-red-200">
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                      <div>
                        <p className="text-xs text-slate-500">Títulos em Atraso</p>
                        <p className="text-base font-bold text-slate-900">
                          {sacado.qtdTitulosAtraso} título(s)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 bg-white rounded-lg p-3 border border-red-200">
                      <Calendar className="w-5 h-5 text-purple-600" />
                      <div>
                        <p className="text-xs text-slate-500">Atraso Mais Antigo</p>
                        <p className="text-base font-bold text-slate-900">
                          {sacado.diasAtraso > 0 ? `${sacado.diasAtraso} dia(s)` : '-'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {sacado.bloqueado && sacado.motivo_bloqueio && (
                    <div className="mt-3 p-3 bg-red-100 rounded-lg border border-red-200">
                      <p className="text-sm text-red-800">
                        <strong>Motivo do bloqueio:</strong> {sacado.motivo_bloqueio}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-amber-800">
              <p className="font-semibold mb-1">Impacto no Cedente:</p>
              <p>
                {sacadosCriticos.length === 1 
                  ? "Este sacado está causando o alerta no cedente. Regularize as pendências para melhorar o health." 
                  : `Estes ${sacadosCriticos.length} sacados estão impactando o health do cedente. A regularização das pendências melhorará a situação geral.`
                }
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}