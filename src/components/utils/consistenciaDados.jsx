import { base44 } from "@/api/base44Client";
import { calcularArquetipoCedente } from "./arquetipoCalculator";

/**
 * ⚠️ DEPRECATED - EM MIGRAÇÃO PARA ENGINES
 * 
 * Este arquivo mantém apenas funções de exclusão em cascata.
 * Funções de recálculo foram movidas para os engines backend:
 * - recalcularMetricasSacado → metricsEngine
 * - recalcularMetricasCedente → metricsEngine
 * - Health → healthEngine
 * 
 * TODO: Migrar exclusões para backend e deprecar totalmente.
 */

// DEPRECATED: Movido para metricsEngine backend
// Manter apenas para exclusões legadas - migrar para backend em breve

/**
 * Exclui um título e atualiza todas as métricas relacionadas
 * LIMPEZA COMPLETA DE TODOS OS DADOS RELACIONADOS
 */
export const excluirTituloComConsistencia = async (titulo, cedentes, sacados, titulos) => {
  console.log('═══════════════════════════════════════════════════');
  console.log('🗑️ INICIANDO EXCLUSÃO COMPLETA DO TÍTULO:', titulo.numero_titulo);
  console.log('═══════════════════════════════════════════════════');
  
  const cedenteId = titulo.cedente_id;
  const sacadoId = titulo.sacado_id;
  const tituloId = titulo.id;
  
  // 1. Excluir TODAS as parcelas do título
  console.log('🗑️ Excluindo parcelas...');
  const todasParcelas = await base44.entities.Parcela.list();
  const parcelasTitulo = todasParcelas.filter(p => p.titulo_id === tituloId);
  if (parcelasTitulo.length > 0) {
    await Promise.all(parcelasTitulo.map(p => base44.entities.Parcela.delete(p.id)));
    console.log(`  ✅ ${parcelasTitulo.length} parcela(s) excluída(s)`);
  }
  
  // 2. Excluir interações relacionadas ao título
  console.log('🗑️ Excluindo interações do título...');
  const interacoesTitulo = await base44.entities.Interacao.filter({ titulo_id: tituloId });
  if (interacoesTitulo.length > 0) {
    await Promise.all(interacoesTitulo.map(i => base44.entities.Interacao.delete(i.id)));
    console.log(`  ✅ ${interacoesTitulo.length} interação(ões) excluída(s)`);
  }
  
  // 3. Excluir o título
  console.log('🗑️ Excluindo título...');
  await base44.entities.Titulo.delete(tituloId);
  console.log('  ✅ Título excluído');

  // 4. Limpar TODAS as oportunidades do cedente (recalcular do zero)
  if (cedenteId) {
    console.log('🗑️ Limpando oportunidades do cedente...');
    const oportunidades = await base44.entities.Oportunidade.filter({ cedente_id: cedenteId });
    if (oportunidades.length > 0) {
      await Promise.all(oportunidades.map(o => base44.entities.Oportunidade.delete(o.id)));
      console.log(`  ✅ ${oportunidades.length} oportunidade(s) excluída(s)`);
    }
  }

  // 5. Limpar alertas relacionados ao título ou que podem estar desatualizados
  if (cedenteId) {
    console.log('🗑️ Limpando alertas desatualizados...');
    const alertas = await base44.entities.Alerta.filter({ cedente_id: cedenteId });
    // Excluir alertas "Novo" que podem estar desatualizados
    const alertasNovos = alertas.filter(a => a.status === 'Novo');
    if (alertasNovos.length > 0) {
      await Promise.all(alertasNovos.map(a => base44.entities.Alerta.delete(a.id)));
      console.log(`  ✅ ${alertasNovos.length} alerta(s) limpo(s)`);
    }
  }

  // 6. Recalcular métricas via engines
  if (sacadoId) {
    console.log('🔄 Recalculando métricas do sacado via metricsEngine...');
    await base44.functions.invoke('metricsEngine', {
      evento: 'recalcular_manual',
      entidade_tipo: 'sacado',
      entidade_id: sacadoId
    });
    await base44.functions.invoke('healthEngine', {
      tipo: 'sacado',
      entidade_id: sacadoId
    });
  }

  // 7. Recalcular métricas do cedente via engines
  if (cedenteId) {
    console.log('🔄 Recalculando métricas do cedente via metricsEngine...');
    await base44.functions.invoke('metricsEngine', {
      evento: 'recalcular_manual',
      entidade_tipo: 'cedente',
      entidade_id: cedenteId
    });
    await base44.functions.invoke('healthEngine', {
      tipo: 'cedente',
      entidade_id: cedenteId
    });
  }
  
  console.log('═══════════════════════════════════════════════════');
  console.log('✅ EXCLUSÃO COMPLETA FINALIZADA');
  console.log('═══════════════════════════════════════════════════');
};

