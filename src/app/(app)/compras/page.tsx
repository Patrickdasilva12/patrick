import { CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/app/submit-button";
import { formatDateBR } from "@/lib/dates";
import { getCurrentOrg } from "@/lib/tenant";
import { getPurchaseList } from "@/services/purchase.service";
import { COVERAGE_DAYS, SAFETY_DAYS } from "@/services/reorder";
import { saveSupplierPhoneAction } from "./actions";
import { PurchaseGroupCard } from "./purchase-group";
import { PrintButton } from "./print-button";

export const metadata = { title: "Compras" };

export default async function ComprasPage() {
  const { orgId, org } = await getCurrentOrg();
  const groups = await getPurchaseList(orgId);
  const count = groups.reduce((s, g) => s + g.items.length, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Lista de compras</h1>
          <p className="text-muted-foreground text-sm">
            {org.name} · {formatDateBR(new Date())} · {count} produto(s) para repor
          </p>
        </div>
        {count > 0 && <PrintButton />}
      </header>

      <p className="text-muted-foreground bg-muted/50 rounded-lg p-3 text-sm print:hidden">
        Gerada automaticamente com os produtos que chegaram ao estoque mínimo. A quantidade sugerida cobre cerca de {COVERAGE_DAYS} dias
        de consumo (média das saídas dos últimos 30 dias). O mínimo considera o prazo do fornecedor + {SAFETY_DAYS} dias de segurança.
        Ajuste as quantidades antes de enviar.
      </p>

      {count === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center">
          <CheckCircle2 className="size-10 text-[#0aac23]" />
          <p className="font-medium">Nada para comprar agora.</p>
          <p className="text-muted-foreground text-sm">Todos os produtos estão acima do estoque mínimo.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <PurchaseGroupCard
              key={g.supplierId ?? "none"}
              orgName={org.name}
              supplier={g.supplier}
              phone={g.phone}
              items={g.items}
              phoneForm={
                g.supplierId && !g.phone ? (
                  <form action={saveSupplierPhoneAction.bind(null, g.supplierId)} className="flex max-w-md items-center gap-2 print:hidden">
                    <Input name="phone" placeholder="WhatsApp do fornecedor, ex.: (11) 99999-0000" inputMode="tel" aria-label={`WhatsApp de ${g.supplier}`} className="h-8" />
                    <SubmitButton size="sm" variant="secondary" pendingText="…">Salvar</SubmitButton>
                  </form>
                ) : null
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
