import { Bell, CalendarClock, PackageCheck, ShoppingCart } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const features = [
  { icon: CalendarClock, title: "Validades sob controle", text: "Alertas com 30, 15, 7 e 1 dia de antecedência." },
  { icon: PackageCheck, title: "FEFO automático", text: "A saída consome primeiro o lote que vence antes." },
  { icon: ShoppingCart, title: "Lista de compras sozinha", text: "Estoque mínimo calculado pelo consumo real." },
  { icon: Bell, title: "Avisos por e-mail", text: "Resumo diário do que precisa de atenção." },
];

async function dbStatus() {
  try {
    const [orgs, products, lots] = await Promise.all([db.organization.count(), db.product.count(), db.lot.count()]);
    return { ok: true as const, orgs, products, lots };
  } catch {
    return { ok: false as const };
  }
}

export default async function Home() {
  const status = await dbStatus();

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-12">
      <header className="space-y-3">
        <Badge variant="secondary">Etapa 1 · setup + Prisma</Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">EstoqueVivo</h1>
        <p className="text-muted-foreground text-lg">Nunca mais perca produto vencido nem fique sem estoque.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Status do banco</CardTitle>
          <CardDescription>Verificação da conexão com o PostgreSQL via Prisma.</CardDescription>
        </CardHeader>
        <CardContent>
          {status.ok ? (
            <p className="text-sm">
              <span className="font-medium text-green-600">● Conectado</span> · {status.orgs} empresa(s), {status.products} produto(s), {status.lots} lote(s)
            </p>
          ) : (
            <p className="text-sm text-red-600">● Sem conexão. Confira o DATABASE_URL e rode <code>npm run db:migrate</code>.</p>
          )}
        </CardContent>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2">
        {features.map(({ icon: Icon, title, text }) => (
          <Card key={title}>
            <CardHeader>
              <Icon className="size-6 text-muted-foreground" />
              <CardTitle>{title}</CardTitle>
              <CardDescription>{text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
    </main>
  );
}
