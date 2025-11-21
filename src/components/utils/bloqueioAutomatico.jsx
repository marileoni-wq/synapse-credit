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
 * Verifica se um cedente tem títulos em atraso e ativa bloqueio automático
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

    // Se já está bloqueado, não fazer nada
    if (cedente.limite_bloqueado) {
      console.log('Cedente já está bloqueado:', cedente.nome);
      return;
    }

    // Buscar títulos do cedente se não foram fornecidos
    if (!titulos) {
      titulos = await base44.entities.Titulo.filter({ cedente_id: cedenteId });
    }

    // Verificar se há títulos em atraso
    const titulosEmAtraso = titulos.filter(t => t.status === 'Em Atraso');
    
    if (titulosEmAtraso.length === 0) {
      console.log('Nenhum título em atraso para cedente:', cedente.nome);
      return;
    }

    console.log(`🚨 BLOQUEIO AUTOMÁTICO ATIVADO para ${cedente.nome}`);
    console.log(`   Títulos em atraso: ${titulosEmAtraso.length}`);

    // Calcular valor total em atraso
    const valorTotalAtraso = titulosEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);

    // 1. BLOQUEAR LIMITE DO CEDENTE
    await base44.entities.Cedente.update(cedenteId, {
      limite_bloqueado: true,
      health_cedente: 'Crítico',
      data_bloqueio: new Date().toISOString().split('T')[0],
      motivo_bloqueio: `Bloqueio automático: ${titulosEmAtraso.length} título(s) em atraso (R$ ${valorTotalAtraso.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})`,
    });

    // 2. BUSCAR USUÁRIO ATUAL
    let usuario = null;
    try {
      usuario = await base44.auth.me();
    } catch (e) {
      console.warn('Não foi possível obter usuário:', e);
    }

    // 3. CRIAR INTERAÇÃO AUTOMÁTICA DE BLOQUEIO
    const interacaoData = {
      cedente_id: cedenteId,
      cedente_nome: cedente.nome,
      area_responsavel: 'Crédito',
      tipos_interacao: ['Bloqueio de Limite Automático'],
      clima: 'Crítico',
      resultados: ['Limite bloqueado por sistema'],
      impactos: ['Impacto na confiança do cliente'],
      observacao: `🤖 BLOQUEIO AUTOMÁTICO: Sistema detectou ${titulosEmAtraso.length} título(s) em atraso totalizando R$ ${valorTotalAtraso.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}. Limite bloqueado automaticamente até regularização. Títulos: ${titulosEmAtraso.map(t => t.numero_titulo).join(', ')}.`,
      peso_atrito: 10, // Máximo
      e_critica: true,
      e_positiva: false,
    };

    await base44.entities.Interacao.create(interacaoData);

    console.log('✅ Limite bloqueado e interação registrada com sucesso');

    return {
      bloqueado: true,
      titulosEmAtraso: titulosEmAtraso.length,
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

    // Verificar se ainda há títulos em atraso
    const titulos = await base44.entities.Titulo.filter({ cedente_id: cedenteId });
    const titulosEmAtraso = titulos.filter(t => t.status === 'Em Atraso');

    if (titulosEmAtraso.length > 0) {
      throw new Error(`Não é possível desbloquear: ainda há ${titulosEmAtraso.length} título(s) em atraso`);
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