/**
 * Exclui um sacado e todos os dados relacionados (EXCLUSÃO EM CASCATA COMPLETA)
 */
export const excluirSacadoComConsistencia = async (sacado) => {
  console.log('═══════════════════════════════════════════════════');
  console.log('🗑️ INICIANDO EXCLUSÃO COMPLETA DO SACADO:', sacado.nome);
  console.log('═══════════════════════════════════════════════════');
  
  const sacadoId = sacado.id;
  const cedenteId = sacado.cedente_id;
  
  // 1. Buscar todos os dados relacionados
  const [titulosSacado, interacoes, notas, tarefas, arquivos, dadosSerasa, todasParcelas] = await Promise.all([
    base44.entities.Titulo.filter({ sacado_id: sacadoId }),
    base44.entities.Interacao.filter({ sacado_id: sacadoId }),
    base44.entities.Nota.filter({ entidade_id: sacadoId, tipo_entidade: 'Sacado' }),
    base44.entities.Tarefa.filter({ entidade_id: sacadoId, tipo_entidade: 'Sacado' }),
    base44.entities.Arquivo.filter({ entidade_id: sacadoId, tipo_entidade: 'Sacado' }),
    base44.entities.DadosSerasa.filter({ entidade_id: sacadoId, tipo_entidade: 'Sacado' }),
    base44.entities.Parcela.list()
  ]);

  console.log('📊 Dados encontrados:', {
    titulos: titulosSacado.length,
    interacoes: interacoes.length,
    notas: notas.length,
    tarefas: tarefas.length,
    arquivos: arquivos.length,
    dadosSerasa: dadosSerasa.length
  });

  // 2. Buscar parcelas dos títulos do sacado
  const tituloIds = titulosSacado.map(t => t.id);
  const parcelasSacado = todasParcelas.filter(p => tituloIds.includes(p.titulo_id));

  // 3. Excluir tudo em cascata
  console.log('🗑️ Excluindo dados em cascata...');
  const deletions = [
    ...parcelasSacado.map(p => base44.entities.Parcela.delete(p.id)),
    ...titulosSacado.map(t => base44.entities.Titulo.delete(t.id)),
    ...interacoes.map(i => base44.entities.Interacao.delete(i.id)),
    ...notas.map(n => base44.entities.Nota.delete(n.id)),
    ...tarefas.map(t => base44.entities.Tarefa.delete(t.id)),
    ...arquivos.map(a => base44.entities.Arquivo.delete(a.id)),
    ...dadosSerasa.map(d => base44.entities.DadosSerasa.delete(d.id))
  ];

  await Promise.all(deletions);
  console.log('  ✅ Dados relacionados excluídos');

  // 4. Excluir o sacado
  await base44.entities.Sacado.delete(sacadoId);
  console.log('  ✅ Sacado excluído');

  // 5. Limpar oportunidades do cedente (precisam ser recalculadas)
  if (cedenteId) {
    const oportunidades = await base44.entities.Oportunidade.filter({ cedente_id: cedenteId });
    if (oportunidades.length > 0) {
      await Promise.all(oportunidades.map(o => base44.entities.Oportunidade.delete(o.id)));
      console.log(`  ✅ ${oportunidades.length} oportunidade(s) do cedente limpas`);
    }
  }

  // 6. Recalcular métricas do cedente via engines
  if (cedenteId) {
    console.log('🔄 Recalculando métricas do cedente via metricsEngine...');
    await base44.functions.invoke('metricsEngine', {
      evento: 'recalcular_manual',
      entidade_tipo: 'cedente',
      entidade_id: cedenteId
    });
    await base44.functions.invoke('healthEngine', {
      tipo: 'cedente',
      entidade_id: cedenteId
    });
  }
  
  console.log('═══════════════════════════════════════════════════');
  console.log('✅ EXCLUSÃO DO SACADO FINALIZADA');
  console.log('═══════════════════════════════════════════════════');
};

/**
 * Exclui um cedente e todos os dados relacionados (EXCLUSÃO EM CASCATA COMPLETA)
 */
