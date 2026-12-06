import { db } from "@/db";
import { sql } from "drizzle-orm";
import { isDatabaseConnectionError, isMissingDatabaseUrl } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch (err) {
    // reason 只說明「哪一類問題」，不含連線字串等敏感資訊，方便關主快速排查
    const reason = isMissingDatabaseUrl(err)
      ? "missing_database_url"
      : isDatabaseConnectionError(err)
        ? "database_unreachable"
        : "unknown_error";
    return Response.json({ ok: false, reason }, { status: 500 });
  }
}
