import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { 
  AlertTriangle, 
  TrendingUp, 
  Calendar, 
  Phone, 
  MessageSquare, 
  Target,
  FileText,
  Shield
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import ModalDesbloquearLimite from "./ModalDesbloquearLimite";

/**
 * Botões de ação contextuais baseados em health, arquétipo e alertas
 * Sugere proativamente o próximo passo mais lógico
 */
export default function BotoesAcaoContextuais({ entidade, tipo = "Cedente", alertas = [] }) {
  const [modalDesbloqueioAberto, setModalDesbloqueioAberto] = useState(false);
  const acoesSugeridas = useMemo(() => {
    const acoes = [];

    if (tipo === "Cedente") {
      // CRÍTICO EM AJUSTE
      if (entidade.health_cedente === "Crítico" || entidade.arquetipo_sugerido === "Crítico em Ajuste") {
        acoes.push({
          label: "Agendar Visita Urgente",
          icon: Calendar,
          url: createPageUrl("VisitasEmLoco"),
          variant: "destructive",
          prioridade: 1
        });
        acoes.push({
          label: "Registrar Intervenção",
          icon: AlertTriangle,
          url: `${createPageUrl("NovaInteracao")}?cedenteId=${entidade.id}`,
          variant: "outline",
          prioridade: 2
        });
      }
      
      // EXPANSÃO ESTRUTURADA
      else if (entidade.arquetipo_sugerido === "Expansão Estruturada") {
        acoes.push({
          label: "Gerar Oportunidade Comercial",
          icon: Target,
          url: createPageUrl("OportunidadesOP"),
          variant: "default",
          prioridade: 1,
          className: "bg-green-600 hover:bg-green-700"
        });
        acoes.push({
          label: "Agendar Reunião Expansão",
          icon: TrendingUp,
          url: createPageUrl("VisitasEmLoco"),
          variant: "outline",
          prioridade: 2
        });
      }
      
      // SENSÍVEL A CONDIÇÕES
      else if (entidade.arquetipo_sugerido === "Sensível a Condições") {
        acoes.push({
          label: "Contato Preventivo",
          icon: Phone,
          url: `${createPageUrl("NovaInteracao")}?cedenteId=${entidade.id}`,
          variant: "default",
          prioridade: 1
        });
        acoes.push({
          label: "Revisar Condições",
          icon: FileText,
          url: `${createPageUrl("DetalhesCedente")}?id=${entidade.id}`,
          variant: "outline",
          prioridade: 2
        });
      }
      
      // ATENÇÃO
      else if (entidade.health_cedente === "Atenção") {
        acoes.push({
          label: "Follow-up Preventivo",
          icon: MessageSquare,
          url: `${createPageUrl("NovaInteracao")}?cedenteId=${entidade.id}`,
          variant: "default",
          prioridade: 1,
          className: "bg-amber-600 hover:bg-amber-700"
        });
      }
      
      // SAUDÁVEL - Ações de manutenção
      else {
        acoes.push({
          label: "Interação de Manutenção",
          icon: MessageSquare,
          url: `${createPageUrl("NovaInteracao")}?cedenteId=${entidade.id}`,
          variant: "outline",
          prioridade: 3
        });
      }

      // LIMITE BLOQUEADO
      if (entidade.limite_bloqueado) {
        acoes.unshift({
          label: "Análise de Desbloqueio",
          icon: Shield,
          action: () => setModalDesbloqueioAberto(true),
          variant: "destructive",
          prioridade: 0
        });
      }
    }

    if (tipo === "Sacado") {
      // SACADO CRÍTICO
      if (entidade.health_sacado === "Crítico" || entidade.flag_sacado_critico) {
        acoes.push({
          label: "Ação Imediata Cobrança",
          icon: AlertTriangle,
          url: `${createPageUrl("NovaInteracao")}?sacadoId=${entidade.id}`,
          variant: "destructive",
          prioridade: 1
        });
      }
      
      // SACADO ATENÇÃO
      else if (entidade.health_sacado === "Atenção") {
        acoes.push({
          label: "Contato Preventivo",
          icon: Phone,
          url: `${createPageUrl("NovaInteracao")}?sacadoId=${entidade.id}`,
          variant: "default",
          prioridade: 2,
          className: "bg-amber-600 hover:bg-amber-700"
        });
      }
      
      // SACADO SAUDÁVEL
      else {
        acoes.push({
          label: "Registrar Interação",
          icon: MessageSquare,
          url: `${createPageUrl("NovaInteracao")}?sacadoId=${entidade.id}`,
          variant: "outline",
          prioridade: 3
        });
      }
    }

    // Ordenar por prioridade e retornar top 2
    return acoes.sort((a, b) => a.prioridade - b.prioridade).slice(0, 2);
  }, [entidade, tipo]);

  if (acoesSugeridas.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {acoesSugeridas.map((acao, idx) => {
          const Icon = acao.icon;
          
          if (acao.action) {
            // Ação local (modal, etc)
            return (
              <Button 
                key={idx}
                variant={acao.variant} 
                className={`flex items-center gap-2 ${acao.className || ''}`}
                onClick={acao.action}
              >
                <Icon className="w-4 h-4" />
                {acao.label}
              </Button>
            );
          }
          
          // Link para outra página
          return (
            <Link key={idx} to={acao.url}>
              <Button 
                variant={acao.variant} 
                className={`flex items-center gap-2 ${acao.className || ''}`}
              >
                <Icon className="w-4 h-4" />
                {acao.label}
              </Button>
            </Link>
          );
        })}
      </div>

      {/* Modal de Desbloqueio de Limite */}
      {tipo === "Cedente" && modalDesbloqueioAberto && (
        <ModalDesbloquearLimite
          cedente={entidade}
          open={modalDesbloqueioAberto}
          onClose={() => setModalDesbloqueioAberto(false)}
          onSuccess={() => window.location.reload()}
        />
      )}
    </>
  );
}