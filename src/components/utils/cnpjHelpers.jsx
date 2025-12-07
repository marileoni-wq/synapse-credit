/**
 * HELPERS DE CNPJ - Normalização e validação
 * Garante consistência no armazenamento e exibição de CNPJs
 */

/**
 * Normaliza CNPJ removendo caracteres não numéricos
 * Usar sempre antes de salvar no banco
 */
export function normalizarCNPJ(cnpj) {
    if (!cnpj) return '';
    return cnpj.replace(/\D/g, '');
}

/**
 * Formata CNPJ para exibição
 * XX.XXX.XXX/XXXX-XX
 */
export function formatarCNPJ(cnpj) {
    if (!cnpj) return '';
    
    const apenasNumeros = normalizarCNPJ(cnpj);
    
    if (apenasNumeros.length !== 14) {
        return cnpj; // Retorna original se não tiver 14 dígitos
    }
    
    return apenasNumeros.replace(
        /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
        '$1.$2.$3/$4-$5'
    );
}

/**
 * Valida formato de CNPJ (apenas estrutura, não dígitos verificadores)
 */
export function validarFormatoCNPJ(cnpj) {
    const apenasNumeros = normalizarCNPJ(cnpj);
    return apenasNumeros.length === 14;
}

/**
 * Valida CNPJ completo com dígitos verificadores
 */
export function validarCNPJ(cnpj) {
    const apenasNumeros = normalizarCNPJ(cnpj);
    
    if (apenasNumeros.length !== 14) return false;
    
    // Rejeita CNPJs com todos os dígitos iguais
    if (/^(\d)\1+$/.test(apenasNumeros)) return false;
    
    // Validação dos dígitos verificadores
    let tamanho = apenasNumeros.length - 2;
    let numeros = apenasNumeros.substring(0, tamanho);
    const digitos = apenasNumeros.substring(tamanho);
    let soma = 0;
    let pos = tamanho - 7;
    
    for (let i = tamanho; i >= 1; i--) {
        soma += numeros.charAt(tamanho - i) * pos--;
        if (pos < 2) pos = 9;
    }
    
    let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    if (resultado != digitos.charAt(0)) return false;
    
    tamanho = tamanho + 1;
    numeros = apenasNumeros.substring(0, tamanho);
    soma = 0;
    pos = tamanho - 7;
    
    for (let i = tamanho; i >= 1; i--) {
        soma += numeros.charAt(tamanho - i) * pos--;
        if (pos < 2) pos = 9;
    }
    
    resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    if (resultado != digitos.charAt(1)) return false;
    
    return true;
}

/**
 * Compara dois CNPJs (ignorando formatação)
 */
export function compararCNPJ(cnpj1, cnpj2) {
    return normalizarCNPJ(cnpj1) === normalizarCNPJ(cnpj2);
}