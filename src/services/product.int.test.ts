import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { archiveProduct, BarcodeInUseError, createProduct, getProduct, listProducts, NotFoundError, updateProduct } from "./product.service";

const run = `${Date.now()}`;
let orgA = "", orgB = "";

beforeAll(async () => {
  orgA = (await db.organization.create({ data: { name: `A ${run}`, slug: `a-${run}` } })).id;
  orgB = (await db.organization.create({ data: { name: `B ${run}`, slug: `b-${run}` } })).id;
});
afterAll(async () => {
  await db.organization.deleteMany({ where: { id: { in: [orgA, orgB] } } });
  await db.$disconnect();
});

describe.skipIf(!process.env.DATABASE_URL)("product.service", () => {
  it("cria, lista com estoque e bloqueia código de barras repetido na mesma empresa", async () => {
    const p = await createProduct(orgA, { name: "Leite", barcode: "789", unit: "un", minStock: "10", leadTimeDays: "3", newSupplierName: "Laticínio X" });
    await db.lot.createMany({ data: [
      { orgId: orgA, productId: p.id, quantity: 4, expiresAt: new Date("2030-01-10") },
      { orgId: orgA, productId: p.id, quantity: 2.5, expiresAt: new Date("2030-01-05") },
      { orgId: orgA, productId: p.id, quantity: 99, status: "EMPTY" },
    ] });

    const [item] = await listProducts(orgA);
    expect(item).toMatchObject({ name: "Leite", stock: 6.5, minStock: 10, belowMin: true });
    expect(item.nextExpiry?.toISOString().slice(0, 10)).toBe("2030-01-05");

    await expect(createProduct(orgA, { name: "Outro", barcode: "789", unit: "un" })).rejects.toBeInstanceOf(BarcodeInUseError);
    // outra empresa pode usar o mesmo código
    await expect(createProduct(orgB, { name: "Leite B", barcode: "789", unit: "un" })).resolves.toBeTruthy();

    const detail = await getProduct(orgA, p.id);
    expect(detail.lots.map((l) => l.quantity)).toEqual([2.5, 4]); // ordem FEFO
    expect(detail.supplier).toBe("Laticínio X");
  });

  it("não deixa uma empresa ler ou alterar produto da outra", async () => {
    const [pa] = await listProducts(orgA);
    await expect(getProduct(orgB, pa.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(updateProduct(orgB, pa.id, { name: "Hack", unit: "un" })).rejects.toBeInstanceOf(NotFoundError);
    await expect(archiveProduct(orgB, pa.id)).rejects.toBeInstanceOf(NotFoundError);
    expect(await listProducts(orgB, { q: "Leite" })).toHaveLength(1);
  });

  it("arquiva e libera o código de barras", async () => {
    const [pa] = await listProducts(orgA);
    await archiveProduct(orgA, pa.id);
    expect(await listProducts(orgA)).toHaveLength(0);
    await expect(createProduct(orgA, { name: "Leite novo", barcode: "789", unit: "un" })).resolves.toBeTruthy();
  });
});
