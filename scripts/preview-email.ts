// Gera uma prévia do e-mail diário em tmp-email.html: npx tsx scripts/preview-email.ts
import { existsSync, writeFileSync } from "node:fs";

async function main() {
  if (existsSync(".env")) process.loadEnvFile(".env");
  const { db } = await import("../src/lib/db");
  const { dailyDigestEmail } = await import("../src/emails/daily-digest");
  const org = await db.organization.findFirstOrThrow({ include: { alerts: true }, where: { alerts: { some: {} } } });
  const { subject, html } = dailyDigestEmail(org.name, org.alerts, process.env.APP_URL || "http://localhost:3000");
  writeFileSync("tmp-email.html", html);
  console.log(`Prévia salva em tmp-email.html — assunto: ${subject}`);
  await db.$disconnect();
}

main();
