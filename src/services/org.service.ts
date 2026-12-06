import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { organizationSchema } from "@/lib/validators";

/** Cria a empresa, coloca o usuário como OWNER e cria um local de estoque padrão. */
export async function createOrganization(userId: string, input: { name: string }) {
  const { name } = organizationSchema.parse(input);
  const slug = await uniqueSlug(slugify(name));

  return db.$transaction(async (tx) => {
    const org = await tx.organization.create({ data: { name, slug } });
    await tx.membership.create({ data: { orgId: org.id, userId, role: "OWNER" } });
    await tx.location.create({ data: { orgId: org.id, name: "Estoque principal" } });
    return org;
  });
}

async function uniqueSlug(base: string) {
  let slug = base;
  for (let i = 2; await db.organization.findUnique({ where: { slug }, select: { id: true } }); i++) {
    slug = `${base}-${i}`;
  }
  return slug;
}

export function listMemberships(userId: string) {
  return db.membership.findMany({
    where: { userId },
    include: { org: { select: { id: true, name: true, slug: true, plan: true } } },
    orderBy: { createdAt: "asc" },
  });
}
