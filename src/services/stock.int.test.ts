import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { addDays } from "@/lib/dates";
import { createProduct, NotFoundError } from "./product.service";
import { InsufficientStockError, registerEntry, registerExit, ValidationError } from "./stock.service";

const run = `${Date.now()}`;
const today = new Date("2026-12-06T00:00:00Z");
const iso = (n: number) => addDays(today, n).toISOString().slice(0, 10);
let orgA = "", orgB = "", productId = "";

beforeAll(async () => {
  orgA = (await db.organization.create({ data: { name: `SA ${run}`, slug: `sa-${run}` } })).id;
  orgB = (await db.organization.create({ data: { name: `SB ${run}`, slug: `sb-${run}` } })).id;
  productId = (await createProduct(orgA, { name: "Iogurte", unit: "un" })).id;
});
afterAll(async () => {
  await db.organization.deleteMany({ where: { id: { in: [orgA, orgB] } } });
  await db.$disconnect();
});

describe.skipIf(!process.env.DATABASE_URL)("stock.service", () => {
  it("entrada cria lote e movimentação; recusa validade no passado", async () => {
    await registerEntry(orgA, null, { productId, quantity: "10", expiresAt: iso(20), unitCost: "2,50" }, today);
    await registerEntry(orgA, null, { productId, quantity: "5", expiresAt: iso(3) }, today);
    await registerEntry(orgA, null, { productId, quantity: "8" }, today); // sem validade
    await expect(registerEntry(orgA, null, { productId, quantity: "1", expiresAt: iso(-1) }, today)).rejects.toBeInstanceOf(ValidationError);
    expect(await db.movement.count({ where: { orgId: orgA, type: "IN" } })).toBe(3);
  });

  it("saída usa FEFO e marca lote zerado como EMPTY", async () => {
    const r = await registerExit(orgA, null, { productId, quantity: "7", kind: "OUT" }, today);
    expect(r.allocations.map((a) => [a.expiresAt?.toISOString().slice(0, 10) ?? null, a.take])).toEqual([[iso(3), 5], [iso(20), 2]]);
    const lots = await db.lot.findMany({ where: { productId }, orderBy: { expiresAt: { sort: "asc", nulls: "last" } } });
    expect(lots.map((l) => [l.status, Number(l.quantity)])).toEqual([["EMPTY", 0], ["ACTIVE", 8], ["ACTIVE", 8]]);
  });

  it("bloqueia saída maior que o estoque sem alterar nada", async () => {
    await expect(registerExit(orgA, null, { productId, quantity: "17", kind: "OUT" }, today)).rejects.toBeInstanceOf(InsufficientStockError);
    expect(await db.movement.count({ where: { orgId: orgA, type: "OUT" } })).toBe(2);
  });

  it("venda não usa lote vencido; perda usa", async () => {
    const later = addDays(today, 25); // lote de 20 dias já venceu
    await expect(registerExit(orgA, null, { productId, quantity: "10", kind: "OUT" }, later)).rejects.toThrow(/vencido/);
    const loss = await registerExit(orgA, null, { productId, quantity: "8", kind: "LOSS", reason: "Venceu" }, later);
    expect(loss.allocations[0].expiresAt?.toISOString().slice(0, 10)).toBe(iso(20));
  });

  it("saídas simultâneas não deixam o estoque negativo", async () => {
    const p2 = (await createProduct(orgA, { name: "Pão", unit: "un" })).id;
    await registerEntry(orgA, null, { productId: p2, quantity: "10" }, today);
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => registerExit(orgA, null, { productId: p2, quantity: "3", kind: "OUT" }, today)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    const lot = await db.lot.findFirstOrThrow({ where: { productId: p2 } });
    expect(Number(lot.quantity)).toBe(1);
  });

  it("outra empresa não movimenta este produto", async () => {
    await expect(registerEntry(orgB, null, { productId, quantity: "1" }, today)).rejects.toBeInstanceOf(NotFoundError);
    await expect(registerExit(orgB, null, { productId, quantity: "1" }, today)).rejects.toBeInstanceOf(NotFoundError);
  });
});
