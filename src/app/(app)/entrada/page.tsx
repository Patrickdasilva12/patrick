import { getCurrentOrg } from "@/lib/tenant";
import { listProductOptions, productFormOptions } from "@/services/product.service";
import { recentMovements } from "@/services/stock.service";
import { RecentMovements } from "@/components/app/recent-movements";
import { EntryForm } from "./entry-form";

export const metadata = { title: "Entrada" };

export default async function EntryPage({ searchParams }: { searchParams: Promise<{ produto?: string }> }) {
  const { orgId } = await getCurrentOrg();
  const { produto } = await searchParams;
  const [products, { locations }, recent] = await Promise.all([
    listProductOptions(orgId),
    productFormOptions(orgId),
    recentMovements(orgId, ["IN"]),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Entrada de estoque</h1>
        <p className="text-muted-foreground text-sm">Cada entrada vira um lote com a sua própria validade.</p>
      </header>
      <EntryForm products={products} locations={locations} initialProductId={products.some((p) => p.id === produto) ? produto : undefined} />
      <RecentMovements rows={recent} title="Últimas entradas" />
    </div>
  );
}
