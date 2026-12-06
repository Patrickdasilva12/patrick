import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { groupByLevel, summarizeLots, type LotRow } from "./dashboard.service";

const today = new Date("2026-12-06T00:00:00Z");
const lot = (id: string, days: number | null, quantity = 10, unitCost: number | null = 2): LotRow => ({
  id, productId: "p", productName: "P", unit: "un", quantity, unitCost,
  expiresAt: days === null ? null : addDays(today, days), location: null, code: null,
});

describe("summarizeLots", () => {
  const lots = [lot("a", -3), lot("b", 0), lot("c", 7), lot("d", 10), lot("e", 25), lot("f", 60), lot("g", null, 5, null)];
  const s = summarizeLots(lots, today);

  it("conta vencidos e janelas acumuladas de 7/15/30 dias", () => {
    expect(s).toMatchObject({ expired: 1, within7: 2, within15: 3, within30: 4 });
  });
  it("calcula valor em estoque (lote sem custo vale 0) e valor vencido", () => {
    expect(s.stockValue).toBe(120);
    expect(s.expiredValue).toBe(20);
  });
  it("distribui por semana (semana 0 = hoje até +6)", () => {
    expect(s.buckets.map((b) => b.lots)).toEqual([1, 2, 0, 1, 0, 0, 0, 0]);
  });
  it("agrupa por faixa de cor", () => {
    const g = groupByLevel(lots, today);
    expect([...g.entries()].map(([k, v]) => [k, v.length])).toEqual([
      ["expired", 1], ["critical", 2], ["warning", 1], ["attention", 1], ["ok", 1], ["none", 1],
    ]);
  });
});
