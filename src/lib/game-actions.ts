import { randomInt } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { stage1Photos, stage2Questions, stage3Photos, stage4Songs, stageProgress } from "@/db/schema";
import { HttpError } from "./errors";
import { DEFAULT_TIMER_MS, buildTeamState, getProgress, getTeamOrThrow } from "./team-state";
import type { StageNumber, TeamState } from "./types";

async function listItemIds(stage: StageNumber): Promise<number[]> {
  if (stage === 1) return (await db.select({ id: stage1Photos.id }).from(stage1Photos)).map((r) => r.id);
  if (stage === 2) return (await db.select({ id: stage2Questions.id }).from(stage2Questions)).map((r) => r.id);
  if (stage === 3) return (await db.select({ id: stage3Photos.id }).from(stage3Photos)).map((r) => r.id);
  return (await db.select({ id: stage4Songs.id }).from(stage4Songs)).map((r) => r.id);
}

async function getStageRow(teamId: number, stage: StageNumber) {
  const rows = await getProgress(teamId);
  const row = rows.find((r) => r.stage === stage);
  if (!row) throw new HttpError(404, "找不到關卡紀錄");
  const previous = stage > 1 ? rows.find((r) => r.stage === stage - 1) : null;
  return { row, previous };
}

const EMPTY_BANK_MESSAGE: Record<StageNumber, string> = {
  1: "題庫目前沒有動作參考照片，請管理員先到後台上傳",
  2: "題庫目前沒有題目，請管理員先到後台新增",
  3: "題庫目前沒有照片，請管理員先到後台上傳",
  4: "題庫目前沒有歌曲，請管理員先到後台新增",
};

/** 隨機抽題：會避開目前這一題（題庫只有一題時才會重複抽到） */
export async function drawForTeam(teamId: number, stage: StageNumber): Promise<TeamState> {
  await getTeamOrThrow(teamId);
  const { row, previous } = await getStageRow(teamId, stage);

  if (stage > 1 && previous?.status !== "passed") {
    throw new HttpError(403, "請先完成上一關，才能進行這一關");
  }
  if (row.status === "passed") {
    throw new HttpError(409, "這一關已經通過");
  }

  const allIds = await listItemIds(stage);
  if (allIds.length === 0) throw new HttpError(409, EMPTY_BANK_MESSAGE[stage]);
  let candidates = allIds.filter((id) => id !== row.currentItemId);
  if (candidates.length === 0) candidates = allIds;
  const picked = candidates[randomInt(candidates.length)];

  const now = new Date();
  const timerFields =
    stage === 2
      ? {
          timerDurationMs: row.timerDurationMs ?? DEFAULT_TIMER_MS,
          timerRemainingMs: row.timerDurationMs ?? DEFAULT_TIMER_MS,
          timerEndsAt: null,
        }
      : {};

  await db
    .update(stageProgress)
    .set({
      status: "in_progress",
      attempts: row.attempts + 1,
      currentItemId: picked,
      passedAt: null,
      updatedAt: now,
      ...timerFields,
    })
    .where(eq(stageProgress.id, row.id));

  return buildTeamState(teamId);
}

export type TimerAction = "start" | "pause" | "reset" | "duration";

/** Stage 02 倒數計時：狀態存放在伺服器，重新整理頁面後會自動接續 */
export async function updateTimer(
  teamId: number,
  action: TimerAction,
  durationMs?: number,
): Promise<TeamState> {
  await getTeamOrThrow(teamId);
  const { row } = await getStageRow(teamId, 2);
  if (row.currentItemId == null) throw new HttpError(409, "請先抽取題目");

  const duration = row.timerDurationMs ?? DEFAULT_TIMER_MS;
  const now = new Date();
  let patch: Partial<typeof stageProgress.$inferInsert>;

  if (action === "start") {
    if (row.timerEndsAt) return buildTeamState(teamId);
    const remaining = row.timerRemainingMs ?? duration;
    patch = { timerDurationMs: duration, timerRemainingMs: remaining, timerEndsAt: new Date(now.getTime() + remaining) };
  } else if (action === "pause") {
    if (!row.timerEndsAt) return buildTeamState(teamId);
    patch = { timerRemainingMs: Math.max(0, row.timerEndsAt.getTime() - now.getTime()), timerEndsAt: null };
  } else if (action === "reset") {
    patch = { timerDurationMs: duration, timerRemainingMs: duration, timerEndsAt: null };
  } else if (action === "duration") {
    const next = Math.min(Math.max(Math.round(Number(durationMs) || 0), 15_000), 600_000);
    patch = { timerDurationMs: next, timerRemainingMs: next, timerEndsAt: null };
  } else {
    throw new HttpError(400, "無效的計時操作");
  }

  await db
    .update(stageProgress)
    .set({ ...patch, updatedAt: now })
    .where(eq(stageProgress.id, row.id));

  return buildTeamState(teamId);
}

export type JudgeDecision = "pass" | "retry" | "reset";

/** 關主／管理員手動判定 */
export async function judgeStage(
  teamId: number,
  stage: StageNumber,
  decision: JudgeDecision,
): Promise<TeamState> {
  await getTeamOrThrow(teamId);
  const { row } = await getStageRow(teamId, stage);
  const now = new Date();

  if (decision === "reset") {
    await db
      .update(stageProgress)
      .set({
        status: "pending",
        attempts: 0,
        currentItemId: null,
        timerEndsAt: null,
        timerRemainingMs: null,
        timerDurationMs: null,
        passedAt: null,
        updatedAt: now,
      })
      .where(eq(stageProgress.id, row.id));
    return buildTeamState(teamId);
  }

  if (row.currentItemId == null) {
    throw new HttpError(409, "這一關還沒有抽取題目，無法判定");
  }

  if (decision === "pass") {
    await db
      .update(stageProgress)
      .set({
        status: "passed",
        passedAt: now,
        timerEndsAt: null,
        timerRemainingMs: row.timerEndsAt
          ? Math.max(0, row.timerEndsAt.getTime() - now.getTime())
          : row.timerRemainingMs,
        updatedAt: now,
      })
      .where(eq(stageProgress.id, row.id));
  } else {
    await db
      .update(stageProgress)
      .set({
        status: "retry",
        passedAt: null,
        timerEndsAt: null,
        timerRemainingMs: row.timerDurationMs ?? null,
        updatedAt: now,
      })
      .where(eq(stageProgress.id, row.id));
  }

  return buildTeamState(teamId);
}

/** 重置整隊進度（重新開始） */
export async function resetTeamProgress(teamId: number): Promise<TeamState> {
  await getTeamOrThrow(teamId);
  await getProgress(teamId);
  await db
    .update(stageProgress)
    .set({
      status: "pending",
      attempts: 0,
      currentItemId: null,
      timerEndsAt: null,
      timerRemainingMs: null,
      timerDurationMs: null,
      passedAt: null,
      updatedAt: new Date(),
    })
    .where(eq(stageProgress.teamId, teamId));
  return buildTeamState(teamId);
}
