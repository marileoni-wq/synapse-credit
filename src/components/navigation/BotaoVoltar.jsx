import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigationContext } from "./useNavigationContext";

export default function BotaoVoltar({ para, label, className = "" }) {
  const { goBack, from } = useNavigationContext();

  const handleClick = () => {
    goBack();
  };

  // Se temos contexto de origem, mostrar label específico
  const displayLabel = label || (from ? "Voltar" : "Voltar");

  return (
    <Button 
      variant="outline" 
      size="sm"
      onClick={handleClick}
      className={`hover:bg-slate-100 border-slate-300 ${className}`}
    >
      <ArrowLeft className="w-4 h-4 mr-2" />
      {displayLabel}
    </Button>
  );
}