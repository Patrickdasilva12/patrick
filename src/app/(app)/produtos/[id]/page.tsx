import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownToLine, ArrowLeft, ArrowUpFromLine, Archive, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ExpiryBadge } from "@/components/app/expiry-badge";
import { SubmitButton } from "@/components/app/submit-button";
import { formatDateBR } from "@/lib/dates";
import { formatMoney, formatQty } from "@/lib/format";
import { MOVEMENT_LABEL } from "@/lib/labels";
import { getCurrentOrg } from "@/lib/tenant";
import { getProduct, NotFoundError } from "@/services/product.service";
import { archiveProductAction } from "../actions";


export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { orgId, role } = await getCurrentOrg();
  const { id } = await params;
  const p = await getProduct(orgId, id).catch((e) => (e instanceof NotFoundError ? null : Promise.reject(e)));
  if (!p || !p.active) notFound();
  const belowMin = p.minStock > 0 && p.stock <= p.minStock;

  return (
    <div className="space-y-6">
      <Link href="/produtos" className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"><ArrowLeft className="size-4" /> Produtos</Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{p.name}</h1>
          <p className="text-muted-foreground text-sm">
            {[p.category, p.barcode && `Cód. ${p.barcode}`, p.supplier && `Fornecedor: ${p.supplier}`].filter(Boolean).join(" · ") || "Sem categoria"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild><Link href={`/entrada?produto=${p.id}`}><ArrowDownToLine /> Entrada</Link></Button>
          <Button asChild variant="secondary"><Link href={`/saida?produto=${p.id}`}><ArrowUpFromLine /> Saída</Link></Button>
          <Button asChild variant="outline"><Link href={`/produtos/${p.id}/editar`}><Pencil /> Editar</Link></Button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Estoque atual</CardDescription>
            <CardTitle className={`text-3xl tabular-nums ${belowMin ? "text-red-600" : ""}`}>{formatQty(p.stock, p.unit)}</CardTitle>
          </CardHeader>
          {belowMin && <CardContent><Badge variant="destructive">Abaixo do mínimo</Badge></CardContent>}
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Estoque mínimo {p.autoMinStock ? "(automático)" : "(manual)"}</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{formatQty(p.minStock, p.unit)}</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-xs">Prazo do fornecedor: {p.leadTimeDays} dia(s)</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Valor em estoque</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{formatMoney(p.value)}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Lotes ativos <span className="text-muted-foreground text-sm font-normal">(na ordem de saída: FEFO)</span></h2>
        {p.lots.length === 0 ? (
          <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">Nenhum lote em estoque. Registre uma entrada.</p>
        ) : (
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Validade</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                  <TableHead className="text-right">Custo un.</TableHead>
                  <TableHead>Local</TableHead>
                  <TableHead>Lote</TableHead>
                  <TableHead>Entrada</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {p.lots.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="pl-4"><ExpiryBadge date={l.expiresAt} showDate /></TableCell>
                    <TableCell className="text-right tabular-nums">{formatQty(l.quantity, p.unit)}</TableCell>
                    <TableCell className="text-right tabular-nums">{l.unitCost === null ? "—" : formatMoney(l.unitCost)}</TableCell>
                    <TableCell>{l.location ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{l.code ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDateBR(l.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Últimas movimentações</h2>
        {p.movements.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhuma movimentação ainda.</p>
        ) : (
          <ul className="divide-y rounded-xl border">
            {p.movements.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                <div className="min-w-0">
                  <span className="font-medium">{MOVEMENT_LABEL[m.type]}</span>
                  <span className="text-muted-foreground"> · {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(m.createdAt)}{m.user ? ` · ${m.user}` : ""}</span>
                  {m.reason && <p className="text-muted-foreground truncate text-xs">{m.reason}</p>}
                </div>
                <span className={`shrink-0 tabular-nums ${m.type === "IN" ? "text-green-700" : "text-red-700"}`}>
                  {m.type === "IN" ? "+" : "−"}{formatQty(m.quantity, p.unit)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {role !== "OPERATOR" && (
        <form action={archiveProductAction.bind(null, p.id)} className="border-t pt-6">
          <SubmitButton variant="ghost" className="text-muted-foreground" pendingText="Arquivando…"><Archive /> Arquivar produto</SubmitButton>
          <p className="text-muted-foreground mt-1 text-xs">O produto some das listas, mas o histórico é mantido.</p>
        </form>
      )}
    </div>
  );
}
