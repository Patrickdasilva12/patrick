"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney, formatQty, parseDecimalInput } from "@/lib/format";
import { purchaseMessage, whatsappLink, whatsappNumber, type PurchaseItem } from "@/services/purchase";

export function PurchaseGroupCard({
  orgName, supplier, phone, items, phoneForm,
}: { orgName: string; supplier: string; phone: string | null; items: PurchaseItem[]; phoneForm?: React.ReactNode }) {
  const [qty, setQty] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((i) => [i.productId, String(i.suggested).replace(".", ",")])),
  );
  const [copied, setCopied] = useState(false);

  const lines = useMemo(
    () => items.map((i) => ({ ...i, qty: Math.max(0, parseDecimalInput(qty[i.productId]) || 0) })),
    [items, qty],
  );
  const total = lines.reduce((s, l) => s + l.qty * (l.unitCost ?? 0), 0);
  const hasUnknownCost = lines.some((l) => l.qty > 0 && l.unitCost === null);
  const message = purchaseMessage(orgName, lines);

  return (
    <section className="bg-card space-y-4 rounded-xl border p-4 shadow-sm print:break-inside-avoid print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{supplier}</h2>
          <p className="text-muted-foreground text-sm">{items.length} produto(s){phone ? ` · ${phone}` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button asChild size="sm" className="bg-[#1f8a4c] text-white hover:bg-[#1a7541]">
            <a href={whatsappLink(phone, message)} target="_blank" rel="noopener noreferrer">
              <MessageCircle /> {whatsappNumber(phone) ? "Enviar no WhatsApp" : "WhatsApp (escolher contato)"}
            </a>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              await navigator.clipboard.writeText(message);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? <Check /> : <Copy />} {copied ? "Copiado!" : "Copiar lista"}
          </Button>
        </div>
      </header>

      {phoneForm}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-muted-foreground border-b text-left">
              <th className="py-2 pr-2 font-medium">Produto</th>
              <th className="px-2 py-2 text-right font-medium">Estoque</th>
              <th className="px-2 py-2 text-right font-medium">Mínimo</th>
              <th className="px-2 py-2 text-right font-medium">Comprar</th>
              <th className="py-2 pl-2 text-right font-medium">Estimativa</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.productId} className="border-b last:border-0">
                <td className="py-2 pr-2"><Link href={`/produtos/${l.productId}`} className="font-medium hover:underline">{l.name}</Link></td>
                <td className={`px-2 py-2 text-right tabular-nums ${l.stock <= 0 ? "font-semibold text-red-600" : ""}`}>{formatQty(l.stock, l.unit)}</td>
                <td className="text-muted-foreground px-2 py-2 text-right tabular-nums">{formatQty(l.minStock, l.unit)}</td>
                <td className="px-2 py-2 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Input
                      value={qty[l.productId]}
                      onChange={(e) => setQty((q) => ({ ...q, [l.productId]: e.target.value }))}
                      inputMode="decimal"
                      className="h-8 w-20 text-right tabular-nums print:border-0 print:shadow-none"
                      aria-label={`Quantidade a comprar de ${l.name}`}
                    />
                    <span className="text-muted-foreground w-6 text-left text-xs">{l.unit}</span>
                  </div>
                </td>
                <td className="py-2 pl-2 text-right tabular-nums">{l.unitCost === null ? "—" : formatMoney(l.qty * l.unitCost)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} className="pt-3 text-right font-medium">Total estimado</td>
              <td className="pt-3 pl-2 text-right font-semibold tabular-nums">{formatMoney(total)}</td>
            </tr>
          </tfoot>
        </table>
        {hasUnknownCost && <p className="text-muted-foreground mt-1 text-xs">“—” = sem custo registrado nas entradas; não entra no total.</p>}
      </div>
    </section>
  );
}
