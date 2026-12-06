import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Paleta de status (fixa): sempre acompanhada de ícone + texto, nunca só a cor.
export const STATUS_COLOR = {
  critical: "#dc3c3d",
  serious: "#f18a59",
  warning: "#fbb315",
  good: "#0aac23",
  neutral: "#8a8a8a",
} as const;

type Props = {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  status?: keyof typeof STATUS_COLOR;
  href?: string;
};

export function StatTile({ label, value, sub, icon: Icon, status = "neutral", href }: Props) {
  const body = (
    <div className={cn("bg-card flex h-full flex-col gap-2 rounded-xl border p-4 shadow-sm transition-colors", href && "hover:bg-accent")}>
      <div className="text-muted-foreground flex items-center gap-2 text-sm">
        <Icon className="size-4 shrink-0" style={{ color: STATUS_COLOR[status] }} aria-hidden />
        <span>{label}</span>
      </div>
      <p className="text-3xl font-semibold tracking-tight">{value}</p>
      {sub && <p className="text-muted-foreground text-xs">{sub}</p>}
    </div>
  );
  return href ? <Link href={href} className="block rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none">{body}</Link> : body;
}
