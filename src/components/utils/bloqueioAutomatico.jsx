import { base44 } from "@/api/base44Client";

/**
 * Sistema de Bloqueio Automático
 * 
 * NOVA LÓGICA:
 * 1. SACADO com parcela em atraso → BLOQUEADO imediatamente
 * 2. CEDENTE → Impactado pela soma dos sacados críticos
 * 3. Cedente só bloqueia se múltiplos sacados em atraso OU valor significativo
 */

/**
 * Bloqueia/desbloqueia SACADOS com parcelas vencidas
 * NOVA LÓGICA: O sacado é o "dono" do risco
 */
export async function verificarBloqueioSacado(sacadoId) {
  try {
    const sacado = await base44.entities.Sacado.list().then(list => 
      list.find(s => s.id === sacadoId)
    );
    
    if (!sacado) {
      console.warn('Sacado não encontrado:', sacadoId);
      return null;
    }

    const titulos = await base44.entities.Titulo.filter({ sacado_id: sacadoId });
    const todasParcelas = await base44.entities.Parcela.list();
    const tituloIds = titulos.map(t => t.id);
    const parcelasSacado = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    const parcelasVencidas = parcelasSacado.filter(p => 
      p.status !== 'Paga' &&
      p.status !== 'Cancelada' &&
      new Date(p.data_vencimento) < hoje
    );

    // Verificar títulos REALMENTE em atraso (considerar parcelas pagas)
    const titulosEmAtraso = titulos.filter(t => {
      if (t.status !== 'Em Atraso') return false;
      
      // Verificar se TODAS as parcelas deste título estão pagas
      const parcelasTitulo = parcelasSacado.filter(p => p.titulo_id === t.id);
      if (parcelasTitulo.length > 0) {
        const todasPagas = parcelasTitulo.every(p => p.status === 'Paga');
        if (todasPagas) return false; // Título não está realmente em atraso
      }
      
      return true;
    });

    // DESBLOQUEAR se não há mais atraso
    if (parcelasVencidas.length === 0 && titulosEmAtraso.length === 0) {
      if (sacado.bloqueado) {
        console.log('🔓 DESBLOQUEANDO SACADO:', sacado.nome);
        
        await base44.entities.Sacado.update(sacadoId, {
          bloqueado: false,
          data_bloqueio: null,
          motivo_bloqueio: null,
        });

        console.log('✅ Sacado desbloqueado (health será recalculado automaticamente)');
        return { desbloqueado: true };
      }
      return { status: 'ok', bloqueado: false };
    }

    // BLOQUEAR se há atraso e não está bloqueado
    if (!sacado.bloqueado) {
      console.log('🚨 BLOQUEANDO SACADO:', sacado.nome);
      console.log('   Parcelas vencidas:', parcelasVencidas.length);
      console.log('   Títulos em atraso:', titulosEmAtraso.length);

      const valorTotalAtraso = 
        titulosEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0) +
        parcelasVencidas.reduce((sum, p) => sum + (p.valor || 0), 0);

      const motivoBloqueio = `Bloqueio automático: ${parcelasVencidas.length} parcela(s) vencida(s) + ${titulosEmAtraso.length} título(s) em atraso`;

      await base44.entities.Sacado.update(sacadoId, {
        bloqueado: true,
        data_bloqueio: new Date().toISOString().split('T')[0],
        motivo_bloqueio: motivoBloqueio,
        health_sacado: 'Crítico',
      });

      console.log('✅ Sacado bloqueado com sucesso');
      
      return {
        bloqueado: true,
        parcelasVencidas: parcelasVencidas.length,
        titulosEmAtraso: titulosEmAtraso.length,
        valorTotal: valorTotalAtraso,
      };
    }

    return { status: 'ok', bloqueado: true };

  } catch (error) {
    console.error('❌ Erro ao verificar bloqueio do sacado:', error);
    throw error;
  }
}

