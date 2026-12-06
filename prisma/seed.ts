// Dados de demonstração: npm run db:seed
import { PrismaClient, Prisma } from "@prisma/client";
import { addDays, todayInTz } from "../src/lib/dates";
import { hashPassword } from "../src/lib/password";

const db = new PrismaClient();
const D = (n: number | string) => new Prisma.Decimal(n);

async function main() {
  const today = todayInTz();

  await db.organization.deleteMany({ where: { slug: "mercadinho-demo" } });

  const org = await db.organization.create({
    data: { name: "Mercadinho Demo", slug: "mercadinho-demo" },
  });

  const user = await db.user.upsert({
    where: { email: "demo@estoquevivo.com" },
    update: { passwordHash: await hashPassword("demo12345") },
    create: { email: "demo@estoquevivo.com", name: "Usuário Demo", passwordHash: await hashPassword("demo12345") },
  });
  await db.membership.create({ data: { orgId: org.id, userId: user.id, role: "OWNER" } });

  const [prateleira, camara] = await Promise.all([
    db.location.create({ data: { orgId: org.id, name: "Prateleira" } }),
    db.location.create({ data: { orgId: org.id, name: "Câmara fria" } }),
  ]);
  const laticinios = await db.supplier.create({
    data: { orgId: org.id, name: "Laticínios Bom Leite", phone: "11999990000" },
  });

  // [nome, barcode, categoria, unidade, leadTime, lotes: [qtd, custo, dias p/ vencer, local]]
  const catalog: Array<[string, string, string, string, number, Array<[number, number, number | null, string]>]> = [
    ["Leite integral 1L", "7891000100103", "Laticínios", "un", 3, [[24, 4.5, 5, camara.id], [48, 4.4, 20, camara.id]]],
    ["Iogurte natural 170g", "7891000200204", "Laticínios", "un", 3, [[12, 2.1, -2, camara.id], [30, 2.0, 12, camara.id]]],
    ["Queijo mussarela kg", "2000000000015", "Laticínios", "kg", 5, [[3.5, 38, 9, camara.id]]],
    ["Arroz branco 5kg", "7896006700014", "Mercearia", "un", 10, [[40, 22, 240, prateleira.id]]],
    ["Feijão carioca 1kg", "7896006700021", "Mercearia", "un", 10, [[6, 7.9, 150, prateleira.id]]],
    ["Pão de forma 500g", "7891000300305", "Padaria", "un", 2, [[15, 6.5, 1, prateleira.id], [20, 6.5, 6, prateleira.id]]],
    ["Detergente 500ml", "7891000400406", "Limpeza", "un", 7, [[60, 1.9, null, prateleira.id]]],
  ];

  for (const [name, barcode, category, unit, leadTimeDays, lots] of catalog) {
    const product = await db.product.create({
      data: {
        orgId: org.id, name, barcode, category, unit, leadTimeDays,
        minStock: D(5),
        supplierId: category === "Laticínios" ? laticinios.id : null,
      },
    });

    for (const [qty, cost, days, locationId] of lots) {
      const lot = await db.lot.create({
        data: {
          orgId: org.id, productId: product.id, locationId,
          quantity: D(qty), unitCost: D(cost),
          expiresAt: days === null ? null : addDays(today, days),
        },
      });
      await db.movement.create({
        data: { orgId: org.id, productId: product.id, lotId: lot.id, userId: user.id, type: "IN", quantity: D(qty), unitCost: D(cost), reason: "Carga inicial (seed)" },
      });
    }

    // Histórico de saídas dos últimos 30 dias (base para o estoque mínimo automático)
    for (let i = 1; i <= 30; i += 2) {
      await db.movement.create({
        data: {
          orgId: org.id, productId: product.id, userId: user.id, type: "OUT",
          quantity: D(unit === "kg" ? 0.4 : 2), reason: "Venda (histórico seed)",
          createdAt: new Date(addDays(today, -i).getTime() + 15 * 3600_000), // 12h em Brasília
        },
      });
    }
  }

  const counts = await Promise.all([
    db.product.count({ where: { orgId: org.id } }),
    db.lot.count({ where: { orgId: org.id } }),
    db.movement.count({ where: { orgId: org.id } }),
  ]);
  console.log(`✔ Seed ok: org "${org.name}", ${counts[0]} produtos, ${counts[1]} lotes, ${counts[2]} movimentações`);
  console.log("  Login demo: demo@estoquevivo.com / demo12345");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
