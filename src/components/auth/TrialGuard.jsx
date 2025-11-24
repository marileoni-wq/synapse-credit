import React from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';

export function useTrialAccess() {
  const navigate = useNavigate();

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

  const checkAccess = React.useCallback(() => {
    if (!user) return false;

    // Admins internos sempre têm acesso
    if (user.role === 'admin_synapse') return true;

    // Se não tem empresa vinculada, bloquear
    if (!user.empresa_id || !empresa) return false;

    // Verificar status do plano
    const statusPermitidos = ['trial_active', 'trial_expiring', 'paid_active'];
    
    if (!statusPermitidos.includes(empresa.status_plano)) {
      navigate(createPageUrl('TrialExpired'));
      return false;
    }

    return true;
  }, [user, empresa, navigate]);

  return {
    user,
    empresa,
    checkAccess,
    isAdmin: user?.role === 'admin_synapse',
    canAccess: user?.role === 'admin_synapse' || (empresa && ['trial_active', 'trial_expiring', 'paid_active'].includes(empresa?.status_plano)),
  };
}

export default function TrialGuard({ children }) {
  const { checkAccess, canAccess } = useTrialAccess();

  React.useEffect(() => {
    checkAccess();
  }, [checkAccess]);

  if (!canAccess) {
    return null;
  }

  return <>{children}</>;
}