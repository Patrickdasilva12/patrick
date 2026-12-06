import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { addDays } from "@/lib/dates";
import { createProduct } from "./product.service";
import { registerEntry, registerExit } from "./stock.service";
import { runDailyJob } from "./daily-job.service";

const run = `${Date.now()}`;
const today = new Date("2026-12-06T00:00:00Z");
const iso = (n: number) => addDays(today, n).toISOString().slice(0, 10);
let orgId = "", leite = "", arroz = "";

beforeAll(async () => {
  orgId = (await db.organization.create({ data: { name: `DJ ${run}`, slug: `dj-${run}` } })).id;
  leite = (await createProduct(orgId, { name: "Leite", unit: "un", leadTimeDays: "5", minStock: "0", autoMinStock: "on" })).id;
  arroz = (await createProduct(orgId, { name: "Arroz", unit: "un", minStock: "50" })).id; // mínimo manual

  const past = addDays(today, -10);
  await registerEntry(orgId, null, { productId: leite, quantity: "100", expiresAt: iso(10), unitCost: "4" }, past);
  await registerEntry(orgId, null, { productId: leite, quantity: "6", expiresAt: iso(-1), unitCost: "4" }, past); // já vencido
  await registerEntry(orgId, null, { productId: arroz, quantity: "20" }, today);
  // 60 un vendidas nos últimos 30 dias => 2/dia
  await registerExit(orgId, null, { productId: leite, quantity: "60", kind: "OUT" }, today); // hoje: lote vencido fica fora
  // movimentações criadas "hoje" pelo relógio do banco; ajusta para dentro da janela
  await db.movement.updateMany({ where: { orgId, type: "OUT" }, data: { createdAt: addDays(today, -5) } });
});
afterAll(async () => {
  await db.organization.deleteMany({ where: { id: orgId } });
  await db.$disconnect();
});

describe.skipIf(!process.env.DATABASE_URL)("rotina diária", () => {
  it("baixa vencidos, gera alertas, recalcula mínimo e avisa estoque baixo", async () => {
    const r = await runDailyJob(orgId, today);
    expect(r.expiredLots).toBe(1);

    const loss = await db.movement.findFirstOrThrow({ where: { orgId, type: "LOSS" } });
    expect(Number(loss.quantity)).toBe(6);
    expect(loss.reason).toMatch(/automática/);

    // 2/dia × (5 + 3) = 16
    expect(Number((await db.product.findUniqueOrThrow({ where: { id: leite } })).minStock)).toBe(16);
    expect(r.minStockUpdated).toBe(1);

    const types = r.newAlerts.map((a) => a.type).sort();
    expect(types).toEqual(["EXPIRED", "EXPIRING", "LOW_STOCK"]); // leite 10 dias (faixa 15), arroz 20 <= 50
    expect(r.newAlerts.find((a) => a.type === "EXPIRING")?.dedupeKey).toMatch(/:15$/);
  });

  it("rodar de novo no mesmo dia não duplica nada", async () => {
    const again = await runDailyJob(orgId, today);
    expect(again.newAlerts).toHaveLength(0);
    expect(again.expiredLots).toBe(0);
    expect(await db.movement.count({ where: { orgId, type: "LOSS" } })).toBe(1);
  });

  it("dias depois o lote entra na próxima faixa e gera novo alerta", async () => {
    const r = await runDailyJob(orgId, addDays(today, 4)); // faltam 6 dias -> faixa 7
    expect(r.newAlerts.filter((a) => a.type === "EXPIRING").map((a) => a.dedupeKey.split(":").pop())).toEqual(["7"]);
  });
});
