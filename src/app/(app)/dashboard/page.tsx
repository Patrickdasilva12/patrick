import Link from "next/link";
import { AlertOctagon, AlertTriangle, Bell, CalendarClock, Clock, PackageX, ShoppingCart, TrendingDown, Wallet } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatTile } from "@/components/app/stat-tile";
import { ExpiryChart } from "@/components/app/expiry-chart";
import { ExpiryBadge } from "@/components/app/expiry-badge";
import { formatMoney, formatQty } from "@/lib/format";
import { getCurrentOrg } from "@/lib/tenant";
import { getDashboard } from "@/services/dashboard.service";
import { SubmitButton } from "@/components/app/submit-button";
import { markAlertsReadAction } from "./actions";

const ALERT_ICON = { EXPIRED: AlertOctagon, EXPIRING: Clock, LOW_STOCK: ShoppingCart, REORDER: ShoppingCart } as const;
const ALERT_COLOR = { EXPIRED: "#dc3c3d", EXPIRING: "#f18a59", LOW_STOCK: "#2370cd", REORDER: "#2370cd" } as const;

export const metadata = { title: "Painel" };

export default async function DashboardPage() {
  const { orgId, org, user } = await getCurrentOrg();
  const d = await getDashboard(orgId);
  const s = d.summary;
  const n = (v: number) => new Intl.NumberFormat("pt-BR").format(v);

  if (d.productCount === 0) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-16 text-center">
        <PackageX className="text-muted-foreground mx-auto size-12" />
        <h1 className="text-2xl font-bold tracking-tight">Bem-vindo, {user.name?.split(" ")[0]}!</h1>
        <p className="text-muted-foreground">O estoque de {org.name} ainda está vazio. Cadastre o primeiro produto e registre uma entrada com a validade.</p>
        <Button asChild><Link href="/produtos/novo">Cadastrar primeiro produto</Link></Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Painel</h1>
        <p className="text-muted-foreground text-sm">{org.name} · hoje, {new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(d.today)}</p>
      </header>

      {d.unreadAlerts.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div className="space-y-1.5">
              <CardTitle className="flex items-center gap-2"><Bell className="size-4" /> Alertas novos</CardTitle>
              <CardDescription>Gerados pela verificação automática diária.</CardDescription>
            </div>
            <form action={markAlertsReadAction}>
              <SubmitButton variant="outline" size="sm" pendingText="…">Marcar como lidos</SubmitButton>
            </form>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {d.unreadAlerts.map((a) => {
                const Icon = ALERT_ICON[a.type];
                return (
                  <li key={a.id} className="flex items-start gap-2 text-sm">
                    <Icon className="mt-0.5 size-4 shrink-0" style={{ color: ALERT_COLOR[a.type] }} aria-hidden />
                    {a.refId ? <Link href={`/produtos/${a.refId}`} className="hover:underline">{a.message}</Link> : <span>{a.message}</span>}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      <section aria-label="Validades" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Vencidos" value={n(s.expired)} sub={s.expired ? `${formatMoney(s.expiredValue)} parado` : "Nenhum lote vencido"} icon={AlertOctagon} status={s.expired ? "critical" : "good"} href="/validades#expired" />
        <StatTile label="Vencem em até 7 dias" value={n(s.within7)} sub="lotes" icon={AlertTriangle} status={s.within7 ? "serious" : "good"} href="/validades#critical" />
        <StatTile label="Em até 15 dias" value={n(s.within15)} sub="lotes" icon={Clock} status={s.within15 ? "warning" : "good"} href="/validades#warning" />
        <StatTile label="Em até 30 dias" value={n(s.within30)} sub="lotes" icon={CalendarClock} href="/validades#attention" />
      </section>

      <section aria-label="Estoque" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="Abaixo do mínimo" value={n(d.belowMin.length)} sub={d.belowMin.length ? "produtos para repor" : "Estoque em dia"} icon={ShoppingCart} status={d.belowMin.length ? "serious" : "good"} href="/compras" />
        <StatTile label="Valor em estoque" value={formatMoney(s.stockValue)} sub="pelo custo de entrada" icon={Wallet} />
        <StatTile label="Perdas no mês" value={formatMoney(d.lossValue)} sub={`${d.lossCount} registro(s)`} icon={TrendingDown} status={d.lossValue > 0 ? "critical" : "good"} />
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Lotes que vencem por semana</CardTitle>
            <CardDescription>Próximas 8 semanas. Passe o mouse para ver o valor.</CardDescription>
          </CardHeader>
          <CardContent><ExpiryChart buckets={s.buckets} /></CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Precisa de atenção</CardTitle>
            <CardDescription>Vencidos e vencendo em até 7 dias</CardDescription>
          </CardHeader>
          <CardContent>
            {d.urgent.length === 0 ? (
              <p className="text-muted-foreground text-sm">Nada urgente. 🎉</p>
            ) : (
              <ul className="divide-y">
                {d.urgent.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <div className="min-w-0">
                      <Link href={`/produtos/${l.productId}`} className="block truncate font-medium hover:underline">{l.productName}</Link>
                      <ExpiryBadge date={l.expiresAt} />
                    </div>
                    <span className="shrink-0 tabular-nums">{formatQty(l.quantity, l.unit)}</span>
                  </li>
                ))}
              </ul>
            )}
            <Button asChild variant="outline" size="sm" className="mt-3 w-full"><Link href="/validades">Ver todas as validades</Link></Button>
          </CardContent>
        </Card>
      </div>

      {d.belowMin.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Abaixo do estoque mínimo</CardTitle>
            <CardDescription>Esses produtos entram na lista de compras.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {d.belowMin.slice(0, 8).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <Link href={`/produtos/${p.id}`} className="truncate font-medium hover:underline">{p.name}</Link>
                  <span className="text-muted-foreground shrink-0 tabular-nums">
                    <span className="text-foreground font-medium">{formatQty(p.stock, p.unit)}</span> / mín. {formatQty(p.minStock, p.unit)}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
