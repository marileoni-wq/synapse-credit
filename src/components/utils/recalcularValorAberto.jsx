// Função para recalcular valores em aberto baseado nos títulos
export function recalcularValoresAberto(entidades, titulos, tipoEntidade = 'sacado') {
  return entidades.map(entidade => {
    const campoId = tipoEntidade === 'sacado' ? 'sacado_id' : 'cedente_id';
    
    const titulosEntidade = titulos.filter(t => t[campoId] === entidade.id);
    
    const valorEmAberto = titulosEntidade
      .filter(t => ['Aberto', 'Em Atraso'].includes(t.status))
      .reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    return {
      ...entidade,
      valor_em_aberto: valorEmAberto
    };
  });
}