export const excluirCedenteComConsistencia = async (cedenteId) => {
  console.log('═══════════════════════════════════════════════════');
  console.log('🗑️ INICIANDO EXCLUSÃO COMPLETA DO CEDENTE:', cedenteId);
  console.log('═══════════════════════════════════════════════════');
  
  // Helper para deletar com segurança (ignora erros de item não encontrado)
  const safeDelete = async (entity, id) => {
    try {
      await entity.delete(id);
      return true;
    } catch (error) {
      console.log(`  ⚠️ Não foi possível deletar item ${id}:`, error.message);
      return false;
    }
  };

  // Helper para buscar com segurança
  const safeFilter = async (entity, filter) => {
    try {
      return await entity.filter(filter);
    } catch (error) {
      console.log(`  ⚠️ Erro ao buscar:`, error.message);
      return [];
    }
  };

  const safeList = async (entity) => {
    try {
      return await entity.list();
    } catch (error) {
      console.log(`  ⚠️ Erro ao listar:`, error.message);
      return [];
    }
  };

  try {
    // 1. Buscar todos os dados relacionados de TODAS as entidades
    // NOTA: Filtros com múltiplos campos precisam ser buscados separadamente e filtrados no cliente
    const [sacados, titulos, interacoes, alertas, todasNotas, todasTarefas, visitas, parcelas, oportunidades, todosArquivos, todosDadosSerasa] = await Promise.all([
      safeFilter(base44.entities.Sacado, { cedente_id: cedenteId }),
      safeFilter(base44.entities.Titulo, { cedente_id: cedenteId }),
      safeFilter(base44.entities.Interacao, { cedente_id: cedenteId }),
      safeFilter(base44.entities.Alerta, { cedente_id: cedenteId }),
      safeList(base44.entities.Nota),
      safeList(base44.entities.Tarefa),
      safeFilter(base44.entities.VisitaEmLoco, { cedente_id: cedenteId }),
      safeList(base44.entities.Parcela),
      safeFilter(base44.entities.Oportunidade, { cedente_id: cedenteId }),
      safeList(base44.entities.Arquivo),
      safeList(base44.entities.DadosSerasa),
    ]);
    
    // Filtrar notas, tarefas, arquivos e dados serasa do cedente no cliente
    const notas = todasNotas.filter(n => n.entidade_id === cedenteId && n.tipo_entidade === 'Cedente');
    const tarefas = todasTarefas.filter(t => t.entidade_id === cedenteId && t.tipo_entidade === 'Cedente');
    const arquivos = todosArquivos.filter(a => a.entidade_id === cedenteId && a.tipo_entidade === 'Cedente');
    const dadosSerasa = todosDadosSerasa.filter(d => d.entidade_id === cedenteId && d.tipo_entidade === 'Cedente');

    console.log('📊 Dados encontrados:', {
      sacados: sacados.length,
      titulos: titulos.length,
      interacoes: interacoes.length,
      alertas: alertas.length,
      notas: notas.length,
      tarefas: tarefas.length,
      visitas: visitas.length,
      oportunidades: oportunidades.length,
      arquivos: arquivos.length,
      dadosSerasa: dadosSerasa.length
    });

    // 2. Buscar parcelas dos títulos do cedente
    const tituloIds = titulos.map(t => t.id);
    const parcelasCedente = parcelas.filter(p => tituloIds.includes(p.titulo_id));

    // 3. Buscar dados dos sacados (notas, tarefas, arquivos, serasa)
    const sacadoIds = sacados.map(s => s.id);
    let todasNotasSacados = [];
    let todasTarefasSacados = [];
    let todosArquivosSacados = [];
    let todosSerasaSacados = [];

    if (sacadoIds.length > 0) {
      // Filtrar dados dos sacados a partir das listas já carregadas
      todasNotasSacados = todasNotas.filter(n => sacadoIds.includes(n.entidade_id) && n.tipo_entidade === 'Sacado');
      todasTarefasSacados = todasTarefas.filter(t => sacadoIds.includes(t.entidade_id) && t.tipo_entidade === 'Sacado');
      todosArquivosSacados = todosArquivos.filter(a => sacadoIds.includes(a.entidade_id) && a.tipo_entidade === 'Sacado');
      todosSerasaSacados = todosDadosSerasa.filter(d => sacadoIds.includes(d.entidade_id) && d.tipo_entidade === 'Sacado');
    }

    // 4. Excluir tudo em cascata - ordem importa!
    console.log('🗑️ Excluindo dados em cascata...');
    
    // Primeiro: parcelas e interações (dependem de títulos)
    if (parcelasCedente.length > 0 || interacoes.length > 0) {
      await Promise.all([
        ...parcelasCedente.map(p => safeDelete(base44.entities.Parcela, p.id)),
        ...interacoes.map(i => safeDelete(base44.entities.Interacao, i.id)),
      ]);
      console.log('  ✅ Fase 1: Parcelas e interações excluídas');
    }
    
    // Segundo: títulos
    if (titulos.length > 0) {
      await Promise.all(titulos.map(t => safeDelete(base44.entities.Titulo, t.id)));
      console.log('  ✅ Fase 2: Títulos excluídos');
    }
    
    // Terceiro: dados relacionados aos sacados
    const dadosSacados = [...todasNotasSacados, ...todasTarefasSacados, ...todosArquivosSacados, ...todosSerasaSacados];
    if (dadosSacados.length > 0) {
      await Promise.all([
        ...todasNotasSacados.map(n => safeDelete(base44.entities.Nota, n.id)),
        ...todasTarefasSacados.map(t => safeDelete(base44.entities.Tarefa, t.id)),
        ...todosArquivosSacados.map(a => safeDelete(base44.entities.Arquivo, a.id)),
        ...todosSerasaSacados.map(d => safeDelete(base44.entities.DadosSerasa, d.id)),
      ]);
      console.log('  ✅ Fase 3: Dados dos sacados excluídos');
    }
    
    // Quarto: sacados
    if (sacados.length > 0) {
      await Promise.all(sacados.map(s => safeDelete(base44.entities.Sacado, s.id)));
      console.log('  ✅ Fase 4: Sacados excluídos');
    }
    
    // Quinto: dados do cedente
    const dadosCedente = [...alertas, ...notas, ...tarefas, ...visitas, ...oportunidades, ...arquivos, ...dadosSerasa];
    if (dadosCedente.length > 0) {
      await Promise.all([
        ...alertas.map(a => safeDelete(base44.entities.Alerta, a.id)),
        ...notas.map(n => safeDelete(base44.entities.Nota, n.id)),
        ...tarefas.map(t => safeDelete(base44.entities.Tarefa, t.id)),
        ...visitas.map(v => safeDelete(base44.entities.VisitaEmLoco, v.id)),
        ...oportunidades.map(o => safeDelete(base44.entities.Oportunidade, o.id)),
        ...arquivos.map(a => safeDelete(base44.entities.Arquivo, a.id)),
        ...dadosSerasa.map(d => safeDelete(base44.entities.DadosSerasa, d.id)),
      ]);
      console.log('  ✅ Fase 5: Dados do cedente excluídos');
    }

    // 5. Excluir o cedente
    await base44.entities.Cedente.delete(cedenteId);
    console.log('  ✅ Cedente excluído');
    
    console.log('═══════════════════════════════════════════════════');
    console.log('✅ EXCLUSÃO DO CEDENTE FINALIZADA');
    console.log('═══════════════════════════════════════════════════');
  } catch (error) {
    console.error('❌ ERRO na exclusão do cedente:', error);
    throw new Error(`Erro ao excluir cedente: ${error.message}`);
  }
};

/**
 * Exclui uma interação e recalcula métricas via engines
 */
export const excluirInteracaoComConsistencia = async (interacao, cedentes, sacados, todasInteracoes) => {
  // 1. Excluir a interação
  await base44.entities.Interacao.delete(interacao.id);

  // 2. Recalcular via engines
  if (interacao.sacado_id) {
    await base44.functions.invoke('metricsEngine', {
      evento: 'recalcular_manual',
      entidade_tipo: 'sacado',
      entidade_id: interacao.sacado_id
    });
    await base44.functions.invoke('healthEngine', {
      tipo: 'sacado',
      entidade_id: interacao.sacado_id
    });
  }

  if (interacao.cedente_id) {
    await base44.functions.invoke('metricsEngine', {
      evento: 'recalcular_manual',
      entidade_tipo: 'cedente',
      entidade_id: interacao.cedente_id
    });
    await base44.functions.invoke('healthEngine', {
      tipo: 'cedente',
      entidade_id: interacao.cedente_id
    });
  }
};

export default {
  excluirTituloComConsistencia,
  excluirSacadoComConsistencia,
  excluirCedenteComConsistencia,
  excluirInteracaoComConsistencia,
};