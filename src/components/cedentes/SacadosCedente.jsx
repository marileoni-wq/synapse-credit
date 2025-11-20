import React from 'react';
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, AlertCircle } from 'lucide-react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const healthColors = {
  'Saudável': 'bg-green-100 text-green-800 border-green-200',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-red-100 text-red-800 border-red-200',
};

export default function SacadosCedente({ cedente, cedenteId }) {
  // Buscar sacados em tempo real filtrando pelo cedente_id
  const { data: sacadosAtivos = [] } = useQuery({
    queryKey: ['sacados-cedente', cedente.id],
    queryFn: async () => {
      const allSacados = await base44.entities.Sacado.filter({ cedente_id: cedente.id });
      
      // Buscar títulos ativos para cada sacado
      const allTitulos = await base44.entities.Titulo.list();
      
      // Filtrar apenas sacados que têm títulos ativos (não excluídos)
      return allSacados.filter(sacado => {
        const titulosSacado = allTitulos.filter(t => t.sacado_id === sacado.id);
        return titulosSacado.length > 0;
      });
    },
    enabled: !!cedente.id,
  });

  const sacadosCriticos = sacadosAtivos.filter(s => s.flag_critico);
  const sacadosAtencao = sacadosAtivos.filter(s => s.flag_atencao);
  const sacadosSaudaveis = sacadosAtivos.filter(s => s.flag_saudavel);

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-slate-600" />
            <CardTitle className="text-lg font-bold text-slate-900">
              Sacados com Operações Ativas ({sacadosAtivos.length})
            </CardTitle>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-600">Críticos:</span>
            <Badge className="bg-red-100 text-red-800">{sacadosCriticos.length}</Badge>
            <span className="text-slate-600">Atenção:</span>
            <Badge className="bg-amber-100 text-amber-800">{sacadosAtencao.length}</Badge>
            <span className="text-slate-600">Saudáveis:</span>
            <Badge className="bg-green-100 text-green-800">{sacadosSaudaveis.length}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-5">
        {sacadosAtivos.length > 0 ? (
          <div className="space-y-3">
            {[...sacadosCriticos, ...sacadosAtencao, ...sacadosSaudaveis].map((sacado) => {
              const health = sacado.flag_critico ? 'Crítico' : sacado.flag_atencao ? 'Atenção' : 'Saudável';
              return (
                <Link
                  key={sacado.id}
                  to={`${createPageUrl('DetalhesSacado')}?id=${sacado.id}&origem=cedente&cedenteId=${cedenteId || cedente.id}`}
                  className="block p-4 border border-slate-200 rounded-lg hover:shadow-md hover:border-slate-300 transition-all duration-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="font-semibold text-slate-900 truncate">{sacado.nome}</p>
                        <Badge className={`${healthColors[health]} border text-xs`}>
                          {health}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                        <div>
                          <span className="text-slate-500">Valor em aberto:</span>
                          <p className="font-medium text-slate-900">
                            R$ {((sacado.valor_em_aberto || 0) / 1000).toFixed(0)}k
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500">Índice atrito:</span>
                          <p className="font-medium text-slate-900">
                            {(sacado.indice_atrito || 0).toFixed(0)}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500">% Problemáticos:</span>
                          <p className="font-medium text-slate-900">
                            {(sacado.percentual_problematicos || 0).toFixed(0)}%
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500">Títulos:</span>
                          <p className="font-medium text-slate-900">
                            {sacado.quantidade_titulos_total || 0}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center">
            <AlertCircle className="w-16 h-16 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-400">
              Nenhum sacado com operações ativas neste cedente
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Sacados aparecem aqui apenas quando possuem títulos vinculados
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}