"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentOrg } from "@/lib/tenant";

export async function markAlertsReadAction() {
  const { orgId } = await getCurrentOrg();
  await db.alert.updateMany({ where: { orgId, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/dashboard");
}
