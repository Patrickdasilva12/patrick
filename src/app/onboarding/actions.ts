"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser, ORG_COOKIE } from "@/lib/tenant";
import { organizationSchema, type FormState } from "@/lib/validators";
import { createOrganization, listMemberships } from "@/services/org.service";

const COOKIE_OPTS = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 365 };

export async function createOrgAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getSessionUser();
  const parsed = organizationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const org = await createOrganization(user.id, parsed.data);
  (await cookies()).set(ORG_COOKIE, org.id, COOKIE_OPTS);
  redirect("/dashboard");
}

export async function switchOrgAction(formData: FormData) {
  const user = await getSessionUser();
  const orgId = String(formData.get("orgId") ?? "");
  const memberships = await listMemberships(user.id);
  if (!memberships.some((m) => m.orgId === orgId)) return; // não é membro: ignora
  (await cookies()).set(ORG_COOKIE, orgId, COOKIE_OPTS);
  redirect("/dashboard");
}
