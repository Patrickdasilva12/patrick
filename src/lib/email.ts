// Envio de e-mail via API HTTP da Resend (https://resend.com). Sem a chave, só registra no log.

export type EmailMessage = { to: string[]; subject: string; html: string; text?: string };

export async function sendEmail(msg: EmailMessage): Promise<{ sent: boolean; id?: string; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "EstoqueVivo <onboarding@resend.dev>";
  if (!key) {
    console.info(`[email] RESEND_API_KEY ausente — e-mail não enviado: "${msg.subject}" para ${msg.to.join(", ")}`);
    return { sent: false, error: "RESEND_API_KEY ausente" };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text }),
  });
  if (!res.ok) {
    const error = `${res.status} ${await res.text()}`;
    console.error("[email] falha na Resend:", error);
    return { sent: false, error };
  }
  const data = (await res.json()) as { id?: string };
  return { sent: true, id: data.id };
}
