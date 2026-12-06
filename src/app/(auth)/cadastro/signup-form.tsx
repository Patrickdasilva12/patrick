"use client";

import { useActionState } from "react";
import { signUpAction } from "../actions";
import { Field } from "@/components/app/field";
import { SubmitButton } from "@/components/app/submit-button";
import type { FormState } from "@/lib/validators";

export function SignUpForm() {
  const [state, action] = useActionState<FormState, FormData>(signUpAction, {});
  const e = state.fieldErrors;
  return (
    <form action={action} className="grid gap-4" noValidate>
      {state.error && <p role="alert" className="bg-destructive/10 text-destructive rounded-md px-3 py-2 text-sm">{state.error}</p>}
      <Field label="Seu nome" name="name" autoComplete="name" defaultValue={state.values?.name} errors={e?.name} required />
      <Field label="E-mail" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} errors={e?.email} required />
      <Field label="Senha" name="password" type="password" autoComplete="new-password" placeholder="Mínimo de 8 caracteres" errors={e?.password} required />
      <Field label="Confirmar senha" name="confirmPassword" type="password" autoComplete="new-password" errors={e?.confirmPassword} required />
      <SubmitButton className="w-full" pendingText="Criando conta…">Criar conta</SubmitButton>
    </form>
  );
}
