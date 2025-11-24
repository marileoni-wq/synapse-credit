import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Clock, AlertTriangle } from 'lucide-react';
import { differenceInDays } from 'date-fns';

export default function TrialBanner() {
  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
    retry: false,
    staleTime: 60000,
  });

  const { data: empresa } = useQuery({
    queryKey: ['userEmpresa', user?.empresa_id],
    queryFn: () => user?.empresa_id ? base44.entities.Empresa.filter({ id: user.empresa_id }).then(r => r[0]) : null,
    enabled: !!user?.empresa_id,
    retry: false,
    staleTime: 60000,
  });

  // Não mostrar para admins internos
  if (!user || user.role === 'admin_synapse') return null;

  // Não mostrar se não tem empresa ou se não está em trial
  if (!empresa || !['trial_active', 'trial_expiring'].includes(empresa.status_plano)) return null;

  const hoje = new Date();
  const fimTrial = empresa.trial_end_at ? new Date(empresa.trial_end_at) : null;
  
  if (!fimTrial) return null;

  const diasRestantes = differenceInDays(fimTrial, hoje);

  if (diasRestantes < 0) return null;

  const isExpiring = empresa.status_plano === 'trial_expiring' || diasRestantes <= 5;

  return (
    <Alert className={`border-l-4 ${isExpiring ? 'border-l-amber-500 bg-amber-50' : 'border-l-blue-500 bg-blue-50'}`}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {isExpiring ? (
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          ) : (
            <Clock className="w-5 h-5 text-blue-600" />
          )}
          <AlertDescription className={isExpiring ? 'text-amber-900' : 'text-blue-900'}>
            {isExpiring ? (
              <span className="font-semibold">
                Seu teste do Synapse termina em {diasRestantes} {diasRestantes === 1 ? 'dia' : 'dias'}.
              </span>
            ) : (
              <span>
                Você está em período de teste do Synapse. <span className="font-semibold">{diasRestantes} dias restantes</span>.
              </span>
            )}
          </AlertDescription>
        </div>
        {isExpiring && (
          <Button 
            size="sm" 
            className="bg-amber-600 hover:bg-amber-700 text-white"
            onClick={() => window.open('https://wa.me/5511999999999?text=Olá! Gostaria de contratar o Synapse Credit', '_blank')}
          >
            Falar com o time Synapse
          </Button>
        )}
      </div>
    </Alert>
  );
}