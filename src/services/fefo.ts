import { Prisma } from "@prisma/client";

type Decimalish = Prisma.Decimal | number | string;

export type FefoLot = { id: string; quantity: Decimalish; expiresAt: Date | null; createdAt?: Date };
export type FefoAllocation = { lotId: string; take: Prisma.Decimal; remaining: Prisma.Decimal; expiresAt: Date | null };

/** Ordem FEFO: vence primeiro sai primeiro; sem validade por último; empate = entrada mais antiga. */
export function sortFefo<T extends FefoLot>(lots: T[]): T[] {
  return [...lots].sort((a, b) => {
    const ea = a.expiresAt?.getTime() ?? Infinity;
    const eb = b.expiresAt?.getTime() ?? Infinity;
    if (ea !== eb) return ea - eb;
    return (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0);
  });
}

/**
 * Planeja de quais lotes sai a quantidade pedida (sem tocar no banco).
 * Usa Decimal para não ter erro de arredondamento (0,1 + 0,2).
 */
export function planFefo(lots: FefoLot[], quantity: Decimalish) {
  let missing = new Prisma.Decimal(quantity);
  const allocations: FefoAllocation[] = [];

  for (const lot of sortFefo(lots)) {
    if (missing.lte(0)) break;
    const available = new Prisma.Decimal(lot.quantity);
    if (available.lte(0)) continue;
    const take = Prisma.Decimal.min(available, missing);
    allocations.push({ lotId: lot.id, take, remaining: available.minus(take), expiresAt: lot.expiresAt });
    missing = missing.minus(take);
  }

  return { allocations, shortage: Prisma.Decimal.max(missing, 0) };
}
