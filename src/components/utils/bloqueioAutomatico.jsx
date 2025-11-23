import { base44 } from "@/api/base44Client";

/**
 * Sistema de Bloqueio Automático de Limite
 * 
 * Detecta títulos em atraso e automaticamente:
 * 1. Bloqueia o limite do cedente
 * 2. Registra uma interação de bloqueio automático
 * 3. Atualiza o health para Crítico
 */

/**
 * Verifica se um cedente tem títulos em atraso OU parcelas vencidas
 * BLOQUEIA automaticamente se houver atraso
 * DESBLOQUEIA automaticamente se não houver mais atraso
 */
export async function verificarBloqueioAutomatico(cedenteId, titulos = null) {
  try {
    // Buscar cedente
    const cedente = await base44.entities.Cedente.list().then(list => 
      list.find(c => c.id === cedenteId)
    );
    
    if (!cedente) {
      console.warn('Cedente não encontrado:', cedenteId);
      return;
    }

    // Buscar títulos do cedente se não foram fornecidos
    if (!titulos) {
      titulos = await base44.entities.Titulo.filter({ cedente_id: cedenteId });
    }

    // CRÍTICO: Buscar todas as parcelas dos títulos do cedente
    const todasParcelas = await base44.entities.Parcela.list();
    const tituloIds = titulos.map(t => t.id);
    const parcelasCedente = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));

    // Verificar parcelas vencidas
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    const parcelasVencidas = parcelasCedente.filter(p => 
      p.status !== 'Paga' &&
      p.status !== 'Cancelada' &&
      new Date(p.data_vencimento) < hoje
    );

    // Verificar títulos em atraso (sem parcelas)
    const titulosEmAtraso = titulos.filter(t => t.status === 'Em Atraso');
    
    // CASO 1: NÃO HÁ MAIS ATRASO - DESBLOQUEAR SE ESTAVA BLOQUEADO
    if (titulosEmAtraso.length === 0 && parcelasVencidas.length === 0) {
      console.log('═══════════════════════════════════════════════════');
      console.log('🟢 VERIFICAÇÃO: Sem títulos em atraso nem parcelas vencidas');
      console.log('   Cedente:', cedente.nome);
      console.log('   Bloqueado?', cedente.limite_bloqueado);
      console.log('═══════════════════════════════════════════════════');
      
      if (cedente.limite_bloqueado) {
        console.log('🔓 DESBLOQUEANDO CEDENTE...');
        
        await base44.entities.Cedente.update(cedenteId, {
          limite_bloqueado: false,
          data_bloqueio: null,
          motivo_bloqueio: null,
        });

        console.log('✅ Cedente atualizado - limite_bloqueado = false');

        // CRÍTICO: Recalcular health APÓS desbloquear
        console.log('🔄 Recalculando health após desbloqueio...');
        const { recalcularMetricasCedente } = await import('@/components/utils/consistenciaDados');
        await recalcularMetricasCedente(cedenteId);
        console.log('✅ Health recalculado!');

        // Registrar interação de desbloqueio automático
        await base44.entities.Interacao.create({
          cedente_id: cedenteId,
          cedente_nome: cedente.nome,
          area_responsavel: 'Crédito',
          tipos_interacao: ['Desbloqueio Automático'],
          clima: 'Suave',
          resultados: ['Limite desbloqueado automaticamente'],
          observacao: '🤖 DESBLOQUEIO AUTOMÁTICO: Todas as pendências foram regularizadas. Sistema liberou o limite automaticamente.',
          peso_atrito: 0,
          e_critica: false,
          e_positiva: true,
        });

        console.log('✅ Interação de desbloqueio registrada');
        console.log('═══════════════════════════════════════════════════');
        return { desbloqueado: true };
      }
      
      console.log('✅ Sem atraso e sem bloqueio para cedente:', cedente.nome);
      return { status: 'ok', bloqueado: false };
    }

    // CASO 2: HÁ ATRASO E JÁ ESTÁ BLOQUEADO - NÃO FAZER NADA
    if (cedente.limite_bloqueado) {
      console.log('⚠️ Cedente continua bloqueado (ainda há atraso):', cedente.nome);
      return;
    }

    // CASO 3: HÁ ATRASO E NÃO ESTÁ BLOQUEADO - BLOQUEAR

    console.log(`🚨 BLOQUEIO AUTOMÁTICO ATIVADO para ${cedente.nome}`);
    console.log(`   Títulos em atraso: ${titulosEmAtraso.length}`);
    console.log(`   Parcelas vencidas: ${parcelasVencidas.length}`);

    // Calcular valor total em atraso (títulos + parcelas)
    const valorTitulosAtraso = titulosEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    const valorParcelasVencidas = parcelasVencidas.reduce((sum, p) => sum + (p.valor || 0), 0);
    const valorTotalAtraso = valorTitulosAtraso + valorParcelasVencidas;

    // Construir motivo do bloqueio
    let motivoBloqueio = 'Bloqueio automático: ';
    const motivos = [];
    if (titulosEmAtraso.length > 0) {
      motivos.push(`${titulosEmAtraso.length} título(s) em atraso`);
    }
    if (parcelasVencidas.length > 0) {
      motivos.push(`${parcelasVencidas.length} parcela(s) vencida(s)`);
    }
    motivoBloqueio += motivos.join(', ') + ` (R$ ${valorTotalAtraso.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})`;

    // 1. BLOQUEAR LIMITE DO CEDENTE
    await base44.entities.Cedente.update(cedenteId, {
      limite_bloqueado: true,
      health_cedente: 'Crítico',
      data_bloqueio: new Date().toISOString().split('T')[0],
      motivo_bloqueio: motivoBloqueio,
    });

    // 2. BUSCAR USUÁRIO ATUAL
    let usuario = null;
    try {
      usuario = await base44.auth.me();
    } catch (e) {
      console.warn('Não foi possível obter usuário:', e);
    }

    // 3. CRIAR INTERAÇÃO AUTOMÁTICA DE BLOQUEIO
    let observacao = `🤖 BLOQUEIO AUTOMÁTICO: Sistema detectou `;
    const detalhes = [];
    if (titulosEmAtraso.length > 0) {
      detalhes.push(`${titulosEmAtraso.length} título(s) em atraso (${titulosEmAtraso.map(t => t.numero_titulo).join(', ')})`);
    }
    if (parcelasVencidas.length > 0) {
      const titulosComParcelas = [...new Set(parcelasVencidas.map(p => {
        const titulo = titulos.find(t => t.id === p.titulo_id);
        return titulo?.numero_titulo;
      }).filter(Boolean))];
      detalhes.push(`${parcelasVencidas.length} parcela(s) vencida(s) nos títulos: ${titulosComParcelas.join(', ')}`);
    }
    observacao += detalhes.join(' e ') + `. Valor total: R$ ${valorTotalAtraso.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}. Limite bloqueado automaticamente até regularização.`;

    const interacaoData = {
      cedente_id: cedenteId,
      cedente_nome: cedente.nome,
      area_responsavel: 'Crédito',
      tipos_interacao: ['Bloqueio de Limite Automático'],
      clima: 'Crítico',
      resultados: ['Limite bloqueado por sistema'],
      impactos: ['Impacto na confiança do cliente'],
      observacao: observacao,
      peso_atrito: 10, // Máximo
      e_critica: true,
      e_positiva: false,
    };

    await base44.entities.Interacao.create(interacaoData);

    console.log('✅ Limite bloqueado e interação registrada com sucesso');

    return {
      bloqueado: true,
      titulosEmAtraso: titulosEmAtraso.length,
      parcelasVencidas: parcelasVencidas.length,
      valorTotal: valorTotalAtraso,
    };

  } catch (error) {
    console.error('❌ Erro ao verificar bloqueio automático:', error);
    throw error;
  }
}

