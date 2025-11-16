import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, AlertTriangle, FileText } from "lucide-react";
import { formatarValor, formatarDataBR } from "@/components/utils/formatters";
import { differenceInDays } from "date-fns";

export default function TitulosAVencer({ onTituloClick, onParcelaAlerta }) {
  const { data: titulos = [] } = useQuery({
    queryKey: ["titulos"],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const { data: parcelas = [] } = useQuery({
    queryKey: ["parcelas"],
    queryFn: () => base44.entities.Parcela.list(),
  });

  const { data: cedentes = [] } = useQuery({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ["sacados"],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const titulosComProximasParcelasOuVencimento = React.useMemo(() => {
    const hoje = new Date();
    const resultado = [];

    titulos.forEach((titulo) => {
      const parcelasTitulo = parcelas.filter((p) => p.titulo_id === titulo.id);
      const cedente = cedentes.find((c) => c.id === titulo.cedente_id);
      const sacado = sacados.find((s) => s.id === titulo.sacado_id);

      if (parcelasTitulo.length > 0) {
        // Tem parcelas - pegar a mais recente aberta
        const abertas = parcelasTitulo.filter(
          (p) => p.status === "Aberta" || p.status === "Em Atraso"
        );
        if (abertas.length > 0) {
          const proxima = abertas.sort(
            (a, b) => new Date(a.data_vencimento) - new Date(b.data_vencimento)
          )[0];
          const diasAteVencer = differenceInDays(new Date(proxima.data_vencimento), hoje);

          if (diasAteVencer <= 7 && diasAteVencer >= -3) {
            resultado.push({
              titulo,
              parcela: proxima,
              cedente_nome: cedente?.nome || "N/A",
              sacado_nome: sacado?.nome || "N/A",
              diasAteVencer,
              valor: proxima.valor,
              data_vencimento: proxima.data_vencimento,
            });
          }
        }
      } else {
        // Sem parcelas - usar data de vencimento do título
        if (["Aberto", "Em Atraso"].includes(titulo.status)) {
          const diasAteVencer = differenceInDays(new Date(titulo.data_vencimento), hoje);

          if (diasAteVencer <= 7 && diasAteVencer >= -3) {
            resultado.push({
              titulo,
              parcela: null,
              cedente_nome: cedente?.nome || "N/A",
              sacado_nome: sacado?.nome || "N/A",
              diasAteVencer,
              valor: titulo.valor_nominal,
              data_vencimento: titulo.data_vencimento,
            });
          }
        }
      }
    });

    return resultado.sort((a, b) => a.diasAteVencer - b.diasAteVencer);
  }, [titulos, parcelas, cedentes, sacados]);

  React.useEffect(() => {
    // Verificar alertas de 3 dias
    const alertas3Dias = titulosComProximasParcelasOuVencimento.filter(
      (item) => item.diasAteVencer === 3 && item.parcela
    );

    if (alertas3Dias.length > 0 && onParcelaAlerta) {
      onParcelaAlerta(alertas3Dias);
    }
  }, [titulosComProximasParcelasOuVencimento, onParcelaAlerta]);

  if (titulosComProximasParcelasOuVencimento.length === 0) {
    return null;
  }

  return (
    <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
      <CardHeader className="border-b border-slate-100 pb-4">
        <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-amber-600" />
          Acompanhamento - Próximos Vencimentos
          <Badge className="bg-amber-100 text-amber-800 ml-2">
            {titulosComProximasParcelasOuVencimento.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-5">
        <div className="space-y-3">
          {titulosComProximasParcelasOuVencimento.map((item, idx) => {
            const urgencia =
              item.diasAteVencer < 0
                ? "atrasado"
                : item.diasAteVencer <= 3
                ? "urgente"
                : "proximo";

            const bgColor =
              urgencia === "atrasado"
                ? "bg-red-50 border-red-200"
                : urgencia === "urgente"
                ? "bg-amber-50 border-amber-200"
                : "bg-blue-50 border-blue-200";

            return (
              <Card
                key={idx}
                className={`${bgColor} cursor-pointer hover:shadow-md transition-all`}
                onClick={() => onTituloClick && onTituloClick(item.titulo.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 flex-1">
                      <FileText className="w-5 h-5 text-slate-600" />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {item.titulo.numero_titulo}
                        </p>
                        <div className="flex items-center gap-2 text-sm text-slate-600 mt-1">
                          <span className="truncate">{item.cedente_nome}</span>
                          <span>→</span>
                          <span className="truncate">{item.sacado_nome}</span>
                        </div>
                        {item.parcela && (
                          <p className="text-xs text-slate-500 mt-1">
                            Parcela {item.parcela.numero_parcela}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900 text-lg">
                        {formatarValor(item.valor)}
                      </p>
                      <p className="text-sm text-slate-600">{formatarDataBR(item.data_vencimento)}</p>
                      {urgencia === "atrasado" && (
                        <Badge className="bg-red-500 text-white mt-2 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          {Math.abs(item.diasAteVencer)} dias atrasado
                        </Badge>
                      )}
                      {urgencia === "urgente" && (
                        <Badge className="bg-amber-500 text-white mt-2">
                          {item.diasAteVencer === 0
                            ? "Vence hoje"
                            : `${item.diasAteVencer} dias`}
                        </Badge>
                      )}
                      {urgencia === "proximo" && (
                        <Badge className="bg-blue-500 text-white mt-2">
                          {item.diasAteVencer} dias
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}