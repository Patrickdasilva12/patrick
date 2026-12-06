import Link from "next/link";
import { ArrowUpFromLine } from "lucide-react";
import { cn } from "@/lib/utils";
import { LEVEL_STYLE, ExpiryBadge } from "@/components/app/expiry-badge";
import { formatDateBR, todayInTz } from "@/lib/dates";
import { formatMoney, formatQty } from "@/lib/format";
import { getCurrentOrg } from "@/lib/tenant";
import { activeLots, groupByLevel, TIMELINE_GROUPS } from "@/services/dashboard.service";

export const metadata = { title: "Validades" };

// Cor da linha da linha do tempo por faixa
const RAIL: Record<string, string> = {
  expired: "bg-red-700", critical: "bg-red-500", warning: "bg-orange-400", attention: "bg-yellow-400", ok: "bg-green-500", none: "bg-neutral-300",
};

export default async function ValidadesPage() {
  const { orgId } = await getCurrentOrg();
  const today = todayInTz();
  const groups = groupByLevel(await activeLots(orgId), today);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Validades</h1>
        <p className="text-muted-foreground text-sm">Todos os lotes em estoque, do que vence primeiro ao que vence por último.</p>
      </header>

      {/* Atalhos por faixa */}
      <nav aria-label="Faixas de validade" className="flex flex-wrap gap-2">
        {TIMELINE_GROUPS.map((g) => (
          <a key={g.level} href={`#${g.level}`} className={cn("rounded-full border px-3 py-1 text-xs font-medium", LEVEL_STYLE[g.level])}>
            {g.title} · {groups.get(g.level)!.length}
          </a>
        ))}
      </nav>

      <ol className="space-y-8">
        {TIMELINE_GROUPS.map((g) => {
          const lots = groups.get(g.level)!;
          const value = lots.reduce((s, l) => s + l.quantity * (l.unitCost ?? 0), 0);
          return (
            <li key={g.level} id={g.level} className="scroll-mt-4">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="flex items-center gap-2 font-semibold">
                  <span className={cn("inline-block size-3 rounded-full", RAIL[g.level])} aria-hidden />
                  {g.title} <span className="text-muted-foreground font-normal">({lots.length})</span>
                </h2>
                {lots.length > 0 && value > 0 && <span className="text-muted-foreground text-sm">{formatMoney(value)}</span>}
              </div>

              {lots.length === 0 ? (
                <p className="text-muted-foreground ml-5 text-sm">Nenhum lote.</p>
              ) : (
                <div className="relative ml-1.5 border-l-0 pl-5">
                  <span className={cn("absolute top-0 bottom-0 left-0 w-1 rounded-full", RAIL[g.level])} aria-hidden />
                  <p className="text-muted-foreground mb-2 text-xs">{g.hint}</p>
                  <ul className="divide-y rounded-xl border">
                    {lots.map((l) => (
                      <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 text-sm">
                        <div className="min-w-0 flex-1">
                          <Link href={`/produtos/${l.productId}`} className="font-medium hover:underline">{l.productName}</Link>
                          <p className="text-muted-foreground text-xs">
                            {l.expiresAt ? `Validade ${formatDateBR(l.expiresAt)}` : "Sem validade"}
                            {l.location ? ` · ${l.location}` : ""}{l.code ? ` · Lote ${l.code}` : ""}
                          </p>
                        </div>
                        <ExpiryBadge date={l.expiresAt} />
                        <span className="w-20 text-right font-medium tabular-nums">{formatQty(l.quantity, l.unit)}</span>
                        {(g.level === "expired" || g.level === "critical") && (
                          <Link href={`/saida?produto=${l.productId}`} className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs underline-offset-4 hover:underline">
                            <ArrowUpFromLine className="size-3" /> {g.level === "expired" ? "Registrar perda" : "Dar saída"}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
