import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { getCurrentOrg } from "@/lib/tenant";

export const metadata = { title: "Painel" };

export default async function DashboardPage() {
  const { orgId, org, user } = await getCurrentOrg();

  // Sempre filtrando pelo orgId da sessão (multi-tenant)
  const [products, lots, locations] = await Promise.all([
    db.product.count({ where: { orgId, active: true } }),
    db.lot.count({ where: { orgId, status: "ACTIVE" } }),
    db.location.count({ where: { orgId } }),
  ]);

  const stats = [
    { label: "Produtos", value: products },
    { label: "Lotes ativos", value: lots },
    { label: "Locais de estoque", value: locations },
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Badge variant="secondary">Etapa 2 · login + empresa</Badge>
        <h1 className="text-2xl font-bold tracking-tight">Olá, {user.name?.split(" ")[0]}!</h1>
        <p className="text-muted-foreground">Você está no estoque de <strong className="text-foreground">{org.name}</strong>. O painel completo chega na etapa 5.</p>
      </header>
      <section className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader>
              <CardDescription>{s.label}</CardDescription>
              <CardTitle className="text-3xl tabular-nums">{s.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </section>
    </div>
  );
}
