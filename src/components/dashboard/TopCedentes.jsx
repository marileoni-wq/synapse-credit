
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, TrendingUp, AlertCircle, Zap } from 'lucide-react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Skeleton } from "@/components/ui/skeleton";

const healthColors = {
  'Saudável': 'bg-green-100 text-green-800 border-green-200',
  'Atenção': 'bg-amber-100 text-amber-800 border-amber-200',
  'Crítico': 'bg-red-100 text-red-800 border-red-200',
};

const tipoConfig = {
  'risco': { icon: AlertCircle, color: 'red' },
  'expansao': { icon: TrendingUp, color: 'green' },
  'puxar': { icon: Zap, color: 'blue' },
};

export default function TopCedentes({ title, subtitle, cedentes, tipo, loading }) {
  const config = tipoConfig[tipo] || tipoConfig.risco;
  const Icon = config.icon;

  if (loading) {
    return (
      <Card className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
        <CardHeader className="border-b border-slate-800">
          <Skeleton className="h-6 w-48 bg-slate-800" />
          <Skeleton className="h-4 w-64 mt-2 bg-slate-800" />
        </CardHeader>
        <CardContent className="pt-4">
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-20 w-full bg-slate-800" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
      <CardHeader className="border-b border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <Icon className={`w-5 h-5 text-${config.color}-400 mt-0.5`} />
          <div>
            <CardTitle className="text-lg font-bold text-slate-50">{title}</CardTitle>
            <p className="text-sm text-slate-400 mt-1">{subtitle}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {cedentes.length > 0 ? (
          <div className="space-y-3">
            {cedentes.map((cedente) => (
              <Link
                key={cedente.id}
                to={`${createPageUrl('DetalhesCedente')}?id=${cedente.id}`}
                className="block p-4 border border-slate-800 rounded-lg hover:bg-slate-800/50 hover:border-slate-700 transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <Building2 className="w-5 h-5 text-slate-500 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-100 truncate">{cedente.nome}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge className={`${healthColors[cedente.health_cedente]} border text-xs`}>
                          {cedente.health_cedente}
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {cedente.arquetipo_sugerido}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-slate-500">Valor em aberto:</span>
                          <span className="ml-1 font-medium text-slate-300">
                            R$ {((cedente.valor_em_aberto || 0) / 1000).toFixed(0)}k
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500">Atrito:</span>
                          <span className="ml-1 font-medium text-slate-300">
                            {(cedente.media_indice_atrito || 0).toFixed(0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-slate-500">
            Nenhum cedente nesta categoria
          </div>
        )}
      </CardContent>
    </Card>
  );
}
