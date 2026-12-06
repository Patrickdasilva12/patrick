import { describe, expect, it } from "vitest";
import { planFefo, sortFefo } from "./fefo";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const lots = [
  { id: "sem-validade", quantity: 100, expiresAt: null },
  { id: "vence-depois", quantity: 10, expiresAt: d("2027-03-01") },
  { id: "vence-antes", quantity: 5, expiresAt: d("2027-01-01") },
];

describe("FEFO", () => {
  it("ordena: vence antes primeiro, sem validade por último", () => {
    expect(sortFefo(lots).map((l) => l.id)).toEqual(["vence-antes", "vence-depois", "sem-validade"]);
  });

  it("empate de validade: entrada mais antiga primeiro", () => {
    const tie = [
      { id: "novo", quantity: 1, expiresAt: d("2027-01-01"), createdAt: d("2026-12-05") },
      { id: "velho", quantity: 1, expiresAt: d("2027-01-01"), createdAt: d("2026-12-01") },
    ];
    expect(sortFefo(tie)[0].id).toBe("velho");
  });

  it("consome vários lotes na ordem certa", () => {
    const { allocations, shortage } = planFefo(lots, 12);
    expect(allocations.map((a) => [a.lotId, a.take.toNumber(), a.remaining.toNumber()])).toEqual([
      ["vence-antes", 5, 0],
      ["vence-depois", 7, 3],
    ]);
    expect(shortage.toNumber()).toBe(0);
  });

  it("informa a falta quando não há saldo", () => {
    expect(planFefo(lots, 120).shortage.toNumber()).toBe(5);
  });

  it("não tem erro de arredondamento com decimais", () => {
    const { allocations } = planFefo([{ id: "a", quantity: "0.3", expiresAt: null }], "0.1");
    expect(allocations[0].remaining.toString()).toBe("0.2");
  });
});
