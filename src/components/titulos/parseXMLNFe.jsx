// Parser para XML de NF-e (Nota Fiscal Eletrônica)
export async function parseXMLNFe(xmlString) {
  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, "text/xml");

    // Função auxiliar para extrair texto de um nó XML
    const getText = (tagName, parent = xmlDoc) => {
      const element = parent.getElementsByTagName(tagName)[0];
      return element?.textContent || '';
    };

    // Extrair informações do emitente (Cedente)
    const emit = xmlDoc.getElementsByTagName('emit')[0];
    const cedente = {
      cnpj: getText('CNPJ', emit),
      razao_social: getText('xNome', emit),
      nome_fantasia: getText('xFant', emit),
      logradouro: getText('xLgr', emit),
      numero: getText('nro', emit),
      complemento: getText('xCpl', emit),
      bairro: getText('xBairro', emit),
      cidade: getText('xMun', emit),
      uf: getText('UF', emit),
      cep: getText('CEP', emit),
    };

    // Extrair informações do destinatário (Sacado)
    const dest = xmlDoc.getElementsByTagName('dest')[0];
    const sacado = {
      cnpj: getText('CNPJ', dest) || getText('CPF', dest),
      razao_social: getText('xNome', dest),
      logradouro: getText('xLgr', dest),
      numero: getText('nro', dest),
      complemento: getText('xCpl', dest),
      bairro: getText('xBairro', dest),
      cidade: getText('xMun', dest),
      uf: getText('UF', dest),
      cep: getText('CEP', dest),
    };

    // Extrair informações da nota
    const ide = xmlDoc.getElementsByTagName('ide')[0];
    const nNF = getText('nNF', ide);
    const serie = getText('serie', ide);
    const dhEmi = getText('dhEmi', ide);
    const dataEmissao = dhEmi ? dhEmi.split('T')[0] : '';

    // Extrair valor total
    const total = xmlDoc.getElementsByTagName('ICMSTot')[0];
    const valorTotal = parseFloat(getText('vNF', total)) || 0;

    // Extrair duplicatas/parcelas
    const dups = xmlDoc.getElementsByTagName('dup');
    const parcelas = [];
    
    for (let i = 0; i < dups.length; i++) {
      const dup = dups[i];
      const nDup = getText('nDup', dup);
      const dVenc = getText('dVenc', dup);
      const vDup = getText('vDup', dup);
      
      parcelas.push({
        numero_parcela: nDup || (i + 1),
        data_vencimento: dVenc,
        valor: parseFloat(vDup) || 0,
      });
    }

    // Se não houver duplicatas, criar uma única "parcela" com o valor total
    if (parcelas.length === 0 && valorTotal > 0) {
      parcelas.push({
        numero_parcela: 1,
        data_vencimento: dataEmissao,
        valor: valorTotal,
      });
    }

    // Extrair itens principais (produtos/serviços)
    const prods = xmlDoc.getElementsByTagName('prod');
    const itens = [];
    
    for (let i = 0; i < Math.min(prods.length, 10); i++) {
      const prod = prods[i];
      const xProd = getText('xProd', prod);
      const qCom = getText('qCom', prod);
      const vUnCom = getText('vUnCom', prod);
      
      itens.push(`${xProd} (Qtd: ${qCom}, Valor unit: R$ ${parseFloat(vUnCom || 0).toFixed(2)})`);
    }

    // Extrair chave de acesso
    const infNFe = xmlDoc.getElementsByTagName('infNFe')[0];
    const chaveAcesso = infNFe?.getAttribute('Id')?.replace('NFe', '') || '';

    return {
      tipo: 'XML',
      status: 'OK',
      chave_acesso: chaveAcesso,
      numero_nf: nNF,
      serie_nf: serie,
      data_emissao: dataEmissao,
      cedente_cnpj: cedente.cnpj,
      cedente_nome: cedente.razao_social,
      cedente_dados: cedente,
      sacado_cnpj: sacado.cnpj,
      sacado_nome: sacado.razao_social,
      sacado_dados: sacado,
      valor_total: valorTotal,
      parcelas: parcelas,
      itens_principais: itens,
    };
  } catch (error) {
    console.error('Erro ao parsear XML:', error);
    return {
      tipo: 'XML',
      status: 'Erro',
      erro: error.message,
    };
  }
}