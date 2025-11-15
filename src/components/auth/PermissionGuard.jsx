import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Shield } from "lucide-react";

export default function PermissionGuard({ children, requiredSetor, adminOnly = false }) {
  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  if (!user) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-400">Carregando...</p>
      </div>
    );
  }

  if (adminOnly && !user.is_admin) {
    return (
      <div className="p-8 text-center">
        <Shield className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Acesso Restrito</h2>
        <p className="text-slate-600">
          Esta funcionalidade é acessível apenas para administradores.
        </p>
      </div>
    );
  }

  if (requiredSetor && user.setor !== requiredSetor) {
    return (
      <div className="p-8 text-center">
        <Shield className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Acesso Restrito</h2>
        <p className="text-slate-600">
          Esta funcionalidade é acessível apenas para o setor {requiredSetor}.
        </p>
      </div>
    );
  }

  return children;
}

// Hook customizado para verificar permissões
export function usePermissions() {
  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const can = (action, entity) => {
    if (!user) return false;

    const setor = user.setor;
    const isAdmin = user.is_admin;

    // Admin pode tudo
    if (isAdmin) return true;

    // CS tem acesso total (exceto admin)
    if (setor === 'CS') {
      if (action === 'manage_users') return false;
      return true;
    }

    // Cobrança
    if (setor === 'Cobrança') {
      if (action === 'view' && ['dashboard', 'cedentes', 'sacados', 'titulos', 'alertas'].includes(entity)) return true;
      if (action === 'create' && entity === 'interacao_cobranca') return true;
      return false;
    }

    // Operacional
    if (setor === 'Operacional') {
      if (action === 'view' && ['dashboard', 'cedentes', 'sacados', 'titulos'].includes(entity)) return true;
      if (['create', 'edit'].includes(action) && entity === 'titulo') return true;
      if (action === 'create' && entity === 'interacao_operacional') return true;
      return false;
    }

    // Crédito
    if (setor === 'Crédito') {
      if (action === 'view') return true;
      if (action === 'edit' && entity === 'limite_credito') return true;
      if (action === 'create' && entity === 'interacao_credito') return true;
      return false;
    }

    // Gestão
    if (setor === 'Gestão') {
      if (action === 'view') return true;
      return false;
    }

    return false;
  };

  return {
    user,
    can,
    isCS: user?.setor === 'CS',
    isCobranca: user?.setor === 'Cobrança',
    isOperacional: user?.setor === 'Operacional',
    isCredito: user?.setor === 'Crédito',
    isGestao: user?.setor === 'Gestão',
    isAdmin: user?.is_admin,
  };
}