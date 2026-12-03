import { NextResponse } from "next/server";
import { ensureDbReady } from "@/db/bootstrap";
import { requireAdmin } from "@/lib/admin-auth";
import { errorResponse } from "@/lib/errors";
import { buildAdminOverview } from "@/lib/team-state";

export const dynamic = "force-dynamic";

/**
 * 管理後台：所有隊伍的闖關進度（含目前題目與答案）
 * ?meta=1 時不附圖片，供前端輪詢同步使用
 */
export async function GET(req: Request) {
  try {
    await ensureDbReady();
    await requireAdmin();
    const metaOnly = new URL(req.url).searchParams.get("meta") === "1";
    return NextResponse.json(await buildAdminOverview(!metaOnly));
  } catch (err) {
    return errorResponse(err);
  }
}
