import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Buscar todos os títulos e sacados
    const titulos = await base44.asServiceRole.entities.Titulo.list();
    const sacados = await base44.asServiceRole.entities.Sacado.list();
    
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    const sacadosAtualizados = [];
    const sacadosDesbloqueados = [];
    
    for (const sacado of sacados) {
      // Buscar títulos do sacado
      const titulosSacado = titulos.filter(t => t.sacado_id === sacado.id);
      
      // Verificar se há títulos em atraso
      const titulosEmAtraso = titulosSacado.filter(t => {
        if (t.status === 'Pago' || t.status === 'Cancelado') return false;
        if (!t.data_vencimento) return false;
        
        const vencimento = new Date(t.data_vencimento + 'T00:00:00');
        return vencimento < hoje;
      });
      
      const deveBloqueado = titulosEmAtraso.length > 0;
      const estaBloqueado = sacado.bloqueado || false;
      
      // Se deve estar bloqueado mas não está, bloquear
      if (deveBloqueado && !estaBloqueado) {
        await base44.asServiceRole.entities.Sacado.update(sacado.id, {
          bloqueado: true,
          data_bloqueio: hoje.toISOString().split('T')[0],
          motivo_bloqueio: `${titulosEmAtraso.length} título(s) em atraso`
        });
        sacadosAtualizados.push({
          sacado: sacado.nome,
          acao: 'bloqueado',
          titulos_atraso: titulosEmAtraso.length
        });
      }
      
      // Se não deve estar bloqueado mas está, desbloquear
      if (!deveBloqueado && estaBloqueado) {
        await base44.asServiceRole.entities.Sacado.update(sacado.id, {
          bloqueado: false,
          data_bloqueio: null,
          motivo_bloqueio: null
        });
        sacadosDesbloqueados.push({
          sacado: sacado.nome,
          acao: 'desbloqueado'
        });
      }
    }
    
    return Response.json({
      success: true,
      sacados_bloqueados: sacadosAtualizados.length,
      sacados_desbloqueados: sacadosDesbloqueados.length,
      detalhes: {
        bloqueados: sacadosAtualizados,
        desbloqueados: sacadosDesbloqueados
      }
    });
    
  } catch (error) {
    console.error('Erro ao monitorar bloqueios:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});