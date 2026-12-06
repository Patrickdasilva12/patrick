"use server";

import { revalidatePath } from "next/cache";
import { getCurrentOrg } from "@/lib/tenant";
import { updateSupplierPhone } from "@/services/purchase.service";

export async function saveSupplierPhoneAction(supplierId: string, formData: FormData) {
  const { orgId } = await getCurrentOrg();
  await updateSupplierPhone(orgId, supplierId, String(formData.get("phone") ?? "").slice(0, 30));
  revalidatePath("/compras");
}
