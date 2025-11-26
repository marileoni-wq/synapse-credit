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
 * APENAS mostra sacados com títulos/parcelas REALMENTE em atraso (não pagos)
 */
export default function SacadosCriticosCedente({ sacados, titulos, parcelas = [] }) {
  // Filtrar sacados com títulos/parcelas EM ATRASO (status atual, não histórico)
  const sacadosCriticos = sacados.filter(s => {
    const titulosSacado = titulos.filter(t => t.sacado_id === s.id);
    const tituloIds = titulosSacado.map(t => t.id);
    
    // Verificar parcelas do sacado
    const parcelasSacado = parcelas.filter(p => tituloIds.includes(p.titulo_id));
    const parcelasEmAtraso = parcelasSacado.filter(p => p.status === 'Em Atraso');
    
    // Para cada título "Em Atraso", verificar se TODAS as parcelas estão pagas
    // Se todas as parcelas estão pagas, o título não deve ser considerado em atraso
    const titulosRealmenteEmAtraso = titulosSacado.filter(t => {
      if (t.status !== 'Em Atraso') return false;
      
      // Verificar parcelas deste título específico
      const parcelasTitulo = parcelasSacado.filter(p => p.titulo_id === t.id);
      
      // Se não tem parcelas cadastradas, usar status do título
      if (parcelasTitulo.length === 0) return true;
      
      // Se tem parcelas, verificar se alguma está em atraso ou aberta
      const parcelasNaoPagas = parcelasTitulo.filter(p => p.status !== 'Paga');
      return parcelasNaoPagas.length > 0;
    });
    
    // SÓ é crítico se tiver parcelas EM ATRASO ou títulos REALMENTE em atraso
    const temAtrasoReal = parcelasEmAtraso.length > 0 || titulosRealmenteEmAtraso.length > 0;
    
    // Ou se estiver bloqueado COM atraso real
    const bloqueadoComAtraso = s.bloqueado === true && temAtrasoReal;
    
    return temAtrasoReal || bloqueadoComAtraso;
  });

  if (sacadosCriticos.length === 0) {
    return null; // Não exibir se não houver sacados críticos
  }

  // Calcular informações de cada sacado crítico (APENAS valores reais em atraso)
  const sacadosComInfo = sacadosCriticos.map(sacado => {
    const titulosSacado = titulos.filter(t => t.sacado_id === sacado.id);
    const tituloIds = titulosSacado.map(t => t.id);
    const parcelasSacado = parcelas.filter(p => tituloIds.includes(p.titulo_id));
    const parcelasEmAtraso = parcelasSacado.filter(p => p.status === 'Em Atraso');
    
    // Filtrar títulos REALMENTE em atraso (considerando parcelas pagas)
    const titulosRealmenteEmAtraso = titulosSacado.filter(t => {
      if (t.status !== 'Em Atraso') return false;
      const parcelasTitulo = parcelasSacado.filter(p => p.titulo_id === t.id);
      if (parcelasTitulo.length === 0) return true;
      const parcelasNaoPagas = parcelasTitulo.filter(p => p.status !== 'Paga');
      return parcelasNaoPagas.length > 0;
    });
    
    // Evitar duplicação: usar APENAS parcelas se existirem, senão títulos
    let valorAtraso = 0;
    if (parcelasEmAtraso.length > 0) {
      valorAtraso = parcelasEmAtraso.reduce((sum, p) => sum + (p.valor || 0), 0);
    } else {
      valorAtraso = titulosRealmenteEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    }
    
    // Encontrar data mais antiga (título ou parcela)
    const datasAtraso = [
      ...titulosRealmenteEmAtraso.map(t => new Date(t.data_vencimento)),
      ...parcelasEmAtraso.map(p => new Date(p.data_vencimento))
    ].filter(d => !isNaN(d));
    
    const dataMaisAntiga = datasAtraso.length > 0 
      ? datasAtraso.sort((a, b) => a - b)[0]
      : null;
    
    const diasAtraso = dataMaisAntiga 
      ? differenceInDays(new Date(), dataMaisAntiga)
      : 0;

    return {
      ...sacado,
      valorAtraso,
      diasAtraso,
      qtdTitulosAtraso: titulosRealmenteEmAtraso.length,
      qtdParcelasAtraso: parcelasEmAtraso.length,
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

                  {!sacado.bloqueado && sacado.qtdParcelasAtraso > 0 && (
                    <div className="mt-3 p-3 bg-amber-100 rounded-lg border border-amber-200">
                      <p className="text-sm text-amber-800">
                        <strong>⚠️ Parcelas em atraso:</strong> {sacado.qtdParcelasAtraso} parcela(s) vencida(s)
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