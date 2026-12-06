import { db } from "@/lib/db";
import { addDays, daysUntil, expiryLevel, startOfMonthInTz, todayInTz, type ExpiryLevel } from "@/lib/dates";
import { toNumber } from "@/lib/format";
import { listProducts } from "./product.service";

export type LotRow = {
  id: string;
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitCost: number | null;
  expiresAt: Date | null;
  location: string | null;
  code: string | null;
};

export async function activeLots(orgId: string): Promise<LotRow[]> {
  const lots = await db.lot.findMany({
    where: { orgId, status: "ACTIVE", quantity: { gt: 0 }, product: { active: true } },
    include: { product: { select: { name: true, unit: true } }, location: { select: { name: true } } },
    orderBy: [{ expiresAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
  });
  return lots.map((l) => ({
    id: l.id, productId: l.productId, productName: l.product.name, unit: l.product.unit,
    quantity: toNumber(l.quantity), unitCost: l.unitCost === null ? null : toNumber(l.unitCost),
    expiresAt: l.expiresAt, location: l.location?.name ?? null, code: l.code,
  }));
}

export type WeekBucket = { start: Date; end: Date; lots: number; value: number };

/** Resumo puro (sem banco) — fácil de testar. */
export function summarizeLots(lots: LotRow[], today: Date, weeks = 8) {
  let expired = 0, within7 = 0, within15 = 0, within30 = 0;
  let stockValue = 0, expiredValue = 0;
  const buckets: WeekBucket[] = Array.from({ length: weeks }, (_, i) => ({
    start: addDays(today, i * 7), end: addDays(today, i * 7 + 6), lots: 0, value: 0,
  }));

  for (const l of lots) {
    const value = l.quantity * (l.unitCost ?? 0);
    stockValue += value;
    if (!l.expiresAt) continue;
    const d = daysUntil(l.expiresAt, today);
    if (d < 0) { expired++; expiredValue += value; continue; }
    if (d <= 7) within7++;
    if (d <= 15) within15++;
    if (d <= 30) within30++;
    const w = Math.floor(d / 7);
    if (w < weeks) { buckets[w].lots++; buckets[w].value += value; }
  }

  return { expired, expiredValue, within7, within15, within30, stockValue, buckets };
}

/** Agrupa os lotes nas faixas da linha do tempo de validades. */
export const TIMELINE_GROUPS: { level: ExpiryLevel; title: string; hint: string }[] = [
  { level: "expired", title: "Vencidos", hint: "Retire da venda e registre a perda" },
  { level: "critical", title: "Vencem em até 7 dias", hint: "Priorize a venda ou faça promoção" },
  { level: "warning", title: "Vencem em 8 a 15 dias", hint: "Fique de olho" },
  { level: "attention", title: "Vencem em 16 a 30 dias", hint: "Planeje a saída" },
  { level: "ok", title: "Mais de 30 dias", hint: "Tudo certo" },
  { level: "none", title: "Sem validade", hint: "Produtos que não vencem" },
];

export function groupByLevel(lots: LotRow[], today: Date) {
  const groups = new Map<ExpiryLevel, LotRow[]>(TIMELINE_GROUPS.map((g) => [g.level, []]));
  for (const l of lots) groups.get(expiryLevel(l.expiresAt, today))!.push(l);
  return groups;
}

export async function getDashboard(orgId: string, tz = "America/Sao_Paulo") {
  const today = todayInTz(tz);
  const [lots, products, losses, unreadAlerts] = await Promise.all([
    activeLots(orgId),
    listProducts(orgId),
    db.movement.findMany({
      where: { orgId, type: "LOSS", createdAt: { gte: startOfMonthInTz(tz) } },
      select: { quantity: true, unitCost: true, lot: { select: { unitCost: true } } },
    }),
    db.alert.findMany({ where: { orgId, readAt: null }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);

  const summary = summarizeLots(lots, today);
  const lossValue = losses.reduce((s, m) => s + toNumber(m.quantity) * toNumber(m.unitCost ?? m.lot?.unitCost ?? 0), 0);
  const belowMin = products.filter((p) => p.belowMin);
  const urgent = lots.filter((l) => l.expiresAt && daysUntil(l.expiresAt, today) <= 7).slice(0, 8);

  return { today, summary, lossValue, lossCount: losses.length, belowMin, urgent, unreadAlerts, productCount: products.length };
}
