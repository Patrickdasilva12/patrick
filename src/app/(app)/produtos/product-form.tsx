"use client";

import { useState } from "react";
import { useFormAction } from "@/hooks/use-form-action";
import { Field } from "@/components/app/field";
import { SubmitButton } from "@/components/app/submit-button";
import { ScanButton } from "@/components/app/barcode-scanner";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { UNITS, type FormState } from "@/lib/validators";

type Defaults = {
  name?: string; barcode?: string | null; category?: string | null; unit?: string; minStock?: number;
  autoMinStock?: boolean; leadTimeDays?: number; supplierId?: string | null;
};

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  defaults?: Defaults;
  options: { suppliers: { id: string; name: string }[]; categories: string[] };
  submitLabel: string;
};

const selectCls = "border-input h-9 w-full rounded-md border bg-transparent px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] md:text-sm";

export function ProductForm({ action, defaults = {}, options, submitLabel }: Props) {
  const [state, onSubmit, pending] = useFormAction<FormState>(action, {});
  const v = state.values;
  const e = state.fieldErrors;
  const [barcode, setBarcode] = useState(v?.barcode ?? defaults.barcode ?? "");
  const [auto, setAuto] = useState(v ? v.autoMinStock === "on" : (defaults.autoMinStock ?? true));
  const [newSupplier, setNewSupplier] = useState(false);

  return (
    <form onSubmit={onSubmit} className="grid max-w-2xl gap-5" noValidate>
      <Field label="Nome do produto" name="name" defaultValue={v?.name ?? defaults.name} errors={e?.name} placeholder="Ex.: Leite integral 1L" required autoFocus />

      <div className="grid gap-2">
        <Label htmlFor="barcode">Código de barras</Label>
        <div className="flex gap-2">
          <Input id="barcode" name="barcode" value={barcode} onChange={(ev) => setBarcode(ev.target.value)} inputMode="numeric" placeholder="Opcional" aria-invalid={!!e?.barcode} />
          <ScanButton onDetected={setBarcode} label="Ler" />
        </div>
        {e?.barcode && <p className="text-destructive text-sm">{e.barcode[0]}</p>}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Field label="Categoria" name="category" list="categories" defaultValue={v?.category ?? defaults.category ?? ""} errors={e?.category} placeholder="Ex.: Laticínios" />
          <datalist id="categories">{options.categories.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="unit">Unidade</Label>
          <select id="unit" name="unit" defaultValue={v?.unit ?? defaults.unit ?? "un"} className={selectCls}>
            {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
      </div>

      <fieldset className="grid gap-4 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">Reposição</legend>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="autoMinStock" checked={auto} onChange={(ev) => setAuto(ev.target.checked)} className="mt-0.5 size-4" />
          <span>
            <span className="font-medium">Calcular o estoque mínimo automaticamente</span>
            <span className="text-muted-foreground block">Todo dia o sistema usa o consumo dos últimos 30 dias e o prazo do fornecedor.</span>
          </span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={auto ? "Estoque mínimo (inicial)" : "Estoque mínimo"} name="minStock" inputMode="decimal" defaultValue={v?.minStock ?? String(defaults.minStock ?? 0).replace(".", ",")} errors={e?.minStock} />
          <Field label="Prazo de entrega do fornecedor (dias)" name="leadTimeDays" type="number" min={0} max={365} defaultValue={v?.leadTimeDays ?? defaults.leadTimeDays ?? 7} errors={e?.leadTimeDays} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="supplierId">Fornecedor</Label>
          {newSupplier ? (
            <div className="flex gap-2">
              <Input id="newSupplierName" name="newSupplierName" placeholder="Nome do novo fornecedor" defaultValue={v?.newSupplierName} />
              <button type="button" className="text-muted-foreground text-sm underline" onClick={() => setNewSupplier(false)}>cancelar</button>
            </div>
          ) : (
            <div className="flex gap-2">
              <select id="supplierId" name="supplierId" defaultValue={v?.supplierId ?? defaults.supplierId ?? ""} className={selectCls}>
                <option value="">— Nenhum —</option>
                {options.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <button type="button" className="text-muted-foreground shrink-0 text-sm underline" onClick={() => setNewSupplier(true)}>+ novo</button>
            </div>
          )}
          {e?.newSupplierName && <p className="text-destructive text-sm">Nome do fornecedor inválido</p>}
        </div>
      </fieldset>

      <div>
        <SubmitButton pending={pending} pendingText="Salvando…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
