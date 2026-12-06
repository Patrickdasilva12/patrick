import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { googleEnabled } from "@/auth";
import { GoogleButton } from "../google-button";
import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  // Aceita só caminhos internos, para evitar redirecionamento para outro site
  const safeCallback = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Entrar</CardTitle>
        <CardDescription>Acesse o estoque da sua empresa.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {googleEnabled && (
          <>
            <GoogleButton />
            <div className="text-muted-foreground flex items-center gap-3 text-xs">
              <span className="bg-border h-px flex-1" /> ou <span className="bg-border h-px flex-1" />
            </div>
          </>
        )}
        <LoginForm callbackUrl={safeCallback} />
      </CardContent>
      <CardFooter className="text-muted-foreground justify-center text-sm">
        Não tem conta?&nbsp;<Link href="/cadastro" className="text-foreground font-medium underline-offset-4 hover:underline">Criar conta grátis</Link>
      </CardFooter>
    </Card>
  );
}
