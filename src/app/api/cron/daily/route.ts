import { NextResponse } from "next/server";
import { runDailyForAllOrgs } from "@/services/cron.service";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Chamado pelo Vercel Cron (vercel.json) todo dia.
 * A Vercel envia "Authorization: Bearer <CRON_SECRET>" automaticamente.
 * Teste local: curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/daily
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const startedAt = Date.now();
  const results = await runDailyForAllOrgs();
  return NextResponse.json({ ok: true, ms: Date.now() - startedAt, results });
}
