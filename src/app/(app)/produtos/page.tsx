import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ExpiryBadge } from "@/components/app/expiry-badge";
import { formatQty } from "@/lib/format";
import { getCurrentOrg } from "@/lib/tenant";
import { listProducts } from "@/services/product.service";
import { SearchBar } from "./search-bar";

export const metadata = { title: "Produtos" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; scan?: string }> }) {
  const { orgId } = await getCurrentOrg();
  const { q, scan } = await searchParams;
  const products = await listProducts(orgId, { q });

  // Escaneou um código que existe: vai direto para o produto
  if (scan && q) {
    const exact = products.filter((p) => p.barcode === q);
    if (exact.length === 1) redirect(`/produtos/${exact[0].id}`);
  }
  const looksLikeBarcode = !!q && /^\d{8,14}$/.test(q);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Produtos</h1>
          <p className="text-muted-foreground text-sm">{products.length} produto(s){q ? ` para “${q}”` : ""}</p>
        </div>
        <Button asChild><Link href="/produtos/novo"><Plus /> Novo produto</Link></Button>
      </header>

      <SearchBar q={q} />

      {products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
          <PackageOpen className="text-muted-foreground size-10" />
          <p className="font-medium">{q ? "Nenhum produto encontrado." : "Nenhum produto cadastrado ainda."}</p>
          <Button asChild variant="outline">
            <Link href={looksLikeBarcode ? `/produtos/novo?barcode=${q}` : "/produtos/novo"}>
              <Plus /> {looksLikeBarcode ? `Cadastrar produto com o código ${q}` : "Cadastrar produto"}
            </Link>
          </Button>
        </div>
      ) : (
        <>
          {/* Celular: cartões */}
          <ul className="grid gap-2 md:hidden">
            {products.map((p) => (
              <li key={p.id}>
                <Link href={`/produtos/${p.id}`} className="hover:bg-accent flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.stock > 0 && <ExpiryBadge date={p.nextExpiry} />}
                      {p.belowMin && <Badge variant="destructive">Abaixo do mínimo</Badge>}
                    </div>
                  </div>
                  <span className="shrink-0 text-right font-semibold tabular-nums">{formatQty(p.stock, p.unit)}</span>
                </Link>
              </li>
            ))}
          </ul>

          {/* Computador: tabela */}
          <div className="hidden rounded-xl border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Produto</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead className="text-right">Estoque</TableHead>
                  <TableHead className="text-right">Mínimo</TableHead>
                  <TableHead>Próxima validade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="pl-4 font-medium"><Link href={`/produtos/${p.id}`} className="hover:underline">{p.name}</Link></TableCell>
                    <TableCell className="text-muted-foreground">{p.category ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs">{p.barcode ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      <span className={p.belowMin ? "font-semibold text-red-600" : ""}>{formatQty(p.stock, p.unit)}</span>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right tabular-nums">{formatQty(p.minStock)}</TableCell>
                    <TableCell>{p.stock > 0 ? <ExpiryBadge date={p.nextExpiry} showDate /> : <span className="text-muted-foreground text-xs">Sem estoque</span>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
