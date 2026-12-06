"use client";

import { useActionState } from "react";
import { signInAction } from "../actions";
import { Field } from "@/components/app/field";
import { SubmitButton } from "@/components/app/submit-button";
import type { FormState } from "@/lib/validators";

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, action] = useActionState<FormState, FormData>(signInAction, {});
  return (
    <form action={action} className="grid gap-4" noValidate>
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/dashboard"} />
      {state.error && <p role="alert" className="bg-destructive/10 text-destructive rounded-md px-3 py-2 text-sm">{state.error}</p>}
      <Field label="E-mail" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} errors={state.fieldErrors?.email} required />
      <Field label="Senha" name="password" type="password" autoComplete="current-password" errors={state.fieldErrors?.password} required />
      <SubmitButton className="w-full" pendingText="Entrando…">Entrar</SubmitButton>
    </form>
  );
}
