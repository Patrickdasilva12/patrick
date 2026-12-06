import { Prisma, type MovementType } from "@prisma/client";
import { db } from "@/lib/db";
import { todayInTz } from "@/lib/dates";
import { formatQty, toNumber } from "@/lib/format";
import { entrySchema, exitSchema, type EntryInput, type ExitInput } from "@/lib/validators";
import { NotFoundError } from "./product.service";
import { planFefo } from "./fefo";

export class InsufficientStockError extends Error {
  constructor(public available: number, public expired: number, unit: string) {
    super(
      `Estoque insuficiente: disponível ${formatQty(available, unit)}` +
        (expired > 0 ? ` (há ${formatQty(expired, unit)} vencido, que não pode sair como venda/uso)` : ""),
    );
  }
}

export class ValidationError extends Error {
  constructor(public field: string, message: string) {
    super(message);
  }
}

async function getActiveProduct(tx: Prisma.TransactionClient, orgId: string, productId: string) {
  const product = await tx.product.findFirst({ where: { id: productId, orgId, active: true }, select: { id: true, name: true, unit: true } });
  if (!product) throw new NotFoundError("Produto");
  return product;
}

/** Entrada: cria um lote novo + movimentação IN, na mesma transação. */
export async function registerEntry(orgId: string, userId: string | null, input: EntryInput | Record<string, unknown>, today = todayInTz()) {
  const data = entrySchema.parse(input);
  if (data.expiresAt && data.expiresAt < today) throw new ValidationError("expiresAt", "Essa validade já passou. Confira a data.");

  return db.$transaction(async (tx) => {
    const product = await getActiveProduct(tx, orgId, data.productId);
    if (data.locationId) {
      const loc = await tx.location.findFirst({ where: { id: data.locationId, orgId }, select: { id: true } });
      if (!loc) throw new NotFoundError("Local");
    }

    const lot = await tx.lot.create({
      data: {
        orgId, productId: product.id, locationId: data.locationId ?? null, code: data.code ?? null,
        quantity: data.quantity, unitCost: data.unitCost ?? null, expiresAt: data.expiresAt ?? null,
      },
    });
    await tx.movement.create({
      data: {
        orgId, productId: product.id, lotId: lot.id, userId, type: "IN",
        quantity: data.quantity, unitCost: data.unitCost ?? null, reason: data.reason ?? "Entrada manual",
      },
    });

    return { product, lot: { id: lot.id, quantity: toNumber(lot.quantity), expiresAt: lot.expiresAt } };
  });
}

/**
 * Saída com FEFO: consome primeiro o lote que vence antes.
 * - Venda/uso (OUT) não pode usar lote vencido.
 * - Perda (LOSS) pode, e começa pelos vencidos.
 * Os lotes ficam travados (SELECT ... FOR UPDATE) durante a transação, para duas
 * saídas ao mesmo tempo não consumirem o mesmo saldo.
 */
export async function registerExit(orgId: string, userId: string | null, input: ExitInput | Record<string, unknown>, today = todayInTz()) {
  const data = exitSchema.parse(input);
  const type: MovementType = data.kind;

  return db.$transaction(async (tx) => {
    const product = await getActiveProduct(tx, orgId, data.productId);

    await tx.$queryRaw`SELECT id FROM "Lot" WHERE "orgId" = ${orgId} AND "productId" = ${product.id} AND status = 'ACTIVE' FOR UPDATE`;
    const lots = await tx.lot.findMany({
      where: { orgId, productId: product.id, status: "ACTIVE", quantity: { gt: 0 } },
      select: { id: true, quantity: true, expiresAt: true, createdAt: true },
    });

    const isExpired = (l: { expiresAt: Date | null }) => !!l.expiresAt && l.expiresAt < today;
    const usable = type === "OUT" ? lots.filter((l) => !isExpired(l)) : lots;
    const expiredQty = lots.filter(isExpired).reduce((s, l) => s + toNumber(l.quantity), 0);

    const plan = planFefo(usable, data.quantity);
    if (plan.shortage.gt(0)) {
      const available = usable.reduce((s, l) => s + toNumber(l.quantity), 0);
      throw new InsufficientStockError(available, type === "OUT" ? expiredQty : 0, product.unit);
    }

    const reason = data.reason ?? (type === "LOSS" ? "Perda/avaria" : "Saída");
    for (const a of plan.allocations) {
      await tx.lot.update({
        where: { id: a.lotId },
        data: { quantity: a.remaining, status: a.remaining.lte(0) ? "EMPTY" : "ACTIVE" },
      });
      await tx.movement.create({ data: { orgId, productId: product.id, lotId: a.lotId, userId, type, quantity: a.take, reason } });
    }

    return {
      product,
      allocations: plan.allocations.map((a) => ({ lotId: a.lotId, take: toNumber(a.take), expiresAt: a.expiresAt })),
    };
  });
}

export async function recentMovements(orgId: string, types: MovementType[], take = 10) {
  const rows = await db.movement.findMany({
    where: { orgId, type: { in: types } },
    orderBy: { createdAt: "desc" },
    take,
    include: { product: { select: { id: true, name: true, unit: true } }, lot: { select: { expiresAt: true } }, user: { select: { name: true } } },
  });
  return rows.map((m) => ({
    id: m.id, type: m.type, quantity: toNumber(m.quantity), reason: m.reason, createdAt: m.createdAt,
    product: m.product, expiresAt: m.lot?.expiresAt ?? null, user: m.user?.name ?? null,
  }));
}
