// Roda a rotina diária na hora, sem precisar do servidor: npm run cron:daily
import { existsSync } from "node:fs";

async function main() {
  if (existsSync(".env")) process.loadEnvFile(".env");
  const { runDailyForAllOrgs } = await import("../src/services/cron.service");
  const { db } = await import("../src/lib/db");
  console.table(await runDailyForAllOrgs());
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
