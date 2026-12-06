import Link from "next/link";
import { formatQty } from "@/lib/format";
import { formatDateBR } from "@/lib/dates";
import { MOVEMENT_LABEL } from "@/lib/labels";
import type { recentMovements } from "@/services/stock.service";

type Row = Awaited<ReturnType<typeof recentMovements>>[number];

export function RecentMovements({ rows, title }: { rows: Row[]; title: string }) {
  return (
    <section className="max-w-2xl space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nada registrado ainda.</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
              <div className="min-w-0">
                <Link href={`/produtos/${m.product.id}`} className="font-medium hover:underline">{m.product.name}</Link>
                <p className="text-muted-foreground truncate text-xs">
                  {MOVEMENT_LABEL[m.type]} · {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(m.createdAt)}
                  {m.expiresAt ? ` · val. ${formatDateBR(m.expiresAt)}` : ""}{m.user ? ` · ${m.user}` : ""}{m.reason ? ` · ${m.reason}` : ""}
                </p>
              </div>
              <span className={`shrink-0 tabular-nums ${m.type === "IN" ? "text-green-700" : "text-red-700"}`}>
                {m.type === "IN" ? "+" : "−"}{formatQty(m.quantity, m.product.unit)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
