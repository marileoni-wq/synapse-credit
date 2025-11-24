import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Buscar todas as empresas
    const empresas = await base44.asServiceRole.entities.Empresa.list();

    const hoje = new Date();
    let atualizadas = 0;

    for (const empresa of empresas) {
      if (!empresa.trial_end_at) continue;

      const fimTrial = new Date(empresa.trial_end_at);
      const diasParaFim = Math.floor((fimTrial.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));

      let novoStatus = empresa.status_plano;

      // Já é cliente pago, não mexer
      if (empresa.status_plano === 'paid_active') continue;

      // Trial expirado
      if (diasParaFim < 0) {
        novoStatus = 'trial_expired';
      }
      // Últimos 5 dias
      else if (diasParaFim <= 5) {
        novoStatus = 'trial_expiring';
      }
      // Trial ativo
      else {
        novoStatus = 'trial_active';
      }

      // Atualizar se mudou
      if (novoStatus !== empresa.status_plano) {
        await base44.asServiceRole.entities.Empresa.update(empresa.id, {
          status_plano: novoStatus
        });
        atualizadas++;
      }
    }

    return Response.json({
      success: true,
      message: `${atualizadas} empresas atualizadas`,
      total_empresas: empresas.length
    });

  } catch (error) {
    console.error('Erro ao atualizar status trial:', error);
    return Response.json({
      error: error.message
    }, { status: 500 });
  }
});