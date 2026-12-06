import { describe, expect, it } from "vitest";
import { alertThreshold, computeMinStock, roundUpQty, suggestPurchase } from "./reorder";

describe("reposição", () => {
  it("arredonda para cima por tipo de unidade", () => {
    expect(roundUpQty(4.01, "un")).toBe(5);
    expect(roundUpQty(4, "un")).toBe(4);
    expect(roundUpQty(1.2341, "kg")).toBe(1.235);
    expect(roundUpQty(-1, "kg")).toBe(0);
  });

  it("estoque mínimo = média diária × (prazo + 3 dias)", () => {
    expect(computeMinStock(60, 5, "un")).toBe(16); // 2/dia × 8
    expect(computeMinStock(6, 3, "kg")).toBe(1.2); // 0,2/dia × 6
    expect(computeMinStock(0, 7, "un")).toBe(0);
  });

  it("sugere compra para ~30 dias quando atinge o mínimo", () => {
    expect(suggestPurchase({ stock: 10, minStock: 16, totalOut30d: 60, unit: "un" })).toBe(66); // 60 + 16 - 10
    expect(suggestPurchase({ stock: 20, minStock: 16, totalOut30d: 60, unit: "un" })).toBe(0); // acima do mínimo
    expect(suggestPurchase({ stock: 0, minStock: 5, totalOut30d: 0, unit: "un" })).toBe(5); // mínimo manual sem histórico
  });

  it("faixa de alerta de validade", () => {
    const days = [30, 15, 7, 1];
    expect(alertThreshold(40, days)).toBeNull();
    expect(alertThreshold(30, days)).toBe(30);
    expect(alertThreshold(10, days)).toBe(15);
    expect(alertThreshold(7, days)).toBe(7);
    expect(alertThreshold(0, days)).toBe(1);
  });
});
