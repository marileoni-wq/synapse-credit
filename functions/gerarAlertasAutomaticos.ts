import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const cedentes = await base44.asServiceRole.entities.Cedente.list();
    const titulos = await base44.asServiceRole.entities.Titulo.list();
    const sacados = await base44.asServiceRole.entities.Sacado.list();
    const parcelas = await base44.asServiceRole.entities.Parcela.list();
    const interacoes = await base44.asServiceRole.entities.Interacao.list();
    const alertasExistentes = await base44.asServiceRole.entities.Alerta.list();
    
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    const alertasGerados = [];
    
    // 1. Alertas de títulos em atraso
    for (const titulo of titulos) {
      if (titulo.status !== 'Em Atraso' && titulo.status !== 'Vencido') continue;
      
      const cedente = cedentes.find(c => c.id === titulo.cedente_id);
      const sacado = sacados.find(s => s.id === titulo.sacado_id);
      
      if (!cedente) continue;
      
      // Verificar se já existe alerta ativo para este título
      const alertaExistente = alertasExistentes.find(a => 
        a.cedente_id === titulo.cedente_id &&
        a.tipo === 'Atenção Operacional' &&
        a.status === 'Novo' &&
        a.descricao?.includes(titulo.numero_titulo)
      );
      
      if (alertaExistente) continue;
      
      const dataVenc = new Date(titulo.data_vencimento + 'T00:00:00');
      const diasAtraso = Math.ceil((hoje - dataVenc) / (1000 * 60 * 60 * 24));
      
      const alerta = {
        tipo: 'Atenção Operacional',
        prioridade: diasAtraso > 30 ? 'Alta' : diasAtraso > 15 ? 'Média' : 'Baixa',
        cedente_id: titulo.cedente_id,
        cedente_nome: cedente.nome,
        sacado_id: titulo.sacado_id,
        sacado_nome: sacado?.nome,
        descricao: `Título ${titulo.numero_titulo} em atraso há ${diasAtraso} dias`,
        acao_sugerida: diasAtraso > 30 
          ? 'Acionar cobrança urgente ou considerar renegociação'
          : 'Realizar contato de cobrança',
        tipo_contato_sugerido: diasAtraso > 30 ? 'Renegociação' : 'Follow-up',
        status: 'Novo'
      };
      
      await base44.asServiceRole.entities.Alerta.create(alerta);
      alertasGerados.push(alerta);
    }
    
    // 2. Alertas de limite de crédito crítico
    for (const cedente of cedentes) {
      const percUtilizado = cedente.percentual_limite_utilizado || 0;
      
      if (percUtilizado < 85) continue;
      
      // Verificar se já existe alerta ativo
      const alertaExistente = alertasExistentes.find(a => 
        a.cedente_id === cedente.id &&
        a.tipo === 'Crítico Crédito' &&
        a.status === 'Novo'
      );
      
      if (alertaExistente) continue;
      
      const alerta = {
        tipo: 'Crítico Crédito',
        prioridade: percUtilizado >= 100 ? 'Alta' : 'Média',
        cedente_id: cedente.id,
        cedente_nome: cedente.nome,
        descricao: percUtilizado >= 100 
          ? `Limite de crédito excedido: ${percUtilizado.toFixed(0)}%`
          : `Limite de crédito próximo do máximo: ${percUtilizado.toFixed(0)}%`,
        acao_sugerida: percUtilizado >= 100
          ? 'Bloquear novas operações e revisar limite'
          : 'Monitorar de perto e preparar para aumento de limite se necessário',
        tipo_contato_sugerido: 'Reunião Executiva',
        status: 'Novo'
      };
      
      await base44.asServiceRole.entities.Alerta.create(alerta);
      alertasGerados.push(alerta);
    }
    
    // 3. Alertas de sacados bloqueados
    const sacadosBloqueados = sacados.filter(s => s.bloqueado);
    
    for (const sacado of sacadosBloqueados) {
      const cedente = cedentes.find(c => c.id === sacado.cedente_id);
      if (!cedente) continue;
      
      // Verificar se já existe alerta ativo
      const alertaExistente = alertasExistentes.find(a => 
        a.cedente_id === cedente.id &&
        a.sacado_id === sacado.id &&
        a.tipo === 'Crítico Crédito' &&
        a.status === 'Novo' &&
        a.descricao?.includes('bloqueado')
      );
      
      if (alertaExistente) continue;
      
      const alerta = {
        tipo: 'Crítico Crédito',
        prioridade: 'Alta',
        cedente_id: cedente.id,
        cedente_nome: cedente.nome,
        sacado_id: sacado.id,
        sacado_nome: sacado.nome,
        descricao: `Sacado ${sacado.nome} bloqueado: ${sacado.motivo_bloqueio || 'Títulos em atraso'}`,
        acao_sugerida: 'Novas operações com este sacado estão bloqueadas até regularização',
        tipo_contato_sugerido: 'Renegociação',
        status: 'Novo'
      };
      
      await base44.asServiceRole.entities.Alerta.create(alerta);
      alertasGerados.push(alerta);
    }
    
    // 4. Alertas de risco de churn (interações críticas recentes)
    const dataLimite30 = new Date();
    dataLimite30.setDate(hoje.getDate() - 30);
    
    for (const cedente of cedentes) {
      const interacoesCedente = interacoes.filter(i => 
        i.cedente_id === cedente.id && 
        new Date(i.created_date) >= dataLimite30
      );
      
      const interacoesCriticas = interacoesCedente.filter(i => i.e_critica);
      
      if (interacoesCriticas.length < 3) continue;
      
      // Verificar se já existe alerta ativo
      const alertaExistente = alertasExistentes.find(a => 
        a.cedente_id === cedente.id &&
        a.tipo === 'Risco de Churn' &&
        a.status === 'Novo'
      );
      
      if (alertaExistente) continue;
      
      const alerta = {
        tipo: 'Risco de Churn',
        prioridade: 'Alta',
        cedente_id: cedente.id,
        cedente_nome: cedente.nome,
        descricao: `${interacoesCriticas.length} interações críticas nos últimos 30 dias`,
        acao_sugerida: 'Reunião executiva urgente para reverter situação',
        tipo_contato_sugerido: 'Reunião Executiva',
        status: 'Novo'
      };
      
      await base44.asServiceRole.entities.Alerta.create(alerta);
      alertasGerados.push(alerta);
    }
    
    // 5. Alertas de oportunidade de expansão
    for (const cedente of cedentes) {
      const percUtilizado = cedente.percentual_limite_utilizado || 0;
      
      if (percUtilizado > 50 || percUtilizado < 20) continue;
      if (cedente.health_cedente !== 'Saudável') continue;
      
      // Verificar se já existe alerta ativo
      const alertaExistente = alertasExistentes.find(a => 
        a.cedente_id === cedente.id &&
        a.tipo === 'Oportunidade de Expansão' &&
        ['Novo', 'Em Andamento'].includes(a.status)
      );
      
      if (alertaExistente) continue;
      
      const alerta = {
        tipo: 'Oportunidade de Expansão',
        prioridade: 'Média',
        cedente_id: cedente.id,
        cedente_nome: cedente.nome,
        descricao: `Cedente saudável com ${percUtilizado.toFixed(0)}% de limite utilizado`,
        acao_sugerida: 'Propor aumento de limite ou novos produtos',
        tipo_contato_sugerido: 'Reunião Executiva',
        status: 'Novo'
      };
      
      await base44.asServiceRole.entities.Alerta.create(alerta);
      alertasGerados.push(alerta);
    }
    
    return Response.json({
      success: true,
      alertas_gerados: alertasGerados.length,
      detalhes: alertasGerados
    });
    
  } catch (error) {
    console.error('Erro ao gerar alertas:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});