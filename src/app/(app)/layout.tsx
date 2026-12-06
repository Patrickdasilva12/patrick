import Link from "next/link";
import { LogOut, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/logo";
import { Nav } from "@/components/app/nav";
import { getCurrentOrg, ROLE_LABEL } from "@/lib/tenant";
import { signOutAction } from "../(auth)/actions";
import { switchOrgAction } from "../onboarding/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { org, role, user, memberships } = await getCurrentOrg();

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[240px_1fr] print:block">
      <aside className="bg-muted/40 flex flex-col gap-4 border-b p-4 md:min-h-dvh md:border-r md:border-b-0 print:hidden">
        <div className="flex items-center justify-between">
          <Logo href="/dashboard" />
          <form action={signOutAction} className="md:hidden">
            <Button variant="ghost" size="icon" aria-label="Sair"><LogOut /></Button>
          </form>
        </div>

        {/* Empresa ativa (troca se o usuário tiver mais de uma) */}
        <div className="bg-background rounded-lg border p-3 text-sm">
          <p className="text-muted-foreground text-xs">Empresa</p>
          {memberships.length > 1 ? (
            <form action={switchOrgAction} className="mt-1 flex gap-2">
              <select name="orgId" defaultValue={org.id} className="bg-background min-w-0 flex-1 rounded-md border px-2 py-1 font-medium" aria-label="Trocar empresa">
                {memberships.map((m) => <option key={m.orgId} value={m.orgId}>{m.org.name}</option>)}
              </select>
              <Button size="sm" variant="outline" type="submit">Ir</Button>
            </form>
          ) : (
            <p className="truncate font-medium">{org.name}</p>
          )}
          <div className="mt-2 flex items-center justify-between">
            <span className="text-muted-foreground text-xs">{ROLE_LABEL[role]} · plano {org.plan}</span>
            <Link href="/onboarding" className="text-muted-foreground hover:text-foreground" title="Nova empresa" aria-label="Nova empresa"><Plus className="size-4" /></Link>
          </div>
        </div>

        <Nav />

        <div className="mt-auto hidden border-t pt-4 md:block">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="text-muted-foreground truncate text-xs">{user.email}</p>
          <form action={signOutAction} className="mt-3">
            <Button variant="outline" size="sm" className="w-full"><LogOut /> Sair</Button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
