"use client";

import { useState } from "react";
import { useFormAction } from "@/hooks/use-form-action";
import { CheckCircle2 } from "lucide-react";
import { Field } from "@/components/app/field";
import { SubmitButton } from "@/components/app/submit-button";
import { ProductPicker, selectCls, type PickerProduct } from "@/components/app/product-picker";
import { Label } from "@/components/ui/label";
import { entryAction, type MoveState } from "./actions";

export function EntryForm({ products, locations, initialProductId }: { products: PickerProduct[]; locations: { id: string; name: string }[]; initialProductId?: string }) {
  const [state, onSubmit, pending] = useFormAction<MoveState>(entryAction, {});
  const [productId, setProductId] = useState(initialProductId ?? "");
  const v = state.values;
  const e = state.fieldErrors;

  return (
    <div className="grid max-w-2xl gap-4">
      {state.ok && (
        <p role="status" className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-200">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> {state.ok}
        </p>
      )}
      {state.error && <p role="alert" className="bg-destructive/10 text-destructive rounded-md px-3 py-2 text-sm">{state.error}</p>}

      {/* key muda após sucesso => campos voltam vazios (o produto continua escolhido) */}
      <form key={state.key} onSubmit={onSubmit} className="grid gap-5" noValidate>
        <ProductPicker products={products} value={productId} onChange={setProductId} error={e?.productId?.[0]} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Quantidade" name="quantity" inputMode="decimal" placeholder="Ex.: 24" defaultValue={v?.quantity} errors={e?.quantity} required />
          <Field label="Data de validade" name="expiresAt" type="date" defaultValue={v?.expiresAt} errors={e?.expiresAt} />
          <Field label="Custo unitário (R$)" name="unitCost" inputMode="decimal" placeholder="Ex.: 4,50" defaultValue={v?.unitCost} errors={e?.unitCost} />
          <div className="grid gap-2">
            <Label htmlFor="locationId">Local</Label>
            <select id="locationId" name="locationId" defaultValue={v?.locationId ?? locations[0]?.id ?? ""} className={selectCls}>
              <option value="">— Sem local —</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <Field label="Código do lote" name="code" placeholder="Opcional" defaultValue={v?.code} errors={e?.code} />
          <Field label="Observação" name="reason" placeholder="Ex.: NF 1234" defaultValue={v?.reason} errors={e?.reason} />
        </div>
        <p className="text-muted-foreground text-xs">Deixe a validade em branco para produtos que não vencem.</p>
        <div><SubmitButton pending={pending} pendingText="Registrando…">Registrar entrada</SubmitButton></div>
      </form>
    </div>
  );
}
