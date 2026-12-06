"use server";

import { z, ZodError } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentOrg, requireRole } from "@/lib/tenant";
import type { FormState } from "@/lib/validators";
import { archiveProduct, BarcodeInUseError, createProduct, updateProduct } from "@/services/product.service";

function keep(formData: FormData) {
  return Object.fromEntries([...formData.entries()].map(([k, v]) => [k, String(v)]));
}

async function save(formData: FormData, id?: string): Promise<FormState> {
  const { orgId } = await getCurrentOrg();
  const raw = keep(formData);
  let productId = id;
  try {
    const p = id ? await updateProduct(orgId, id, raw) : await createProduct(orgId, raw);
    productId = p.id;
  } catch (e) {
    if (e instanceof ZodError) return { fieldErrors: z.flattenError(e).fieldErrors, values: raw };
    if (e instanceof BarcodeInUseError) return { fieldErrors: { barcode: [e.message] }, values: raw };
    throw e;
  }
  revalidatePath("/produtos");
  redirect(`/produtos/${productId}`);
}

export async function createProductAction(_prev: FormState, formData: FormData) {
  return save(formData);
}

export async function updateProductAction(id: string, _prev: FormState, formData: FormData) {
  return save(formData, id);
}

export async function archiveProductAction(id: string) {
  const { orgId } = await requireRole("OWNER", "MANAGER");
  await archiveProduct(orgId, id);
  revalidatePath("/produtos");
  redirect("/produtos");
}
