import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, CalendarClock, PackageCheck, ShoppingCart } from "lucide-react";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Logo } from "@/components/app/logo";

const features = [
  { icon: CalendarClock, title: "Validades sob controle", text: "Alertas com 30, 15, 7 e 1 dia de antecedência." },
  { icon: PackageCheck, title: "FEFO automático", text: "A saída consome primeiro o lote que vence antes." },
  { icon: ShoppingCart, title: "Lista de compras sozinha", text: "Estoque mínimo calculado pelo consumo real." },
  { icon: Bell, title: "Avisos por e-mail", text: "Resumo diário do que precisa de atenção." },
];

export default async function Home() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-6">
      <header className="flex items-center justify-between">
        <Logo />
        <Button asChild variant="ghost"><Link href="/login">Entrar</Link></Button>
      </header>

      <section className="space-y-5 py-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">Nunca mais perca produto vencido nem fique sem estoque.</h1>
        <p className="text-muted-foreground mx-auto max-w-2xl text-lg text-balance">
          O EstoqueVivo controla quantidades e validades, avisa antes de vencer e monta sua lista de compras sozinho.
        </p>
        <div className="flex justify-center gap-3">
          <Button asChild size="lg"><Link href="/cadastro">Começar grátis</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href="/login">Já tenho conta</Link></Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <Card key={title}>
            <CardHeader>
              <Icon className="text-muted-foreground size-6" />
              <CardTitle>{title}</CardTitle>
              <CardDescription>{text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
    </div>
  );
}