/**
 * Verifica se um sacado tem títulos em atraso e bloqueia o cedente
 */
export async function verificarBloqueioAutomaticoPorSacado(sacadoId) {
  try {
    const sacado = await base44.entities.Sacado.list().then(list => 
      list.find(s => s.id === sacadoId)
    );
    
    if (!sacado || !sacado.cedente_id) {
      return;
    }

    const titulos = await base44.entities.Titulo.filter({ sacado_id: sacadoId });
    const titulosEmAtraso = titulos.filter(t => t.status === 'Em Atraso');

    if (titulosEmAtraso.length > 0) {
      // Buscar todos os títulos do cedente para passar para a função
      const todosTitulosCedente = await base44.entities.Titulo.filter({ 
        cedente_id: sacado.cedente_id 
      });
      
      await verificarBloqueioAutomatico(sacado.cedente_id, todosTitulosCedente);
    }
  } catch (error) {
    console.error('❌ Erro ao verificar bloqueio por sacado:', error);
  }
}

/**
 * Desbloqueio manual do limite (requer confirmação do usuário)
 */
export async function desbloquearLimite(cedenteId, justificativa) {
  try {
    const cedente = await base44.entities.Cedente.list().then(list => 
      list.find(c => c.id === cedenteId)
    );

    if (!cedente) {
      throw new Error('Cedente não encontrado');
    }

    // Verificar se ainda há títulos em atraso OU parcelas vencidas
    const titulos = await base44.entities.Titulo.filter({ cedente_id: cedenteId });
    const titulosEmAtraso = titulos.filter(t => t.status === 'Em Atraso');

    // Verificar parcelas vencidas
    const todasParcelas = await base44.entities.Parcela.list();
    const tituloIds = titulos.map(t => t.id);
    const parcelasCedente = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));
    
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    const parcelasVencidas = parcelasCedente.filter(p => 
      p.status !== 'Paga' &&
      p.status !== 'Cancelada' &&
      new Date(p.data_vencimento) < hoje
    );

    if (titulosEmAtraso.length > 0 || parcelasVencidas.length > 0) {
      const motivos = [];
      if (titulosEmAtraso.length > 0) motivos.push(`${titulosEmAtraso.length} título(s) em atraso`);
      if (parcelasVencidas.length > 0) motivos.push(`${parcelasVencidas.length} parcela(s) vencida(s)`);
      throw new Error(`Não é possível desbloquear: ainda há ${motivos.join(' e ')}`);
    }

    // Desbloquear
    await base44.entities.Cedente.update(cedenteId, {
      limite_bloqueado: false,
      data_bloqueio: null,
      motivo_bloqueio: null,
    });

    // Registrar interação de desbloqueio
    const usuario = await base44.auth.me();
    
    await base44.entities.Interacao.create({
      cedente_id: cedenteId,
      cedente_nome: cedente.nome,
      area_responsavel: 'Crédito',
      tipos_interacao: ['Desbloqueio de Limite'],
      clima: 'Neutro',
      resultados: ['Limite desbloqueado'],
      observacao: `Limite desbloqueado por ${usuario?.full_name || 'sistema'}. Justificativa: ${justificativa}`,
      peso_atrito: 0,
      e_critica: false,
      e_positiva: true,
    });

    console.log('✅ Limite desbloqueado com sucesso');

    return { desbloqueado: true };

  } catch (error) {
    console.error('❌ Erro ao desbloquear limite:', error);
    throw error;
  }
}

export default {
  verificarBloqueioAutomatico,
  verificarBloqueioAutomaticoPorSacado,
  desbloquearLimite,
};