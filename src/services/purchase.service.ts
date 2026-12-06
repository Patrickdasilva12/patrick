import { db } from "@/lib/db";
import { addDays, todayInTz } from "@/lib/dates";
import { toNumber } from "@/lib/format";
import { stockByProduct } from "./product.service";
import { CONSUMPTION_WINDOW_DAYS, suggestPurchase } from "./reorder";
import type { PurchaseItem } from "./purchase";

export type PurchaseGroup = {
  supplierId: string | null;
  supplier: string;
  phone: string | null;
  email: string | null;
  items: PurchaseItem[];
};

/** Produtos no mínimo ou abaixo dele, com quantidade sugerida, agrupados por fornecedor. */
export async function getPurchaseList(orgId: string, today = todayInTz()): Promise<PurchaseGroup[]> {
  const products = await db.product.findMany({
    where: { orgId, active: true, minStock: { gt: 0 } },
    include: { supplier: true },
    orderBy: { name: "asc" },
  });
  if (products.length === 0) return [];

  const ids = products.map((p) => p.id);
  const [stock, out, lastIn] = await Promise.all([
    stockByProduct(orgId, ids),
    db.movement.groupBy({
      by: ["productId"],
      where: { orgId, productId: { in: ids }, type: "OUT", createdAt: { gte: addDays(today, -CONSUMPTION_WINDOW_DAYS) } },
      _sum: { quantity: true },
    }),
    // último custo de entrada de cada produto (estimativa do valor do pedido)
    db.movement.findMany({
      where: { orgId, productId: { in: ids }, type: "IN", unitCost: { not: null } },
      orderBy: { createdAt: "desc" },
      distinct: ["productId"],
      select: { productId: true, unitCost: true },
    }),
  ]);
  const outBy = new Map(out.map((o) => [o.productId, toNumber(o._sum.quantity)]));
  const costBy = new Map(lastIn.map((m) => [m.productId, toNumber(m.unitCost)]));

  const groups = new Map<string, PurchaseGroup>();
  for (const p of products) {
    const qty = stock.get(p.id)?.stock ?? 0;
    const min = toNumber(p.minStock);
    const suggested = suggestPurchase({ stock: qty, minStock: min, totalOut30d: outBy.get(p.id) ?? 0, unit: p.unit });
    if (suggested <= 0) continue;

    const key = p.supplierId ?? "none";
    if (!groups.has(key)) {
      groups.set(key, {
        supplierId: p.supplierId, supplier: p.supplier?.name ?? "Sem fornecedor definido",
        phone: p.supplier?.phone ?? null, email: p.supplier?.email ?? null, items: [],
      });
    }
    groups.get(key)!.items.push({ productId: p.id, name: p.name, unit: p.unit, stock: qty, minStock: min, suggested, unitCost: costBy.get(p.id) ?? null });
  }

  // fornecedores com nome primeiro; "sem fornecedor" por último
  return [...groups.values()].sort((a, b) => (a.supplierId ? 0 : 1) - (b.supplierId ? 0 : 1) || a.supplier.localeCompare(b.supplier, "pt-BR"));
}

export async function updateSupplierPhone(orgId: string, supplierId: string, phone: string) {
  const { count } = await db.supplier.updateMany({ where: { id: supplierId, orgId }, data: { phone: phone.trim() || null } });
  return count > 0;
}
