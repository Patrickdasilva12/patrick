import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { googleEnabled } from "@/auth";
import { GoogleButton } from "../google-button";
import { SignUpForm } from "./signup-form";

export const metadata = { title: "Criar conta" };

export default function SignUpPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Criar conta</CardTitle>
        <CardDescription>Grátis para até 100 produtos. Sem cartão de crédito.</CardDescription>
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
        <SignUpForm />
      </CardContent>
      <CardFooter className="text-muted-foreground justify-center text-sm">
        Já tem conta?&nbsp;<Link href="/login" className="text-foreground font-medium underline-offset-4 hover:underline">Entrar</Link>
      </CardFooter>
    </Card>
  );
}
