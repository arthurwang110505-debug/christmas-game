import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { ensureDbReady } from "@/db/bootstrap";
import { stage2Questions, stageProgress } from "@/db/schema";
import { errorResponse, HttpError } from "@/lib/errors";
import { drawForTeam, updateTimer } from "@/lib/game-actions";
import { buildTeamMeta, isStageNumber, parseTeamId } from "@/lib/team-state";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ teamId: string; action: string }> };

/**
 * GET  /api/teams/:id/meta  輕量狀態（輪詢同步用）
 * GET  /api/teams/:id/word  Stage 02 目前題目（畫手按住顯示時才會呼叫）
 */
export async function GET(_req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    const { teamId: raw, action } = await params;
    const teamId = parseTeamId(raw);

    if (action === "meta") {
      return NextResponse.json({ meta: await buildTeamMeta(teamId) });
    }

    if (action === "word") {
      const [row] = await db
        .select()
        .from(stageProgress)
        .where(and(eq(stageProgress.teamId, teamId), eq(stageProgress.stage, 2)));
      if (!row?.currentItemId) throw new HttpError(404, "尚未抽取題目");
      const [question] = await db
        .select()
        .from(stage2Questions)
        .where(eq(stage2Questions.id, row.currentItemId));
      if (!question) throw new HttpError(404, "題目已不存在，請重新抽題");
      return NextResponse.json({ word: question.word, category: question.category });
    }

    throw new HttpError(404, "找不到這個功能");
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * POST /api/teams/:id/draw   { stage }            隨機抽題
 * POST /api/teams/:id/timer  { action, durationMs } Stage 02 倒數計時
 */
export async function POST(req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    const { teamId: raw, action } = await params;
    const teamId = parseTeamId(raw);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    if (action === "draw") {
      if (!isStageNumber(body.stage)) throw new HttpError(400, "無效的關卡");
      return NextResponse.json({ state: await drawForTeam(teamId, body.stage) });
    }

    if (action === "timer") {
      return NextResponse.json({
        state: await updateTimer(teamId, body.action as Parameters<typeof updateTimer>[1], Number(body.durationMs)),
      });
    }

    throw new HttpError(404, "找不到這個功能");
  } catch (err) {
    return errorResponse(err);
  }
}
