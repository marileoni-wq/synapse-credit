import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export default function SeletorEntidades({
  cedenteId,
  setCedenteId,
  sacadoId,
  setSacadoId,
  tituloId,
  setTituloId,
  cedentes,
}) {
  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados', cedenteId],
    queryFn: () => base44.entities.Sacado.filter({ cedente_id: cedenteId }),
    enabled: !!cedenteId,
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos', sacadoId, cedenteId],
    queryFn: async () => {
      if (sacadoId) {
        return base44.entities.Titulo.filter({ sacado_id: sacadoId });
      } else if (cedenteId) {
        return base44.entities.Titulo.filter({ cedente_id: cedenteId });
      }
      return [];
    },
    enabled: !!cedenteId,
  });

  const handleCedenteChange = (value) => {
    setCedenteId(value);
    setSacadoId('');
    setTituloId('');
  };

  const handleSacadoChange = (value) => {
    setSacadoId(value);
    setTituloId('');
  };

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
          Cedente
          <span className="text-red-600">*</span>
        </Label>
        <Select value={cedenteId} onValueChange={handleCedenteChange}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione o cedente" />
          </SelectTrigger>
          <SelectContent>
            {cedentes.map((cedente) => (
              <SelectItem key={cedente.id} value={cedente.id}>
                {cedente.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {cedenteId && sacados.length > 0 && (
        <div>
          <Label className="text-sm font-semibold text-slate-700 mb-2">
            Sacado (opcional)
          </Label>
          <Select value={sacadoId} onValueChange={handleSacadoChange}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o sacado (se houver)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Nenhum sacado específico</SelectItem>
              {sacados.map((sacado) => (
                <SelectItem key={sacado.id} value={sacado.id}>
                  {sacado.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {cedenteId && titulos.length > 0 && (
        <div>
          <Label className="text-sm font-semibold text-slate-700 mb-2">
            Título (opcional)
          </Label>
          <Select value={tituloId} onValueChange={setTituloId}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o título (se houver)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Nenhum título específico</SelectItem>
              {titulos.slice(0, 50).map((titulo) => (
                <SelectItem key={titulo.id} value={titulo.id}>
                  {titulo.numero_titulo} - R$ {(titulo.valor_nominal || 0).toFixed(2)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}