import React, { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { Progress } from "@/components/ui/progress";

/**
 * Indicador de completude de dados para cedentes e sacados
 * Mostra % de campos preenchidos e destaca campos importantes faltantes
 */
export default function IndicadorCompletude({ entidade, tipo = "Cedente" }) {
  const camposCedente = [
    { nome: "razao_social", label: "Razão Social", peso: 10 },
    { nome: "email_contato", label: "E-mail de Contato", peso: 15 },
    { nome: "telefone_contato", label: "Telefone de Contato", peso: 15 },
    { nome: "cnae_principal", label: "CNAE Principal", peso: 10 },
    { nome: "segmento_cedente", label: "Segmento", peso: 15 },
    { nome: "faturamento_mensal", label: "Faturamento Mensal", peso: 10 },
    { nome: "gestor_responsavel", label: "Gestor Responsável", peso: 5 },
    { nome: "endereco_cidade", label: "Endereço Completo", peso: 10 },
    { nome: "limite_credito", label: "Limite de Crédito", peso: 10 },
  ];

  const camposSacado = [
    { nome: "razao_social", label: "Razão Social", peso: 10 },
    { nome: "email_contato", label: "E-mail de Contato", peso: 20 },
    { nome: "telefone_contato", label: "Telefone de Contato", peso: 20 },
    { nome: "cnae_principal", label: "CNAE Principal", peso: 10 },
    { nome: "atividade_principal", label: "Atividade Principal", peso: 10 },
    { nome: "endereco_cidade", label: "Endereço Completo", peso: 15 },
    { nome: "telefone_contato_2", label: "Telefone Alternativo", peso: 5 },
  ];

  const campos = tipo === "Cedente" ? camposCedente : camposSacado;

  const analise = useMemo(() => {
    let pesoTotal = 0;
    let pesoPreenchido = 0;
    const faltantes = [];

    campos.forEach(campo => {
      pesoTotal += campo.peso;
      if (entidade[campo.nome]) {
        pesoPreenchido += campo.peso;
      } else {
        faltantes.push(campo);
      }
    });

    const percentual = Math.round((pesoPreenchido / pesoTotal) * 100);

    return {
      percentual,
      faltantes: faltantes.sort((a, b) => b.peso - a.peso).slice(0, 3), // Top 3 mais importantes
      status: percentual >= 80 ? "completo" : percentual >= 50 ? "parcial" : "incompleto"
    };
  }, [entidade, campos]);

  if (analise.percentual === 100) return null; // Não mostrar se estiver 100% completo

  return (
    <Card className={`border-2 ${
      analise.status === "completo" 
        ? "border-green-200 bg-green-50" 
        : analise.status === "parcial" 
        ? "border-amber-200 bg-amber-50" 
        : "border-red-200 bg-red-50"
    }`}>
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 mt-1">
            {analise.status === "completo" ? (
              <CheckCircle2 className="w-6 h-6 text-green-600" />
            ) : analise.status === "parcial" ? (
              <Info className="w-6 h-6 text-amber-600" />
            ) : (
              <AlertCircle className="w-6 h-6 text-red-600" />
            )}
          </div>
          
          <div className="flex-1 space-y-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className={`font-semibold ${
                  analise.status === "completo" 
                    ? "text-green-900" 
                    : analise.status === "parcial" 
                    ? "text-amber-900" 
                    : "text-red-900"
                }`}>
                  Completude do Cadastro: {analise.percentual}%
                </p>
              </div>
              <Progress 
                value={analise.percentual} 
                className={`h-2 ${
                  analise.status === "completo" 
                    ? "bg-green-100" 
                    : analise.status === "parcial" 
                    ? "bg-amber-100" 
                    : "bg-red-100"
                }`}
              />
            </div>

            {analise.faltantes.length > 0 && (
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">
                  Campos importantes faltantes:
                </p>
                <ul className="space-y-1">
                  {analise.faltantes.map((campo, idx) => (
                    <li key={idx} className="text-sm text-slate-600 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                      {campo.label}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-slate-500 mt-3">
                  💡 Preencher estes campos melhora a precisão da análise de Health Score e Arquétipos
                </p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}