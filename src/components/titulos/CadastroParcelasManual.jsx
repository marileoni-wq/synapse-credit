import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, AlertCircle, CheckCircle2 } from "lucide-react";
import InputValor from "@/components/ui/InputValor";
import { formatarValor } from "@/components/utils/formatters";

export default function CadastroParcelasManual({ valorTotal, onParcelasChange }) {
  const [tipoPagamento, setTipoPagamento] = useState("vista");
  const [parcelas, setParcelas] = useState([]);

  const adicionarParcela = () => {
    const novaParcela = {
      id: Date.now(),
      numero_parcela: parcelas.length + 1,
      data_vencimento: "",
      valor: 0
    };
    const novasParcelas = [...parcelas, novaParcela];
    setParcelas(novasParcelas);
    onParcelasChange(novasParcelas);
  };

  const removerParcela = (id) => {
    const novasParcelas = parcelas.filter(p => p.id !== id)
      .map((p, idx) => ({ ...p, numero_parcela: idx + 1 }));
    setParcelas(novasParcelas);
    onParcelasChange(novasParcelas);
  };

  const atualizarParcela = (id, campo, valor) => {
    const novasParcelas = parcelas.map(p =>
      p.id === id ? { ...p, [campo]: valor } : p
    );
    setParcelas(novasParcelas);
    onParcelasChange(novasParcelas);
  };

  const totalParcelas = parcelas.reduce((sum, p) => sum + (p.valor || 0), 0);
  const diferencaValor = valorTotal - totalParcelas;
  const valoresConferem = Math.abs(diferencaValor) < 0.01;

  const handleMudarTipo = (tipo) => {
    setTipoPagamento(tipo);
    if (tipo === "vista") {
      setParcelas([]);
      onParcelasChange([]);
    }
  };

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader className="border-b border-slate-100 pb-4">
        <CardTitle className="text-lg font-bold text-slate-900">
          Forma de Pagamento
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-5 space-y-4">
        <div className="flex gap-3">
          <Button
            type="button"
            variant={tipoPagamento === "vista" ? "default" : "outline"}
            onClick={() => handleMudarTipo("vista")}
            className="flex-1"
          >
            À Vista
          </Button>
          <Button
            type="button"
            variant={tipoPagamento === "parcelado" ? "default" : "outline"}
            onClick={() => handleMudarTipo("parcelado")}
            className="flex-1"
          >
            Parcelado
          </Button>
        </div>

        {tipoPagamento === "parcelado" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Parcelas deste Título</h3>
              <Button
                type="button"
                onClick={adicionarParcela}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Parcela
              </Button>
            </div>

            {parcelas.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-lg border-2 border-dashed border-slate-300">
                <p className="text-slate-500">Nenhuma parcela adicionada ainda</p>
                <p className="text-sm text-slate-400 mt-1">Clique em "Adicionar Parcela" para começar</p>
              </div>
            ) : (
              <div className="space-y-3">
                {parcelas.map((parcela) => (
                  <div key={parcela.id} className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="font-bold text-blue-700">{parcela.numero_parcela}</span>
                    </div>
                    <div className="flex-1 grid md:grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs text-slate-600 mb-1">Data de Vencimento</Label>
                        <Input
                          type="date"
                          value={parcela.data_vencimento}
                          onChange={(e) => atualizarParcela(parcela.id, "data_vencimento", e.target.value)}
                          className="h-10"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-slate-600 mb-1">Valor da Parcela</Label>
                        <InputValor
                          value={parcela.valor}
                          onChange={(valor) => atualizarParcela(parcela.id, "valor", valor)}
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removerParcela(parcela.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {parcelas.length > 0 && (
              <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-slate-900">Valor Total do Título:</span>
                  <span className="text-lg font-bold text-slate-900">{formatarValor(valorTotal)}</span>
                </div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-slate-900">Total das Parcelas:</span>
                  <span className="text-lg font-bold text-slate-900">{formatarValor(totalParcelas)}</span>
                </div>
                <div className="h-px bg-slate-300 my-3"></div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">Diferença:</span>
                  <div className="flex items-center gap-2">
                    <span className={`text-lg font-bold ${valoresConferem ? 'text-green-600' : 'text-red-600'}`}>
                      {formatarValor(Math.abs(diferencaValor))}
                    </span>
                    {valoresConferem ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-600" />
                    )}
                  </div>
                </div>
                {!valoresConferem && (
                  <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-800">
                      <strong>Atenção:</strong> O total das parcelas não confere com o valor total do título. 
                      Ajuste os valores antes de salvar.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}