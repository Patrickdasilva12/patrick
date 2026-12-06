import { getCurrentOrg } from "@/lib/tenant";
import { listProducts } from "@/services/product.service";
import { recentMovements } from "@/services/stock.service";
import { RecentMovements } from "@/components/app/recent-movements";
import { ExitForm } from "./exit-form";

export const metadata = { title: "Saída" };

export default async function ExitPage({ searchParams }: { searchParams: Promise<{ produto?: string }> }) {
  const { orgId } = await getCurrentOrg();
  const { produto } = await searchParams;
  const [list, recent] = await Promise.all([listProducts(orgId), recentMovements(orgId, ["OUT", "LOSS"])]);
  const products = list.map((p) => ({ id: p.id, name: p.name, unit: p.unit, barcode: p.barcode, stock: p.stock }));

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Saída de estoque</h1>
        <p className="text-muted-foreground text-sm">Venda, uso interno ou perda.</p>
      </header>
      <ExitForm products={products} initialProductId={products.some((p) => p.id === produto) ? produto : undefined} />
      <RecentMovements rows={recent} title="Últimas saídas" />
    </div>
  );
}
