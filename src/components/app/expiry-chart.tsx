import { formatMoney } from "@/lib/format";
import type { WeekBucket } from "@/services/dashboard.service";

const BAR = "#2370cd"; // azul (série única: magnitude)
const fmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });

/**
 * Colunas: lotes que vencem por semana. Uma série só (sem legenda; o título nomeia).
 * Barras finas (≤24px), topo arredondado, valor no topo, dica ao passar o mouse/foco
 * e tabela equivalente para leitores de tela e impressão.
 */
export function ExpiryChart({ buckets }: { buckets: WeekBucket[] }) {
  const max = Math.max(1, ...buckets.map((b) => b.lots));
  const ticks = [0, Math.ceil(max / 2), max].filter((v, i, a) => a.indexOf(v) === i);
  const PLOT = 160; // altura da área do gráfico
  const TOP = 18; // folga para o número em cima da barra mais alta
  const y = (v: number) => (v / max) * (PLOT - TOP); // px a partir da base

  return (
    <figure className="space-y-2">
      <div className="flex">
        {/* eixo Y */}
        <div className="relative w-6 shrink-0" style={{ height: PLOT }} aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="text-muted-foreground absolute right-2 translate-y-1/2 text-[11px] leading-none tabular-nums" style={{ bottom: y(t) }}>{t}</span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          {/* área do gráfico: grade, base e barras no mesmo sistema de coordenadas */}
          <div className="relative" style={{ height: PLOT }}>
            {ticks.map((t) => (
              <div key={t} className={`absolute inset-x-0 h-px ${t === 0 ? "bg-[#c2c2c2]" : "bg-[#e7e7e7]"}`} style={{ bottom: y(t) }} aria-hidden />
            ))}
            <ol className="absolute inset-0 grid grid-cols-8 gap-0.5">
              {buckets.map((b, i) => {
                const label = `${fmt.format(b.start)} a ${fmt.format(b.end)}`;
                const tip = `${b.lots} lote${b.lots === 1 ? "" : "s"} · ${formatMoney(b.value)}`;
                return (
                  <li key={i} className="group relative flex flex-col items-center justify-end outline-none" tabIndex={0} aria-label={`${label}: ${tip}`}>
                    {/* área de toque = coluna inteira (maior que a barra) */}
                    <span className="absolute inset-0 rounded-md group-hover:bg-black/[0.04] group-focus:bg-black/[0.04]" aria-hidden />
                    {b.lots > 0 && <span className="text-foreground relative mb-1 text-xs leading-none font-medium">{b.lots}</span>}
                    {b.lots > 0 && <span className="relative w-full max-w-6 rounded-t-[4px]" style={{ height: Math.max(y(b.lots), 2), background: BAR }} aria-hidden />}
                    <span role="tooltip" className="bg-popover text-popover-foreground pointer-events-none absolute bottom-full z-10 mb-1 hidden w-max rounded-md border px-2 py-1 text-xs shadow-md group-hover:block group-focus:block">
                      <span className="block font-medium">{label}</span>
                      {tip}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          {/* eixo X */}
          <div className="mt-1 grid grid-cols-8 gap-0.5" aria-hidden>
            {buckets.map((b, i) => (
              <span key={i} className="text-muted-foreground text-center text-[10px] tabular-nums sm:text-[11px]">{fmt.format(b.start)}</span>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="text-muted-foreground text-xs">Cada coluna é uma semana, a partir da data indicada (hoje = primeira).</figcaption>

      <details className="text-sm">
        <summary className="text-muted-foreground cursor-pointer text-xs hover:underline">Ver como tabela</summary>
        <table className="mt-2 w-full text-xs">
          <thead><tr className="border-b text-left"><th className="py-1">Semana</th><th className="py-1 text-right">Lotes</th><th className="py-1 text-right">Valor</th></tr></thead>
          <tbody>
            {buckets.map((b, i) => (
              <tr key={i} className="border-b last:border-0">
                <td className="py-1">{fmt.format(b.start)} a {fmt.format(b.end)}</td>
                <td className="py-1 text-right tabular-nums">{b.lots}</td>
                <td className="py-1 text-right tabular-nums">{formatMoney(b.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
