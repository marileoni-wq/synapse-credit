import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, AlertCircle, Calendar } from 'lucide-react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function TitulosVencer({ titulos, cedentes, sacados }) {
  const hoje = React.useMemo(() => new Date(), []);
  
  const titulosVencendo = React.useMemo(() => titulos
    .filter(t => {
      const vencimento = new Date(t.data_vencimento);
      const diasParaVencer = differenceInDays(vencimento, hoje);
      return t.status === 'Aberto' && diasParaVencer >= 0 && diasParaVencer <= 5;
    })
    .map(t => {
      const cedente = cedentes.find(c => c.id === t.cedente_id);
      const sacado = sacados.find(s => s.id === t.sacado_id);
      const vencimento = new Date(t.data_vencimento);
      const diasParaVencer = differenceInDays(vencimento, hoje);
      
      return {
        ...t,
        cedente_nome: cedente?.nome || 'N/A',
        sacado_nome: sacado?.nome || 'N/A',
        diasParaVencer,
      };
    })
    .sort((a, b) => a.diasParaVencer - b.diasParaVencer), [titulos, cedentes, sacados, hoje]);

  const valorTotal = React.useMemo(() => titulosVencendo.reduce((sum, t) => sum + (t.valor_nominal || 0), 0), [titulosVencendo]);

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5" />
            <div>
              <CardTitle className="text-lg font-bold text-slate-900">
                Títulos a Vencer (Próximos 5 dias)
              </CardTitle>
              <p className="text-sm text-slate-600 mt-1">
                {titulosVencendo.length} títulos totalizando R$ {(valorTotal / 1000).toFixed(0)}k
              </p>
            </div>
          </div>
          <Link to={createPageUrl('Titulos')}>
            <Badge variant="outline" className="cursor-pointer hover:bg-slate-100">
              Ver todos
            </Badge>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {titulosVencendo.length > 0 ? (
          <div className="space-y-3">
            {titulosVencendo.slice(0, 5).map((titulo) => (
              <div
                key={titulo.id}
                className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <FileText className="w-5 h-5 text-slate-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900">{titulo.numero_titulo}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap text-xs">
                        <span className="text-slate-600">{titulo.cedente_nome}</span>
                        <span className="text-slate-400">→</span>
                        <span className="text-slate-600">{titulo.sacado_nome}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-slate-900">
                      R$ {(titulo.valor_nominal / 1000).toFixed(1)}k
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Calendar className="w-3.5 h-3.5" />
                    {format(new Date(titulo.data_vencimento), 'dd/MM/yyyy', { locale: ptBR })}
                  </div>
                  <Badge className={
                    titulo.diasParaVencer === 0 ? 'bg-red-100 text-red-800' :
                    titulo.diasParaVencer <= 2 ? 'bg-amber-100 text-amber-800' :
                    'bg-blue-100 text-blue-800'
                  }>
                    {titulo.diasParaVencer === 0 ? 'Vence hoje' : `${titulo.diasParaVencer}d`}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-slate-400">
            Nenhum título vencendo nos próximos 5 dias
          </div>
        )}
      </CardContent>
    </Card>
  );
}