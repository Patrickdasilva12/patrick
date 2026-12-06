"use server";

import { z } from "zod";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { signInSchema, signUpSchema, type FormState } from "@/lib/validators";
import { EmailInUseError, registerUser } from "@/services/auth.service";

function values(formData: FormData, keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "")]));
}

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = signUpSchema.safeParse(raw);
  const kept = values(formData, ["name", "email"]);
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values: kept };

  try {
    await registerUser(parsed.data);
  } catch (e) {
    if (e instanceof EmailInUseError) return { fieldErrors: { email: [e.message] }, values: kept };
    throw e;
  }

  // Loga automaticamente e manda para a criação da empresa
  await signIn("credentials", { email: parsed.data.email, password: parsed.data.password, redirectTo: "/onboarding" });
  return {};
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));
  const kept = values(formData, ["email"]);
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values: kept };

  try {
    await signIn("credentials", { ...parsed.data, redirectTo: String(formData.get("callbackUrl") || "/dashboard") });
  } catch (e) {
    if (e instanceof AuthError) return { error: "E-mail ou senha incorretos", values: kept };
    throw e; // o redirect do Next também chega aqui como erro e precisa subir
  }
  return {};
}

export async function googleSignInAction() {
  await signIn("google", { redirectTo: "/dashboard" });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}
