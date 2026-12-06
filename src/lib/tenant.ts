import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { listMemberships } from "@/services/org.service";

/**
 * Multi-tenant: TODA leitura/escrita de dados de negócio deve usar o `orgId`
 * retornado por getCurrentOrg(). Os services recebem `orgId` como 1º parâmetro
 * e sempre filtram por ele — nunca confie em orgId vindo do formulário.
 */

export const ORG_COOKIE = "ev_org";

export class ForbiddenError extends Error {
  constructor(message = "Você não tem permissão para esta ação") {
    super(message);
  }
}

/** Usuário logado (ou redireciona para /login). Cacheado por requisição. */
export const getSessionUser = cache(async () => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) redirect("/login");
  const user = await db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, image: true } });
  if (!user) redirect("/login");
  return user;
});

/** Empresa ativa do usuário (ou redireciona para /onboarding se não tiver nenhuma). */
export const getCurrentOrg = cache(async () => {
  const user = await getSessionUser();
  const memberships = await listMemberships(user.id);
  if (memberships.length === 0) redirect("/onboarding");

  const wanted = (await cookies()).get(ORG_COOKIE)?.value;
  const active = memberships.find((m) => m.orgId === wanted) ?? memberships[0];

  return {
    orgId: active.orgId,
    org: active.org,
    role: active.role,
    user,
    memberships,
  };
});

export type TenantContext = Awaited<ReturnType<typeof getCurrentOrg>>;

/** Garante que o usuário tem um dos papéis exigidos na empresa ativa. */
export async function requireRole(...roles: Role[]) {
  const ctx = await getCurrentOrg();
  if (!roles.includes(ctx.role)) throw new ForbiddenError();
  return ctx;
}

export const ROLE_LABEL: Record<Role, string> = {
  OWNER: "Dono",
  MANAGER: "Gerente",
  OPERATOR: "Operador",
};
