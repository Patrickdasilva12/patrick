// Utilitários de data. Validades são datas "puras" (sem hora), guardadas em UTC à meia-noite.

export const APP_TZ = "America/Sao_Paulo";
const MS_DAY = 24 * 60 * 60 * 1000;

/** "Hoje" no fuso da empresa, como Date UTC à meia-noite (compatível com coluna @db.Date). */
export function todayInTz(tz: string = APP_TZ, now: Date = new Date()): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return new Date(`${ymd}T00:00:00.000Z`);
}

/** Dias até a validade (negativo = vencido, 0 = vence hoje). */
export function daysUntil(expiresAt: Date, today: Date = todayInTz()): number {
  return Math.round((startOfUtcDay(expiresAt).getTime() - startOfUtcDay(today).getTime()) / MS_DAY);
}

export function addDays(date: Date, days: number): Date {
  return new Date(startOfUtcDay(date).getTime() + days * MS_DAY);
}

export function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export type ExpiryLevel = "expired" | "critical" | "warning" | "attention" | "ok" | "none";

/** Faixa de cor usada no dashboard e na linha do tempo. */
export function expiryLevel(expiresAt: Date | null, today: Date = todayInTz()): ExpiryLevel {
  if (!expiresAt) return "none";
  const d = daysUntil(expiresAt, today);
  if (d < 0) return "expired"; // vermelho escuro
  if (d <= 7) return "critical"; // vermelho
  if (d <= 15) return "warning"; // laranja
  if (d <= 30) return "attention"; // amarelo
  return "ok"; // verde
}

/** Formata data de validade (dd/mm/aaaa) sem deslocar o dia por fuso. */
export function formatDateBR(d: Date | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(d);
}

/** Deslocamento do fuso em minutos num instante (ex.: São Paulo = -180). */
export function tzOffsetMinutes(tz: string, at: Date): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const m = name.match(/GMT([+-])(\d{2}):?(\d{2})?/);
  if (!m) return 0;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

/** Instante (UTC) da meia-noite do dia 1º do mês atual, no fuso da empresa. */
export function startOfMonthInTz(tz: string = APP_TZ, now: Date = new Date()): Date {
  const ym = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit" }).format(now);
  const midnightAsUtc = new Date(`${ym}-01T00:00:00.000Z`);
  return new Date(midnightAsUtc.getTime() - tzOffsetMinutes(tz, midnightAsUtc) * 60_000);
}
