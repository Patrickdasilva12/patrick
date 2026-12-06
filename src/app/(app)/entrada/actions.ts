"use server";

import { z, ZodError } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentOrg } from "@/lib/tenant";
import { formatDateBR } from "@/lib/dates";
import { formatQty } from "@/lib/format";
import { NotFoundError } from "@/services/product.service";
import { InsufficientStockError, registerEntry, registerExit, ValidationError } from "@/services/stock.service";

export type MoveState = {
  ok?: string;
  details?: string[];
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
  key?: number; // muda a cada sucesso para limpar o formulário
};

const raw = (fd: FormData) => Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)]));

function handle(e: unknown, values: Record<string, string>): MoveState {
  if (e instanceof ZodError) return { fieldErrors: z.flattenError(e).fieldErrors, values };
  if (e instanceof ValidationError) return { fieldErrors: { [e.field]: [e.message] }, values };
  if (e instanceof InsufficientStockError) return { fieldErrors: { quantity: [e.message] }, values };
  if (e instanceof NotFoundError) return { error: e.message, values };
  throw e;
}

function refresh(productId: string) {
  revalidatePath("/entrada");
  revalidatePath("/saida");
  revalidatePath("/produtos");
  revalidatePath(`/produtos/${productId}`);
  revalidatePath("/dashboard");
}

export async function entryAction(_prev: MoveState, fd: FormData): Promise<MoveState> {
  const { orgId, user } = await getCurrentOrg();
  const values = raw(fd);
  try {
    const r = await registerEntry(orgId, user.id, values);
    refresh(r.product.id);
    const validade = r.lot.expiresAt ? `validade ${formatDateBR(r.lot.expiresAt)}` : "sem validade";
    return { ok: `Entrada registrada: ${formatQty(r.lot.quantity, r.product.unit)} de ${r.product.name} (${validade}).`, key: Date.now() };
  } catch (e) {
    return handle(e, values);
  }
}

export async function exitAction(_prev: MoveState, fd: FormData): Promise<MoveState> {
  const { orgId, user } = await getCurrentOrg();
  const values = raw(fd);
  try {
    const r = await registerExit(orgId, user.id, values);
    refresh(r.product.id);
    const total = r.allocations.reduce((s, a) => s + a.take, 0);
    return {
      ok: `${values.kind === "LOSS" ? "Perda" : "Saída"} registrada: ${formatQty(total, r.product.unit)} de ${r.product.name}.`,
      details: r.allocations.map((a) => `${formatQty(a.take, r.product.unit)} do lote ${a.expiresAt ? `que vence em ${formatDateBR(a.expiresAt)}` : "sem validade"}`),
      key: Date.now(),
    };
  } catch (e) {
    return handle(e, values);
  }
}