/**
 * Verifica bloqueio do CEDENTE baseado na SOMA dos sacados críticos
 * NOVA LÓGICA: Cedente não bloqueia por 1 sacado isolado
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

    // Buscar sacados do cedente
    const sacados = await base44.entities.Sacado.filter({ cedente_id: cedenteId });
    
    // Verificar quantos sacados estão bloqueados/críticos
    const sacadosCriticos = sacados.filter(s => 
      s.bloqueado === true || s.health_sacado === 'Crítico'
    );
    
    const qtdSacadosCriticos = sacadosCriticos.length;
    
    console.log('🔍 VERIFICAÇÃO CEDENTE:', cedente.nome);
    console.log('   Total de sacados:', sacados.length);
    console.log('   Sacados críticos:', qtdSacadosCriticos);
    
    // Calcular valor em atraso dos sacados críticos
    const valorAtrasoSacadosCriticos = sacadosCriticos.reduce((sum, s) => 
      sum + (s.valor_em_aberto || 0), 0
    );
    
    const limiteCredito = cedente.limite_credito || 1;
    const percAtrasoSobreLimite = (valorAtrasoSacadosCriticos / limiteCredito) * 100;
    
    console.log('   Valor em atraso dos sacados críticos:', valorAtrasoSacadosCriticos.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
    console.log('   Percentual sobre limite:', percAtrasoSobreLimite.toFixed(2), '%');
    
    // CASO 1: SEM SACADOS CRÍTICOS - DESBLOQUEAR SE ESTAVA BLOQUEADO
    if (qtdSacadosCriticos === 0) {
      console.log('═══════════════════════════════════════════════════');
      console.log('🟢 VERIFICAÇÃO: Sem sacados críticos');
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

        // Recalcular health
        const { recalcularMetricasCedente } = await import('@/components/utils/consistenciaDados');
        await recalcularMetricasCedente(cedenteId);

        // Registrar interação de desbloqueio
        await base44.entities.Interacao.create({
          cedente_id: cedenteId,
          cedente_nome: cedente.nome,
          area_responsavel: 'Crédito',
          tipos_interacao: ['Desbloqueio Automático'],
          clima: 'Suave',
          resultados: ['Limite desbloqueado automaticamente'],
          observacao: '🤖 DESBLOQUEIO AUTOMÁTICO: Todos os sacados regularizaram suas pendências. Limite liberado.',
          peso_atrito: 0,
          e_critica: false,
          e_positiva: true,
        });

        console.log('✅ Interação de desbloqueio registrada');
        return { desbloqueado: true };
      }
      
      console.log('✅ Sem sacados críticos e sem bloqueio');
      return { status: 'ok', bloqueado: false };
    }

    // CASO 2: 1 OU 2 SACADOS CRÍTICOS - NÃO BLOQUEIA (só vai para Atenção no health)
    if (qtdSacadosCriticos <= 2 && percAtrasoSobreLimite <= 30) {
      console.log('⚠️ CEDENTE EM ATENÇÃO - Sacados problemáticos localizados');
      console.log('   Quantidade:', qtdSacadosCriticos);
      console.log('   Valor:', percAtrasoSobreLimite.toFixed(2), '% do limite');
      console.log('   Ação: Não bloquear (problema não generalizado)');
      
      // Desbloquear se estava bloqueado
      if (cedente.limite_bloqueado) {
        await base44.entities.Cedente.update(cedenteId, {
          limite_bloqueado: false,
          data_bloqueio: null,
          motivo_bloqueio: null,
        });
        
        const { recalcularMetricasCedente } = await import('@/components/utils/consistenciaDados');
        await recalcularMetricasCedente(cedenteId);
      }
      
      return { status: 'atencao', qtdSacadosCriticos, percAtrasoSobreLimite };
    }

    // CASO 3: HÁ PROBLEMA GENERALIZADO E NÃO ESTÁ BLOQUEADO - BLOQUEAR
    if (!cedente.limite_bloqueado) {
      console.log(`🚨 BLOQUEIO AUTOMÁTICO ATIVADO para ${cedente.nome}`);
      console.log(`   Motivo: ${qtdSacadosCriticos} sacados críticos OU ${percAtrasoSobreLimite.toFixed(2)}% do limite em atraso`);

      let motivoBloqueio = `Bloqueio automático: ${qtdSacadosCriticos} sacado(s) crítico(s)`;
      if (percAtrasoSobreLimite > 30) {
        motivoBloqueio += ` - ${percAtrasoSobreLimite.toFixed(1)}% do limite em atraso`;
      }

      await base44.entities.Cedente.update(cedenteId, {
        limite_bloqueado: true,
        health_cedente: 'Crítico',
        data_bloqueio: new Date().toISOString().split('T')[0],
        motivo_bloqueio: motivoBloqueio,
      });

      // Criar interação de bloqueio
      await base44.entities.Interacao.create({
        cedente_id: cedenteId,
        cedente_nome: cedente.nome,
        area_responsavel: 'Crédito',
        tipos_interacao: ['Bloqueio de Limite Automático'],
        clima: 'Crítico',
        resultados: ['Limite bloqueado por sistema'],
        observacao: `🤖 BLOQUEIO AUTOMÁTICO: ${qtdSacadosCriticos} sacado(s) em situação crítica. Sacados problemáticos: ${sacadosCriticos.map(s => s.nome).join(', ')}. Valor total em atraso: ${valorAtrasoSacadosCriticos.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`,
        peso_atrito: 10,
        e_critica: true,
        e_positiva: false,
      });

      console.log('✅ Limite bloqueado e interação registrada');

      return {
        bloqueado: true,
        qtdSacadosCriticos,
        valorTotal: valorAtrasoSacadosCriticos,
      };
    }

    console.log('⚠️ Cedente continua bloqueado');
    return { status: 'bloqueado', qtdSacadosCriticos };

  } catch (error) {
    console.error('❌ Erro ao verificar bloqueio automático:', error);
    throw error;
  }
}

/**
 * Verificação completa de bloqueios (Sacado + Cedente)
 */
