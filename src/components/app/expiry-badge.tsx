import { cn } from "@/lib/utils";
import { daysUntil, expiryLevel, formatDateBR, type ExpiryLevel } from "@/lib/dates";

export const LEVEL_STYLE: Record<ExpiryLevel, string> = {
  expired: "bg-red-700 text-white border-transparent",
  critical: "bg-red-100 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-200",
  warning: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950 dark:text-orange-200",
  attention: "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-200",
  ok: "bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-200",
  none: "bg-muted text-muted-foreground border-transparent",
};

export function expiryText(date: Date | null, today?: Date) {
  if (!date) return "Sem validade";
  const d = daysUntil(date, today);
  if (d < 0) return `Vencido há ${-d} dia${d === -1 ? "" : "s"}`;
  if (d === 0) return "Vence hoje";
  if (d === 1) return "Vence amanhã";
  return `Vence em ${d} dias`;
}

export function ExpiryBadge({ date, showDate = false, className }: { date: Date | null; showDate?: boolean; className?: string }) {
  const level = expiryLevel(date);
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap", LEVEL_STYLE[level], className)} title={date ? formatDateBR(date) : undefined}>
      {expiryText(date)}
      {showDate && date && <span className="opacity-75">· {formatDateBR(date)}</span>}
    </span>
  );
}
