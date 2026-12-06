import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { dailyDigestEmail } from "@/emails/daily-digest";
import { runDailyJob } from "./daily-job.service";

/** Roda a rotina diária para todas as empresas e manda o resumo por e-mail. */
export async function runDailyForAllOrgs(today?: Date) {
  const orgs = await db.organization.findMany({ select: { id: true, name: true } });
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const results = [];

  for (const org of orgs) {
    try {
      const r = await runDailyJob(org.id, today);
      let email: { sent: boolean; error?: string } | null = null;
      if (r.newAlerts.length > 0) {
        const recipients = await db.membership.findMany({
          where: { orgId: org.id, role: { in: ["OWNER", "MANAGER"] } },
          select: { user: { select: { email: true } } },
        });
        const to = recipients.map((m) => m.user.email);
        if (to.length) email = await sendEmail({ to, ...dailyDigestEmail(org.name, r.newAlerts, appUrl) });
      }
      results.push({ org: org.name, expiredLots: r.expiredLots, minStockUpdated: r.minStockUpdated, newAlerts: r.newAlerts.length, email });
    } catch (e) {
      // uma empresa com erro não impede as outras
      console.error(`[cron] erro na empresa ${org.id}:`, e);
      results.push({ org: org.name, error: e instanceof Error ? e.message : String(e) });
    }
  }
  return results;
}
