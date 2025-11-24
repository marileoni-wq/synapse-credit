import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Clock, Building2, Users, FileText, DollarSign, MessageCircle, FileCheck } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatarValor } from '@/components/utils/formatters';

export default function TrialExpired() {
  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: empresa } = useQuery({
    queryKey: ['userEmpresa', user?.empresa_id],
    queryFn: () => user?.empresa_id ? base44.entities.Empresa.filter({ id: user.empresa_id }).then(r => r[0]) : null,
    enabled: !!user?.empresa_id,
  });

  if (!empresa) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-6">
        <p className="text-white">Carregando informações...</p>
      </div>
    );
  }

  const trialInicio = empresa.trial_start_at ? new Date(empresa.trial_start_at) : null;
  const trialFim = empresa.trial_end_at ? new Date(empresa.trial_end_at) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-6">
      <div className="max-w-4xl w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-xl mx-auto mb-6">
            <Clock className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-4">
            Seu período de teste do Synapse terminou
          </h1>
          <p className="text-slate-300 text-lg">
            {trialInicio && trialFim && (
              <>
                Teste iniciado em {format(trialInicio, "dd/MM/yyyy", { locale: ptBR })} e 
                encerrado em {format(trialFim, "dd/MM/yyyy", { locale: ptBR })}
              </>
            )}
          </p>
        </div>

        {/* Stats Card */}
        <Card className="bg-white/10 backdrop-blur-lg border-white/20">
          <CardContent className="p-8">
            <h2 className="text-xl font-semibold text-white mb-6">
              Seus dados estão preservados e seguros
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-cyan-500/20 rounded-xl flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-cyan-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{empresa.total_cedentes || 0}</p>
                  <p className="text-slate-300 text-sm">Cedentes cadastrados</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{empresa.total_sacados || 0}</p>
                  <p className="text-slate-300 text-sm">Sacados cadastrados</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                  <FileText className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{empresa.total_titulos || 0}</p>
                  <p className="text-slate-300 text-sm">Títulos analisados</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">
                    {formatarValor(empresa.volume_total_analisado || 0)}
                  </p>
                  <p className="text-slate-300 text-sm">Volume analisado</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Message */}
        <Card className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 backdrop-blur-lg border-cyan-500/30">
          <CardContent className="p-8 text-center">
            <h3 className="text-2xl font-semibold text-white mb-4">
              Continue usando o Synapse Credit
            </h3>
            <p className="text-slate-300 mb-8 text-lg">
              Para voltar a acessar sua carteira e continuar gerenciando seus cedentes, 
              sacados e oportunidades, entre em contato com nosso time.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white"
                onClick={() => window.open('https://wa.me/5511999999999?text=Olá! Gostaria de contratar o Synapse Credit', '_blank')}
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                Falar com o time Synapse
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="border-white/30 text-white hover:bg-white/10"
                onClick={() => window.open('mailto:contato@synapsecredit.com.br?subject=Interesse em contratar o Synapse', '_blank')}
              >
                <FileCheck className="w-5 h-5 mr-2" />
                Solicitar proposta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-slate-400 text-sm">
          Todos os seus dados permanecerão seguros e disponíveis assim que você contratar um plano.
        </p>
      </div>
    </div>
  );
}