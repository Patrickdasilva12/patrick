import type { Alert, AlertType } from "@prisma/client";
import { db } from "@/lib/db";
import { addDays, daysUntil, formatDateBR, todayInTz } from "@/lib/dates";
import { formatQty, toNumber } from "@/lib/format";
import { stockByProduct } from "./product.service";
import { alertThreshold, computeMinStock, CONSUMPTION_WINDOW_DAYS } from "./reorder";

export type DailyResult = {
  orgId: string;
  expiredLots: number;
  minStockUpdated: number;
  newAlerts: Alert[];
};

/** Início da semana (segunda) — usado para não repetir alerta de estoque baixo todo dia. */
function weekKey(today: Date) {
  const dow = (today.getUTCDay() + 6) % 7;
  return addDays(today, -dow).toISOString().slice(0, 10);
}

/** Cria só os alertas que ainda não existem (dedupeKey único por empresa). */
async function createNewAlerts(orgId: string, candidates: { type: AlertType; message: string; refId: string; dedupeKey: string }[]) {
  if (candidates.length === 0) return [];
  const existing = await db.alert.findMany({
    where: { orgId, dedupeKey: { in: candidates.map((c) => c.dedupeKey) } },
    select: { dedupeKey: true },
  });
  const seen = new Set(existing.map((e) => e.dedupeKey));
  const fresh = candidates.filter((c) => !seen.has(c.dedupeKey));
  if (fresh.length === 0) return [];
  await db.alert.createMany({ data: fresh.map((c) => ({ ...c, orgId })), skipDuplicates: true });
  return db.alert.findMany({ where: { orgId, dedupeKey: { in: fresh.map((c) => c.dedupeKey) } }, orderBy: { createdAt: "asc" } });
}

/**
 * Rotina diária de UMA empresa:
 * 1. Lotes vencidos -> status EXPIRED + movimentação LOSS (baixa automática como perda)
 * 2. Alertas de validade nas faixas configuradas (ex.: 30, 15, 7, 1 dia)
 * 3. Recalcula o estoque mínimo dos produtos com cálculo automático
 * 4. Alerta de estoque baixo
 * Pode rodar mais de uma vez no mesmo dia sem duplicar nada.
 */
export async function runDailyJob(orgId: string, today?: Date): Promise<DailyResult> {
  const org = await db.organization.findUniqueOrThrow({ where: { id: orgId }, select: { alertDays: true, timezone: true } });
  today ??= todayInTz(org.timezone);
  const candidates: Parameters<typeof createNewAlerts>[1] = [];

  // 1. Vencidos
  const expired = await db.lot.findMany({
    where: { orgId, status: "ACTIVE", expiresAt: { lt: today }, quantity: { gt: 0 } },
    include: { product: { select: { name: true, unit: true } } },
  });
  for (const lot of expired) {
    // updateMany condicional: se outra execução já baixou o lote, não duplica a perda
    const done = await db.$transaction(async (tx) => {
      const { count } = await tx.lot.updateMany({ where: { id: lot.id, status: "ACTIVE" }, data: { status: "EXPIRED" } });
      if (count === 0) return false;
      await tx.movement.create({
        data: { orgId, productId: lot.productId, lotId: lot.id, type: "LOSS", quantity: lot.quantity, unitCost: lot.unitCost, reason: "Vencido (baixa automática)" },
      });
      return true;
    });
    if (done) {
      candidates.push({
        type: "EXPIRED", refId: lot.productId, dedupeKey: `EXPIRED:${lot.id}`,
        message: `${lot.product.name}: ${formatQty(lot.quantity, lot.product.unit)} venceram em ${formatDateBR(lot.expiresAt)} e foram baixados como perda.`,
      });
    }
  }

  // 2. Vencendo
  const maxDays = Math.max(0, ...org.alertDays);
  const expiring = await db.lot.findMany({
    where: { orgId, status: "ACTIVE", quantity: { gt: 0 }, expiresAt: { gte: today, lte: addDays(today, maxDays) }, product: { active: true } },
    include: { product: { select: { name: true, unit: true } } },
  });
  for (const lot of expiring) {
    const left = daysUntil(lot.expiresAt!, today);
    const threshold = alertThreshold(left, org.alertDays);
    if (threshold === null) continue;
    const when = left === 0 ? "vence hoje" : left === 1 ? "vence amanhã" : `vence em ${left} dias`;
    candidates.push({
      type: "EXPIRING", refId: lot.productId, dedupeKey: `EXPIRING:${lot.id}:${threshold}`,
      message: `${lot.product.name}: ${formatQty(lot.quantity, lot.product.unit)} ${when} (${formatDateBR(lot.expiresAt)}).`,
    });
  }

  // 3. Estoque mínimo automático (consumo = saídas de venda/uso dos últimos 30 dias; perdas não contam)
  const products = await db.product.findMany({ where: { orgId, active: true }, select: { id: true, name: true, unit: true, minStock: true, autoMinStock: true, leadTimeDays: true } });
  const out = await db.movement.groupBy({
    by: ["productId"],
    where: { orgId, type: "OUT", createdAt: { gte: addDays(today, -CONSUMPTION_WINDOW_DAYS) } },
    _sum: { quantity: true },
  });
  const outByProduct = new Map(out.map((o) => [o.productId, toNumber(o._sum.quantity)]));
  let minStockUpdated = 0;
  const minById = new Map<string, number>();
  for (const p of products) {
    let min = toNumber(p.minStock);
    if (p.autoMinStock) {
      const total = outByProduct.get(p.id) ?? 0;
      // sem histórico de saída, mantém o mínimo informado à mão
      if (total > 0) {
        const next = computeMinStock(total, p.leadTimeDays, p.unit);
        if (next !== min) {
          await db.product.update({ where: { id: p.id }, data: { minStock: next } });
          minStockUpdated++;
          min = next;
        }
      }
    }
    minById.set(p.id, min);
  }

  // 4. Estoque baixo
  const stock = await stockByProduct(orgId);
  const week = weekKey(today);
  for (const p of products) {
    const min = minById.get(p.id) ?? 0;
    const qty = stock.get(p.id)?.stock ?? 0;
    if (min > 0 && qty <= min) {
      candidates.push({
        type: "LOW_STOCK", refId: p.id, dedupeKey: `LOW_STOCK:${p.id}:${week}`,
        message: `${p.name}: estoque ${formatQty(qty, p.unit)} (mínimo ${formatQty(min, p.unit)}). Entrou na lista de compras.`,
      });
    }
  }

  const newAlerts = await createNewAlerts(orgId, candidates);
  return { orgId, expiredLots: candidates.filter((c) => c.type === "EXPIRED").length, minStockUpdated, newAlerts };
}
