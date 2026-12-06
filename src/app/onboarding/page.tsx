import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Logo } from "@/components/app/logo";
import { getSessionUser } from "@/lib/tenant";
import { listMemberships } from "@/services/org.service";
import { OrgForm } from "./org-form";

export const metadata = { title: "Sua empresa" };

export default async function OnboardingPage() {
  const user = await getSessionUser();
  const hasOrg = (await listMemberships(user.id)).length > 0;

  return (
    <main className="bg-muted/40 flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10">
      <Logo href="/dashboard" />
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">{hasOrg ? "Nova empresa" : `Bem-vindo, ${user.name?.split(" ")[0] ?? ""}!`}</CardTitle>
          <CardDescription>
            {hasOrg ? "Crie outra empresa para controlar um estoque separado." : "Para começar, diga o nome da sua empresa ou loja."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <OrgForm />
          {hasOrg && (
            <Link href="/dashboard" className="text-muted-foreground text-center text-sm hover:underline">
              Voltar para o painel
            </Link>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
