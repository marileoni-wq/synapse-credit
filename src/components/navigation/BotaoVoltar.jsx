import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function BotaoVoltar({ para, label }) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (para) {
      navigate(para);
    } else {
      navigate(-1);
    }
  };

  return (
    <Button 
      variant="outline" 
      size="sm"
      onClick={handleClick}
      className="hover:bg-slate-100 border-slate-300"
    >
      <ArrowLeft className="w-4 h-4 mr-2" />
      {label || "Voltar"}
    </Button>
  );
}