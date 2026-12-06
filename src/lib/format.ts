// Formatação pt-BR para quantidades e dinheiro

export function toNumber(v: unknown): number {
  if (v === null || v === undefined || v === "") return 0;
  return typeof v === "number" ? v : Number(String(v));
}

export function formatQty(v: unknown, unit?: string | null): string {
  const n = toNumber(v);
  const txt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(n);
  return unit ? `${txt} ${unit}` : txt;
}

export function formatMoney(v: unknown): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(toNumber(v));
}

/** Aceita "1,5", "1.5", "1.234,56" vindos de formulário. */
export function parseDecimalInput(v: unknown): number | undefined {
  if (v === null || v === undefined) return undefined;
  let s = String(v).trim();
  if (s === "") return undefined;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
