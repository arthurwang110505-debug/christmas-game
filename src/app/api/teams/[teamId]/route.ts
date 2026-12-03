import { NextResponse } from "next/server";
import { ensureDbReady } from "@/db/bootstrap";
import { errorResponse } from "@/lib/errors";
import { resetTeamProgress } from "@/lib/game-actions";
import { buildTeamState, parseTeamId } from "@/lib/team-state";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ teamId: string }> };

/** 隊伍完整狀態（玩家視角，不含答案） */
export async function GET(_req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    const { teamId } = await params;
    return NextResponse.json({ state: await buildTeamState(parseTeamId(teamId)) });
  } catch (err) {
    return errorResponse(err);
  }
}

/** 重新開始：重置這一隊所有關卡的進度 */
export async function POST(_req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    const { teamId } = await params;
    return NextResponse.json({ state: await resetTeamProgress(parseTeamId(teamId)) });
  } catch (err) {
    return errorResponse(err);
  }
}
