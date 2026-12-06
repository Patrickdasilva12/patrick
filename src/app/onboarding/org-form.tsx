"use client";

import { useActionState } from "react";
import { createOrgAction } from "./actions";
import { Field } from "@/components/app/field";
import { SubmitButton } from "@/components/app/submit-button";
import type { FormState } from "@/lib/validators";

export function OrgForm() {
  const [state, action] = useActionState<FormState, FormData>(createOrgAction, {});
  return (
    <form action={action} className="grid gap-4" noValidate>
      <Field label="Nome da empresa" name="name" placeholder="Ex.: Mercadinho São José" errors={state.fieldErrors?.name} required autoFocus />
      <SubmitButton className="w-full" pendingText="Criando…">Criar empresa e começar</SubmitButton>
    </form>
  );
}