export async function verificarBloqueioCompletoPorSacado(sacadoId) {
  try {
    const sacado = await base44.entities.Sacado.list().then(list => 
      list.find(s => s.id === sacadoId)
    );
    
    if (!sacado) {
      return null;
    }

    // 1. Verificar bloqueio do SACADO
    await verificarBloqueioSacado(sacadoId);

    // 2. Verificar bloqueio do CEDENTE
    if (sacado.cedente_id) {
      await verificarBloqueioAutomatico(sacado.cedente_id);
    }

    return { verificado: true };
  } catch (error) {
    console.error('❌ Erro ao verificar bloqueio completo:', error);
    throw error;
  }
}

/**
 * Desbloqueio manual do SACADO
 */
export async function desbloquearSacado(sacadoId, justificativa) {
  try {
    const sacado = await base44.entities.Sacado.list().then(list => 
      list.find(s => s.id === sacadoId)
    );

    if (!sacado) {
      throw new Error('Sacado não encontrado');
    }

    // Verificar se ainda há parcelas vencidas
    const titulos = await base44.entities.Titulo.filter({ sacado_id: sacadoId });
    const todasParcelas = await base44.entities.Parcela.list();
    const tituloIds = titulos.map(t => t.id);
    const parcelasSacado = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));
    
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    const parcelasVencidas = parcelasSacado.filter(p => 
      p.status !== 'Paga' &&
      p.status !== 'Cancelada' &&
      new Date(p.data_vencimento) < hoje
    );

    // Verificar títulos REALMENTE em atraso (considerar parcelas pagas)
    const titulosEmAtraso = titulos.filter(t => {
      if (t.status !== 'Em Atraso') return false;
      
      const parcelasTitulo = parcelasSacado.filter(p => p.titulo_id === t.id);
      if (parcelasTitulo.length > 0) {
        const todasPagas = parcelasTitulo.every(p => p.status === 'Paga');
        if (todasPagas) return false;
      }
      
      return true;
    });

    if (parcelasVencidas.length > 0 || titulosEmAtraso.length > 0) {
      throw new Error(`Sacado ainda possui ${parcelasVencidas.length} parcela(s) vencida(s) e ${titulosEmAtraso.length} título(s) em atraso`);
    }

    // Desbloquear
    await base44.entities.Sacado.update(sacadoId, {
      bloqueado: false,
      data_bloqueio: null,
      motivo_bloqueio: null,
    });

    const usuario = await base44.auth.me();
    
    // Registrar interação
    await base44.entities.Interacao.create({
      cedente_id: sacado.cedente_id,
      cedente_nome: sacado.cedente_nome,
      sacado_id: sacadoId,
      sacado_nome: sacado.nome,
      area_responsavel: 'Crédito',
      tipos_interacao: ['Desbloqueio Manual'],
      clima: 'Neutro',
      resultados: ['Sacado desbloqueado'],
      observacao: `Sacado desbloqueado por ${usuario?.full_name || 'sistema'}. Justificativa: ${justificativa}`,
      peso_atrito: 0,
      e_critica: false,
      e_positiva: true,
    });

    console.log('✅ Sacado desbloqueado');
    return { desbloqueado: true };

  } catch (error) {
    console.error('❌ Erro ao desbloquear sacado:', error);
    throw error;
  }
}

/**
 * Desbloqueio manual do CEDENTE
 */
export async function desbloquearLimite(cedenteId, justificativa) {
  try {
    const cedente = await base44.entities.Cedente.list().then(list => 
      list.find(c => c.id === cedenteId)
    );

    if (!cedente) {
      throw new Error('Cedente não encontrado');
    }

    // Verificar sacados críticos
    const sacados = await base44.entities.Sacado.filter({ cedente_id: cedenteId });
    const sacadosCriticos = sacados.filter(s => s.bloqueado === true || s.health_sacado === 'Crítico');

    if (sacadosCriticos.length > 0) {
      throw new Error(`Ainda há ${sacadosCriticos.length} sacado(s) crítico(s): ${sacadosCriticos.map(s => s.nome).join(', ')}`);
    }

    // Desbloquear
    await base44.entities.Cedente.update(cedenteId, {
      limite_bloqueado: false,
      data_bloqueio: null,
      motivo_bloqueio: null,
    });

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

    console.log('✅ Limite desbloqueado');
    return { desbloqueado: true };

  } catch (error) {
    console.error('❌ Erro ao desbloquear limite:', error);
    throw error;
  }
}