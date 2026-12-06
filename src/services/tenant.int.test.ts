// Teste de integração: precisa do Postgres rodando (DATABASE_URL no .env).
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { authenticate, EmailInUseError, registerUser } from "./auth.service";
import { createOrganization, listMemberships } from "./org.service";

const run = `${Date.now()}`;
const emails = [`ana-${run}@teste.com`, `bia-${run}@teste.com`];

afterAll(async () => {
  await db.organization.deleteMany({ where: { name: { endsWith: run } } });
  await db.user.deleteMany({ where: { email: { in: emails } } });
  await db.$disconnect();
});

describe.skipIf(!process.env.DATABASE_URL)("cadastro, empresa e isolamento multi-tenant", () => {
  it("cadastra, autentica e bloqueia e-mail repetido", async () => {
    const ana = await registerUser({ name: "Ana", email: emails[0], password: "segredo123", confirmPassword: "segredo123" });
    expect(ana.email).toBe(emails[0]);
    expect(await authenticate(emails[0], "segredo123")).toMatchObject({ id: ana.id });
    expect(await authenticate(emails[0], "errada")).toBeNull();
    await expect(registerUser({ name: "Ana 2", email: emails[0], password: "segredo123", confirmPassword: "segredo123" })).rejects.toBeInstanceOf(EmailInUseError);
  });

  it("cria empresa com dono, local padrão e slug único", async () => {
    const ana = await db.user.findUniqueOrThrow({ where: { email: emails[0] } });
    const a = await createOrganization(ana.id, { name: `Loja ${run}` });
    const b = await createOrganization(ana.id, { name: `Loja ${run}` });
    expect(b.slug).toBe(`${a.slug}-2`);

    const ms = await listMemberships(ana.id);
    expect(ms.map((m) => m.role)).toEqual(["OWNER", "OWNER"]);
    expect(await db.location.count({ where: { orgId: a.id } })).toBe(1);
  });

  it("uma empresa não enxerga os produtos da outra", async () => {
    const bia = await registerUser({ name: "Bia", email: emails[1], password: "segredo123", confirmPassword: "segredo123" });
    const orgBia = await createOrganization(bia.id, { name: `Mercado Bia ${run}` });
    const [orgAna] = await db.organization.findMany({ where: { name: `Loja ${run}` } });

    await db.product.create({ data: { orgId: orgAna.id, name: "Leite da Ana" } });
    await db.product.create({ data: { orgId: orgBia.id, name: "Pão da Bia" } });

    const daBia = await db.product.findMany({ where: { orgId: orgBia.id } });
    expect(daBia.map((p) => p.name)).toEqual(["Pão da Bia"]);
    expect(await listMemberships(bia.id)).toHaveLength(1);
  });
});
