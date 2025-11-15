import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function CamposVisitaAgendada({ dadosVisita, setDadosVisita }) {
  const [novoResponsavel, setNovoResponsavel] = useState('');

  const adicionarResponsavel = () => {
    if (novoResponsavel.trim()) {
      setDadosVisita({
        ...dadosVisita,
        responsaveis: [...(dadosVisita.responsaveis || []), novoResponsavel.trim()]
      });
      setNovoResponsavel('');
    }
  };

  const removerResponsavel = (index) => {
    const novosResponsaveis = [...(dadosVisita.responsaveis || [])];
    novosResponsaveis.splice(index, 1);
    setDadosVisita({ ...dadosVisita, responsaveis: novosResponsaveis });
  };

  return (
    <div className="mt-6 p-5 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-200 space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Calendar className="w-5 h-5 text-blue-600" />
        <h3 className="font-bold text-blue-900 text-lg">Detalhes da Visita Agendada</h3>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Data da Visita
            <Badge variant="outline" className="text-red-600 border-red-300 ml-1">Obrigatório</Badge>
          </Label>
          <Input
            type="date"
            value={dadosVisita.data || ''}
            onChange={(e) => setDadosVisita({ ...dadosVisita, data: e.target.value })}
            className="border-blue-300 focus:border-blue-500 focus:ring-blue-500"
            required
          />
        </div>

        <div>
          <Label className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Horário
            <Badge variant="outline" className="text-red-600 border-red-300 ml-1">Obrigatório</Badge>
          </Label>
          <Input
            type="time"
            value={dadosVisita.hora || ''}
            onChange={(e) => setDadosVisita({ ...dadosVisita, hora: e.target.value })}
            className="border-blue-300 focus:border-blue-500 focus:ring-blue-500"
            required
          />
        </div>
      </div>

      <div>
        <Label className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-2">
          <MapPin className="w-4 h-4" />
          Local da Visita
          <Badge variant="outline" className="text-red-600 border-red-300 ml-1">Obrigatório</Badge>
        </Label>
        <Textarea
          placeholder="Endereço completo ou local específico da visita..."
          value={dadosVisita.local || ''}
          onChange={(e) => setDadosVisita({ ...dadosVisita, local: e.target.value })}
          className="border-blue-300 focus:border-blue-500 focus:ring-blue-500 min-h-20"
          required
        />
      </div>

      <div>
        <Label className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-2">
          <Users className="w-4 h-4" />
          Responsáveis pela Visita
        </Label>
        <div className="flex gap-2 mb-3">
          <Input
            placeholder="Nome do responsável..."
            value={novoResponsavel}
            onChange={(e) => setNovoResponsavel(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                adicionarResponsavel();
              }
            }}
            className="border-blue-300 focus:border-blue-500 focus:ring-blue-500"
          />
          <Button
            type="button"
            onClick={adicionarResponsavel}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Adicionar
          </Button>
        </div>
        {dadosVisita.responsaveis && dadosVisita.responsaveis.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {dadosVisita.responsaveis.map((resp, idx) => (
              <Badge key={idx} className="bg-blue-100 text-blue-800 px-3 py-1.5 flex items-center gap-2">
                {resp}
                <button
                  type="button"
                  onClick={() => removerResponsavel(idx)}
                  className="hover:text-blue-950"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}