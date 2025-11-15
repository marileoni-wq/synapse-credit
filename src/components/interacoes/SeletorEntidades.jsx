import React from 'react';
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function SeletorEntidades({
  tipoEntidade = 'cedente',
  cedenteId,
  setCedenteId,
  sacadoId,
  setSacadoId,
  tituloId,
  setTituloId,
  cedentes,
  sacados = [],
  titulos = [],
}) {
  const sacadosFiltrados = tipoEntidade === 'sacado' 
    ? sacados 
    : cedenteId 
      ? sacados.filter(s => s.cedente_id === cedenteId)
      : [];

  const titulosFiltrados = sacadoId
    ? titulos.filter(t => t.sacado_id === sacadoId)
    : cedenteId
      ? titulos.filter(t => t.cedente_id === cedenteId)
      : [];

  return (
    <div className="space-y-4">
      {tipoEntidade === 'cedente' ? (
        <div>
          <Label className="text-sm font-semibold text-slate-700 mb-2 block">
            Cedente
          </Label>
          <Select value={cedenteId} onValueChange={(value) => {
            setCedenteId(value);
            setSacadoId('');
            setTituloId('');
          }}>
            <SelectTrigger className="h-11 border-slate-200">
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
      ) : (
        <div>
          <Label className="text-sm font-semibold text-slate-700 mb-2 block">
            Sacado
          </Label>
          <Select value={sacadoId} onValueChange={(value) => {
            setSacadoId(value);
            setTituloId('');
          }}>
            <SelectTrigger className="h-11 border-slate-200">
              <SelectValue placeholder="Selecione o sacado" />
            </SelectTrigger>
            <SelectContent>
              {sacados.map((sacado) => (
                <SelectItem key={sacado.id} value={sacado.id}>
                  {sacado.nome} ({sacado.cedente_nome})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {tipoEntidade === 'cedente' && cedenteId && sacadosFiltrados.length > 0 && (
        <div>
          <Label className="text-sm font-semibold text-slate-700 mb-2 block">
            Sacado (opcional)
          </Label>
          <Select value={sacadoId} onValueChange={(value) => {
            setSacadoId(value);
            setTituloId('');
          }}>
            <SelectTrigger className="h-11 border-slate-200">
              <SelectValue placeholder="Selecione o sacado (se aplicável)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Nenhum</SelectItem>
              {sacadosFiltrados.map((sacado) => (
                <SelectItem key={sacado.id} value={sacado.id}>
                  {sacado.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {titulosFiltrados.length > 0 && (
        <div>
          <Label className="text-sm font-semibold text-slate-700 mb-2 block">
            Título (opcional)
          </Label>
          <Select value={tituloId} onValueChange={setTituloId}>
            <SelectTrigger className="h-11 border-slate-200">
              <SelectValue placeholder="Selecione o título (se aplicável)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Nenhum</SelectItem>
              {titulosFiltrados.map((titulo) => (
                <SelectItem key={titulo.id} value={titulo.id}>
                  {titulo.numero_titulo} - R$ {(titulo.valor_nominal || 0).toLocaleString('pt-BR')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}