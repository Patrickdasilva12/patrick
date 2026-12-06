"use client";

import { useState } from "react";
import { useFormAction } from "@/hooks/use-form-action";
import { CheckCircle2 } from "lucide-react";
import { Field } from "@/components/app/field";
import { SubmitButton } from "@/components/app/submit-button";
import { ProductPicker, type PickerProduct } from "@/components/app/product-picker";
import { exitAction, type MoveState } from "../entrada/actions";

const KINDS = [
  { value: "OUT", label: "Venda / uso", hint: "Não usa lotes vencidos." },
  { value: "LOSS", label: "Perda / avaria", hint: "Entra no relatório de perdas." },
];

export function ExitForm({ products, initialProductId }: { products: PickerProduct[]; initialProductId?: string }) {
  const [state, onSubmit, pending] = useFormAction<MoveState>(exitAction, {});
  const [productId, setProductId] = useState(initialProductId ?? "");
  const v = state.values;
  const e = state.fieldErrors;

  return (
    <div className="grid max-w-2xl gap-4">
      {state.ok && (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-200">
          <p className="flex items-start gap-2 font-medium"><CheckCircle2 className="mt-0.5 size-4 shrink-0" /> {state.ok}</p>
          {state.details && (
            <ul className="mt-1 ml-6 list-disc">
              {state.details.map((d) => <li key={d}>{d}</li>)}
            </ul>
          )}
        </div>
      )}
      {state.error && <p role="alert" className="bg-destructive/10 text-destructive rounded-md px-3 py-2 text-sm">{state.error}</p>}

      <form key={state.key} onSubmit={onSubmit} className="grid gap-5" noValidate>
        <ProductPicker products={products} value={productId} onChange={setProductId} error={e?.productId?.[0]} />

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Tipo de saída</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {KINDS.map((k) => (
              <label key={k.value} className="has-[:checked]:border-primary has-[:checked]:bg-accent flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm">
                <input type="radio" name="kind" value={k.value} defaultChecked={(v?.kind ?? "OUT") === k.value} className="mt-0.5" />
                <span><span className="font-medium">{k.label}</span><span className="text-muted-foreground block text-xs">{k.hint}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Quantidade" name="quantity" inputMode="decimal" placeholder="Ex.: 3" defaultValue={v?.quantity} errors={e?.quantity} required />
          <Field label="Motivo" name="reason" placeholder="Ex.: venda balcão" defaultValue={v?.reason} errors={e?.reason} />
        </div>
        <p className="text-muted-foreground text-xs">O sistema escolhe sozinho os lotes: sai primeiro o que vence antes (FEFO).</p>
        <div><SubmitButton pending={pending} pendingText="Registrando…">Registrar saída</SubmitButton></div>
      </form>
    </div>
  );
}
