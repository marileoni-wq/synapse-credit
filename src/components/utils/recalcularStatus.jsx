// Recalcula o status de um título ou parcela com base na data de vencimento atual
export const recalcularStatus = (item) => {
  // Se está pago, mantém como Pago
  if (item.data_pagamento || item.status === 'Pago') {
    return 'Pago';
  }

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  let dataVencimento;
  if (item.data_vencimento) {
    // Garante formato correto da data
    if (typeof item.data_vencimento === 'string') {
      dataVencimento = new Date(item.data_vencimento + 'T00:00:00');
    } else {
      dataVencimento = new Date(item.data_vencimento);
    }
    dataVencimento.setHours(0, 0, 0, 0);
  } else {
    // Se não tem data de vencimento, retorna o status original
    return item.status || 'Aberto';
  }

  // Se a data de vencimento é futura ou hoje, está Aberto
  if (dataVencimento >= hoje) {
    return 'Aberto';
  }

  // Calcular atraso em dias
  const diffTime = hoje - dataVencimento;
  const diasAtraso = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  // Se atraso < 1 dia → Vencido
  if (diasAtraso < 1) {
    return 'Vencido';
  }

  // Se atraso >= 2 dias → Em Atraso
  if (diasAtraso >= 2) {
    return 'Em Atraso';
  }

  // Default: Vencido (para caso de 1 dia de atraso)
  return 'Vencido';
};

// Recalcula o status de uma lista de itens
export const recalcularStatusLista = (items) => {
  if (!items || !Array.isArray(items)) return items;
  
  return items.map(item => ({
    ...item,
    status: recalcularStatus(item),
    statusOriginal: item.status // Preserva o status original do banco
  }));
};