import React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatarValor } from "@/components/utils/formatters";

/**
 * Componente que exibe valores abreviados (K, M) com tooltip mostrando valor completo
 * @param {number} valor - Valor numérico
 * @param {string} tipo - Tipo de formatação: 'moeda' | 'numero' | 'percentual'
 * @param {boolean} abreviar - Se deve abreviar o valor
 */
export default function ValorComTooltip({ valor, tipo = "moeda", abreviar = true, className = "" }) {
  if (!valor && valor !== 0) return <span className={className}>-</span>;

  const formatarCompleto = () => {
    if (tipo === "moeda") return formatarValor(valor);
    if (tipo === "percentual") return `${valor.toFixed(2)}%`;
    return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  };

  const formatarAbreviado = () => {
    if (!abreviar) return formatarCompleto();

    if (tipo === "moeda") {
      if (valor >= 1000000) {
        return `R$ ${(valor / 1000000).toFixed(1)}M`;
      } else if (valor >= 1000) {
        return `R$ ${(valor / 1000).toFixed(0)}k`;
      }
      return formatarValor(valor);
    }

    if (tipo === "numero") {
      if (valor >= 1000000) {
        return `${(valor / 1000000).toFixed(1)}M`;
      } else if (valor >= 1000) {
        return `${(valor / 1000).toFixed(0)}k`;
      }
      return valor.toLocaleString('pt-BR');
    }

    if (tipo === "percentual") {
      return `${valor.toFixed(0)}%`;
    }

    return formatarCompleto();
  };

  const valorAbreviado = formatarAbreviado();
  const valorCompleto = formatarCompleto();

  if (valorAbreviado === valorCompleto || !abreviar) {
    return <span className={className}>{valorCompleto}</span>;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={`${className} cursor-help underline decoration-dotted`}>
            {valorAbreviado}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p className="font-semibold">{valorCompleto}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}