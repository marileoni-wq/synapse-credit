# ARQUIVOS DEPRECATED - NÃO USAR

Os seguintes arquivos foram substituídos pelos engines centralizados no backend e **NÃO DEVEM SER MAIS UTILIZADOS**:

## ❌ DELETAR EM BREVE

### `healthCalculator.js`
**Substituído por:** `functions/healthEngine.js`
**Motivo:** Cálculo de health agora é centralizado no backend com fórmula padronizada de mercado

### `bloqueioAutomatico.js`
**Substituído por:** `functions/creditRules.js` (função `enforce_blocks`)
**Motivo:** Regras de bloqueio agora são centralizadas e aplicadas via backend

### `recalcularStatus.js`
**Substituído por:** `functions/metricsEngine.js` (função `recalcularStatusTitulo`)
**Motivo:** Status de títulos calculado no backend com base em datas

### `recalcularValorAberto.js`
**Substituído por:** `functions/metricsEngine.js` (função `recalcularValorAbertoTitulo`)
**Motivo:** Valor em aberto calculado centralmente no backend

## ⚠️ MANTER MAS MIGRAR

### `consistenciaDados.js`
**Status:** Parcialmente substituído
**Ação:** Migrar chamadas para `metricsEngine` e deletar funções redundantes
**Funções a remover:**
- `recalcularMetricasSacado` → usar `metricsEngine` evento `titulo_alterado`
- `recalcularMetricasCedente` → incluído no fluxo do metricsEngine

## 📋 CHECKLIST DE MIGRAÇÃO

- [ ] Substituir todas as chamadas a `healthCalculator` por chamadas a `healthEngine`
- [ ] Substituir todas as chamadas a `bloqueioAutomatico` por `creditRules`
- [ ] Substituir todas as chamadas a `recalcularStatus` por `metricsEngine`
- [ ] Substituir todas as chamadas a `recalcularValorAberto` por `metricsEngine`
- [ ] Remover imports desses arquivos deprecated
- [ ] Deletar arquivos após migração completa

## ✅ USAR A PARTIR DE AGORA

Todas as operações de crédito devem usar os engines:

```javascript
// Health Score
await base44.functions.invoke('healthEngine', {
  tipo: 'sacado', // ou 'cedente' ou 'carteira'
  entidade_id: sacadoId
});

// Validação de Crédito
await base44.functions.invoke('creditRules', {
  action: 'validate_creation',
  data: { cedente_id, sacado_id, valor_nominal, ... }
});

// Recálculo de Métricas
await base44.functions.invoke('metricsEngine', {
  evento: 'titulo_alterado',
  entidade_id: tituloId
});
``