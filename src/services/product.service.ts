import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { toNumber } from "@/lib/format";
import { productSchema, type ProductInput } from "@/lib/validators";

/** Todas as funções recebem orgId e filtram por ele (multi-tenant). */

export class BarcodeInUseError extends Error {
  constructor() {
    super("Já existe um produto com este código de barras");
  }
}

export class NotFoundError extends Error {
  constructor(what = "Registro") {
    super(`${what} não encontrado`);
  }
}

export type ProductListItem = {
  id: string;
  name: string;
  barcode: string | null;
  category: string | null;
  unit: string;
  minStock: number;
  stock: number;
  nextExpiry: Date | null;
  belowMin: boolean;
};

/** Estoque atual (soma dos lotes ativos) e próxima validade por produto. */
export async function stockByProduct(orgId: string, productIds?: string[]) {
  const rows = await db.lot.groupBy({
    by: ["productId"],
    where: { orgId, status: "ACTIVE", ...(productIds ? { productId: { in: productIds } } : {}) },
    _sum: { quantity: true },
    _min: { expiresAt: true },
  });
  return new Map(rows.map((r) => [r.productId, { stock: toNumber(r._sum.quantity), nextExpiry: r._min.expiresAt }]));
}

export async function listProducts(orgId: string, opts: { q?: string; category?: string } = {}): Promise<ProductListItem[]> {
  const q = opts.q?.trim();
  const products = await db.product.findMany({
    where: {
      orgId,
      active: true,
      ...(opts.category ? { category: opts.category } : {}),
      ...(q
        ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { barcode: q }, { category: { contains: q, mode: "insensitive" } }] }
        : {}),
    },
    orderBy: { name: "asc" },
    take: 500,
  });
  const stock = await stockByProduct(orgId, products.map((p) => p.id));

  return products.map((p) => {
    const s = stock.get(p.id);
    const qty = s?.stock ?? 0;
    const min = toNumber(p.minStock);
    return {
      id: p.id, name: p.name, barcode: p.barcode, category: p.category, unit: p.unit,
      minStock: min, stock: qty, nextExpiry: s?.nextExpiry ?? null, belowMin: min > 0 && qty <= min,
    };
  });
}

export async function getProduct(orgId: string, id: string) {
  const product = await db.product.findFirst({
    where: { id, orgId },
    include: {
      supplier: true,
      lots: { where: { status: "ACTIVE" }, orderBy: [{ expiresAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }], include: { location: true } },
      movements: { orderBy: { createdAt: "desc" }, take: 15, include: { user: { select: { name: true } } } },
    },
  });
  if (!product) throw new NotFoundError("Produto");

  const lots = product.lots.map((l) => ({
    id: l.id, code: l.code, quantity: toNumber(l.quantity), unitCost: l.unitCost === null ? null : toNumber(l.unitCost),
    expiresAt: l.expiresAt, location: l.location?.name ?? null, createdAt: l.createdAt,
  }));
  const stock = lots.reduce((s, l) => s + l.quantity, 0);
  const value = lots.reduce((s, l) => s + l.quantity * (l.unitCost ?? 0), 0);

  return {
    id: product.id, name: product.name, barcode: product.barcode, category: product.category, unit: product.unit,
    minStock: toNumber(product.minStock), autoMinStock: product.autoMinStock, leadTimeDays: product.leadTimeDays,
    supplierId: product.supplierId, supplier: product.supplier?.name ?? null, active: product.active,
    stock, value, lots,
    movements: product.movements.map((m) => ({
      id: m.id, type: m.type, quantity: toNumber(m.quantity), reason: m.reason, createdAt: m.createdAt, user: m.user?.name ?? null,
    })),
  };
}

export function findProductByBarcode(orgId: string, barcode: string) {
  return db.product.findFirst({ where: { orgId, barcode: barcode.trim(), active: true }, select: { id: true, name: true, unit: true } });
}

/** Opções para selects (produto, fornecedor, local, categorias). */
export async function productFormOptions(orgId: string) {
  const [suppliers, locations, categories] = await Promise.all([
    db.supplier.findMany({ where: { orgId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.location.findMany({ where: { orgId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.product.findMany({ where: { orgId, category: { not: null } }, distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } }),
  ]);
  return { suppliers, locations, categories: categories.map((c) => c.category!) };
}

export async function listProductOptions(orgId: string) {
  return db.product.findMany({ where: { orgId, active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, unit: true, barcode: true } });
}

async function resolveSupplier(tx: Prisma.TransactionClient, orgId: string, data: ProductInput) {
  if (data.newSupplierName) {
    const s = await tx.supplier.create({ data: { orgId, name: data.newSupplierName } });
    return s.id;
  }
  if (data.supplierId) {
    // garante que o fornecedor é da mesma empresa
    const s = await tx.supplier.findFirst({ where: { id: data.supplierId, orgId }, select: { id: true } });
    if (!s) throw new NotFoundError("Fornecedor");
    return s.id;
  }
  return null;
}

function mapUniqueError(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new BarcodeInUseError();
  throw e;
}

export async function createProduct(orgId: string, input: unknown) {
  const data = productSchema.parse(input);
  try {
    return await db.$transaction(async (tx) => {
      const supplierId = await resolveSupplier(tx, orgId, data);
      return tx.product.create({
        data: {
          orgId, name: data.name, barcode: data.barcode ?? null, category: data.category ?? null, unit: data.unit,
          minStock: data.minStock, autoMinStock: data.autoMinStock, leadTimeDays: data.leadTimeDays, supplierId,
        },
      });
    });
  } catch (e) {
    mapUniqueError(e);
  }
}

export async function updateProduct(orgId: string, id: string, input: unknown) {
  const data = productSchema.parse(input);
  try {
    return await db.$transaction(async (tx) => {
      const exists = await tx.product.findFirst({ where: { id, orgId }, select: { id: true } });
      if (!exists) throw new NotFoundError("Produto");
      const supplierId = await resolveSupplier(tx, orgId, data);
      return tx.product.update({
        where: { id },
        data: {
          name: data.name, barcode: data.barcode ?? null, category: data.category ?? null, unit: data.unit,
          minStock: data.minStock, autoMinStock: data.autoMinStock, leadTimeDays: data.leadTimeDays, supplierId,
        },
      });
    });
  } catch (e) {
    mapUniqueError(e);
  }
}

/** "Excluir" = arquivar, para manter o histórico de movimentações. Libera o código de barras. */
export async function archiveProduct(orgId: string, id: string) {
  const { count } = await db.product.updateMany({ where: { id, orgId }, data: { active: false, barcode: null } });
  if (count === 0) throw new NotFoundError("Produto");
}
