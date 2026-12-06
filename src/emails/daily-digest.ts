import type { Alert } from "@prisma/client";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const SECTIONS: { type: Alert["type"]; title: string; color: string }[] = [
  { type: "EXPIRED", title: "Vencidos (baixados como perda)", color: "#b91c1c" },
  { type: "EXPIRING", title: "Vencendo", color: "#c2410c" },
  { type: "LOW_STOCK", title: "Estoque baixo", color: "#1d4ed8" },
];

/** E-mail diário: HTML simples com estilos inline (compatível com Gmail/Outlook). */
export function dailyDigestEmail(orgName: string, alerts: Alert[], appUrl: string) {
  const subject = `EstoqueVivo · ${orgName}: ${alerts.length} alerta${alerts.length === 1 ? "" : "s"} hoje`;
  const blocks = SECTIONS.map((s) => {
    const items = alerts.filter((a) => a.type === s.type);
    if (items.length === 0) return "";
    return `
      <h2 style="font-size:16px;margin:24px 0 8px;color:${s.color}">${s.title} (${items.length})</h2>
      <ul style="margin:0;padding-left:20px;color:#111;font-size:14px;line-height:1.6">
        ${items.map((a) => `<li>${esc(a.message)}</li>`).join("")}
      </ul>`;
  }).join("");

  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f5f5f5;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:#fff;border:1px solid #e5e5e5;border-radius:12px;padding:24px">
      <p style="margin:0;font-weight:700;font-size:18px">EstoqueVivo</p>
      <p style="margin:4px 0 0;color:#666;font-size:14px">Resumo diário de ${esc(orgName)}</p>
      ${blocks}
      <p style="margin:28px 0 0"><a href="${appUrl}/dashboard" style="background:#171717;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-size:14px;display:inline-block">Abrir o painel</a></p>
    </div>
    <p style="color:#999;font-size:12px;text-align:center;margin-top:16px">Você recebe este e-mail por ser dono ou gerente da empresa no EstoqueVivo.</p>
  </div></body></html>`;

  const text = [subject, "", ...SECTIONS.flatMap((s) => {
    const items = alerts.filter((a) => a.type === s.type);
    return items.length ? [`${s.title}:`, ...items.map((a) => `- ${a.message}`), ""] : [];
  }), `${appUrl}/dashboard`].join("\n");

  return { subject, html, text };
}
