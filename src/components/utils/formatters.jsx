// Formatação de valores monetários (padrão Brasil)
export const formatarValor = (valor) => {
  if (valor === null || valor === undefined || valor === "") {
    return "R$ 0,00";
  }

  const num =
    typeof valor === "string"
      ? Number(valor.replace(/\./g, "").replace(",", "."))
      : valor;

  const safeNumber = Number.isFinite(num) ? num : 0;

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeNumber);
};

// Formatação de números sem moeda
export const formatarNumero = (valor, casasDecimais = 2) => {
  if (!valor && valor !== 0) return '0,00';
  const numero = typeof valor === 'string' ? parseFloat(valor) : valor;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais
  }).format(numero);
};

// Formatação de CNPJ
export const formatarCNPJ = (valor) => {
  if (!valor) return '';
  const numeros = valor.toString().replace(/\D/g, '');
  if (numeros.length <= 11) {
    return numeros.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  return numeros.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
};

// Limpar CNPJ para apenas números
export const limparCNPJ = (valor) => {
  return valor ? valor.replace(/\D/g, '') : '';
};

// Normalizar CNPJ (alias para limparCNPJ - mantém compatibilidade)
export const normalizarCNPJ = limparCNPJ;

// Formatação de telefone
export const formatarTelefone = (valor) => {
  if (!valor) return '';
  const numeros = valor.toString().replace(/\D/g, '');
  if (numeros.length <= 10) {
    return numeros.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  }
  return numeros.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
};

// Formatação de porcentagem
export const formatarPorcentagem = (valor, casasDecimais = 1) => {
  if (!valor && valor !== 0) return '0%';
  const numero = typeof valor === 'string' ? parseFloat(valor) : valor;
  return `${formatarNumero(numero, casasDecimais)}%`;
};

// Máscara de input para valores monetários
export const aplicarMascaraValor = (valor) => {
  if (!valor) return '';
  let numeros = String(valor).replace(/\D/g, '');
  if (!numeros) return '';
  
  const numero = parseFloat(numeros) / 100;
  return formatarNumero(numero, 2);
};

// Parse de valor formatado para número
export const parseValorBR = (valorFormatado) => {
  if (!valorFormatado) return 0;
  const limpo = String(valorFormatado)
    .replace(/[R$\s]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  return parseFloat(limpo) || 0;
};

// Validar CNPJ básico
export const validarCNPJ = (cnpj) => {
  const numeros = limparCNPJ(cnpj);
  return numeros.length === 11 || numeros.length === 14;
};

// Formatar data para exibição BR (sem problemas de fuso horário)
export const formatarDataBR = (data) => {
  if (!data) return '';
  // Se já tem T (datetime), extrair apenas a parte da data
  const dataStr = String(data).split('T')[0];
  const [ano, mes, dia] = dataStr.split('-').map(Number);
  if (!ano || !mes || !dia) return '';
  return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${ano}`;
};

// Formatar data e hora para exibição BR (horário local do Brasil)
export const formatarDataHoraBR = (dataStr) => {
  if (!dataStr) return '';
  // Se não tem T ou tem horário zerado, mostrar só a data
  if (!dataStr.includes('T') || dataStr.includes('T00:00:00')) {
    return formatarDataBR(dataStr);
  }
  // Tem horário real, converter para horário local e mostrar
  const d = new Date(dataStr);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo'
  }).replace(',', ' às');
};

// Formatar valor abreviado (1.5M, 250K)
export const formatarValorAbreviado = (valor) => {
  if (!valor && valor !== 0) return 'R$ 0';
  const numero = typeof valor === 'string' ? parseFloat(valor) : valor;
  
  if (numero >= 1000000) {
    return `R$ ${formatarNumero(numero / 1000000, 1)}M`;
  } else if (numero >= 1000) {
    return `R$ ${formatarNumero(numero / 1000, 1)}K`;
  }
  return formatarValor(numero);
};