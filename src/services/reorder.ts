// Regras de reposição (funções puras, sem banco).

export const CONSUMPTION_WINDOW_DAYS = 30;
export const SAFETY_DAYS = 3;
export const COVERAGE_DAYS = 30; // a compra sugerida cobre ~30 dias de consumo

const DISCRETE_UNITS = new Set(["un", "cx", "pct", "fd", "dz"]);

/** Arredonda para cima: unidades inteiras para "un/cx/..."; 3 casas para kg, L etc. */
export function roundUpQty(qty: number, unit: string): number {
  if (qty <= 0) return 0;
  if (DISCRETE_UNITS.has(unit)) return Math.ceil(qty - 1e-9);
  return Math.ceil(qty * 1000 - 1e-6) / 1000;
}

export function averageDaily(totalOut: number, windowDays = CONSUMPTION_WINDOW_DAYS) {
  return totalOut / windowDays;
}

/**
 * Estoque mínimo = consumo médio diário × (prazo do fornecedor + dias de segurança).
 * Ex.: vende 2/dia, fornecedor entrega em 5 dias -> mínimo 2 × (5 + 3) = 16.
 */
export function computeMinStock(totalOut30d: number, leadTimeDays: number, unit: string) {
  return roundUpQty(averageDaily(totalOut30d) * (leadTimeDays + SAFETY_DAYS), unit);
}

/**
 * Quanto comprar quando o estoque chega no mínimo: o suficiente para ~30 dias
 * de consumo, e nunca menos do que falta para voltar ao mínimo.
 */
export function suggestPurchase(opts: { stock: number; minStock: number; totalOut30d: number; unit: string }) {
  const { stock, minStock, totalOut30d, unit } = opts;
  if (minStock <= 0 || stock > minStock) return 0;
  const avg = averageDaily(totalOut30d);
  const forCoverage = avg * COVERAGE_DAYS + minStock - stock;
  const toMinimum = minStock - stock;
  return roundUpQty(Math.max(forCoverage, toMinimum, 0), unit);
}

/** Em que faixa de alerta o lote está: menor limite (dias) que ele já atingiu. */
export function alertThreshold(daysLeft: number, alertDays: number[]): number | null {
  const sorted = [...alertDays].filter((d) => d >= 0).sort((a, b) => a - b);
  return sorted.find((d) => daysLeft <= d) ?? null;
}
