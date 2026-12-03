import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { ensureDbReady } from "@/db/bootstrap";
import { teams } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { errorResponse, HttpError } from "@/lib/errors";
import { judgeStage, resetTeamProgress } from "@/lib/game-actions";
import { buildAdminTeam, isStageNumber, parseTeamId } from "@/lib/team-state";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ teamId: string }> };

/** 關主／管理員視角：包含目前題目的答案 */
export async function GET(_req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    await requireAdmin();
    const { teamId } = await params;
    return NextResponse.json({ team: await buildAdminTeam(parseTeamId(teamId)) });
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * POST { action: "judge", stage, decision: "pass" | "retry" | "reset" }  手動判定
 * POST { action: "reset" }                                             重置整隊進度
 */
export async function POST(req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    await requireAdmin();
    const { teamId: raw } = await params;
    const teamId = parseTeamId(raw);
    const body = (await req.json().catch(() => null)) as {
      action?: unknown;
      stage?: unknown;
      decision?: unknown;
    } | null;

    if (body?.action === "reset") {
      return NextResponse.json({ state: await resetTeamProgress(teamId) });
    }

    if (body?.action === "judge") {
      if (!isStageNumber(body.stage)) throw new HttpError(400, "無效的關卡");
      const decision = body.decision;
      if (decision !== "pass" && decision !== "retry" && decision !== "reset") {
        throw new HttpError(400, "無效的判定");
      }
      return NextResponse.json({ state: await judgeStage(teamId, body.stage, decision) });
    }

    throw new HttpError(400, "無效的操作");
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    await requireAdmin();
    const { teamId: raw } = await params;
    const teamId = parseTeamId(raw);
    const deleted = await db.delete(teams).where(eq(teams.id, teamId)).returning({ id: teams.id });
    if (deleted.length === 0) throw new HttpError(404, "找不到這個隊伍");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
