"use client";

import { useState } from "react";
import Link from "next/link";
import { Label } from "@/components/ui/label";
import { ScanButton } from "@/components/app/barcode-scanner";
import { formatQty } from "@/lib/format";

export type PickerProduct = { id: string; name: string; unit: string; barcode: string | null; stock?: number };

export const selectCls =
  "border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] md:text-sm";

/** Escolha de produto por lista ou pela câmera (código de barras). */
export function ProductPicker({
  products, value, onChange, error,
}: { products: PickerProduct[]; value: string; onChange: (id: string) => void; error?: string }) {
  const [notFound, setNotFound] = useState<string | null>(null);
  const selected = products.find((p) => p.id === value);

  return (
    <div className="grid gap-2">
      <Label htmlFor="productId">Produto</Label>
      <div className="flex gap-2">
        <select id="productId" name="productId" value={value} onChange={(e) => onChange(e.target.value)} className={selectCls} aria-invalid={!!error}>
          <option value="">Escolha o produto…</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}{p.stock !== undefined ? ` (${formatQty(p.stock, p.unit)})` : ""}
            </option>
          ))}
        </select>
        <ScanButton
          label="Ler"
          onDetected={(code) => {
            const p = products.find((x) => x.barcode === code);
            if (p) { onChange(p.id); setNotFound(null); } else setNotFound(code);
          }}
        />
      </div>
      {error && <p className="text-destructive text-sm">{error}</p>}
      {notFound && (
        <p className="text-sm text-orange-700">
          Código {notFound} não cadastrado.{" "}
          <Link href={`/produtos/novo?barcode=${notFound}`} className="font-medium underline">Cadastrar produto</Link>
        </p>
      )}
      {selected?.stock !== undefined && <p className="text-muted-foreground text-sm">Em estoque: <strong className="text-foreground">{formatQty(selected.stock, selected.unit)}</strong></p>}
    </div>
  );
}
