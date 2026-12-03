import { createHash } from "crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { stage1Photos, stage2Questions, stage3Photos, stage4Songs, stageProgress, teams } from "@/db/schema";
import { HttpError } from "./errors";
import {
  STAGE_NUMBERS,
  partLabel,
  type AdminOverview,
  type AdminStageInfo,
  type AdminTeamInfo,
  type PhotoPart,
  type PublicStage,
  type Stage1Item,
  type Stage2Item,
  type Stage3Item,
  type Stage4Item,
  type StageNumber,
  type TeamMeta,
  type TeamState,
  type TimerState,
} from "./types";

type ProgressRow = typeof stageProgress.$inferSelect;
type TeamRow = typeof teams.$inferSelect;
type Stage1Row = typeof stage1Photos.$inferSelect;
type Stage2Row = typeof stage2Questions.$inferSelect;
type Stage3Row = typeof stage3Photos.$inferSelect;
type Stage4Row = typeof stage4Songs.$inferSelect;

export const DEFAULT_TIMER_MS = 60_000;

export function parseTeamId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "無效的隊伍編號");
  return id;
}

export function isStageNumber(value: unknown): value is StageNumber {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

export async function getTeamOrThrow(teamId: number): Promise<TeamRow> {
  const [team] = await db.select().from(teams).where(eq(teams.id, teamId));
  if (!team) throw new HttpError(404, "找不到這個隊伍，請重新建立隊伍");
  return team;
}

/** 確保四個關卡的紀錄列都存在 */
export async function ensureProgress(teamId: number) {
  await db
    .insert(stageProgress)
    .values(STAGE_NUMBERS.map((stage) => ({ teamId, stage })))
    .onConflictDoNothing();
}

export async function getProgress(teamId: number): Promise<ProgressRow[]> {
  await ensureProgress(teamId);
  return db.select().from(stageProgress).where(eq(stageProgress.teamId, teamId));
}

async function getBankStats() {
  const result = await db.execute(sql`
    SELECT
      (SELECT count(*)::int FROM stage1_photos) AS s1,
      (SELECT count(*)::int FROM stage2_questions) AS s2,
      (SELECT count(*)::int FROM stage3_photos) AS s3,
      (SELECT count(*)::int FROM stage4_songs) AS s4,
      (SELECT count(*)::int FROM stage1_photos WHERE is_sample) AS p1,
      (SELECT count(*)::int FROM stage2_questions WHERE is_sample) AS p2,
      (SELECT count(*)::int FROM stage3_photos WHERE is_sample) AS p3,
      (SELECT count(*)::int FROM stage4_songs WHERE is_sample) AS p4
  `);
  const row = (result as unknown as { rows: Record<string, number>[] }).rows[0];
  return {
    sizes: [Number(row.s1), Number(row.s2), Number(row.s3), Number(row.s4)],
    samples: [Number(row.p1), Number(row.p2), Number(row.p3), Number(row.p4)],
  };
}

function toTimer(row: ProgressRow): TimerState | null {
  if (row.timerDurationMs == null) return null;
  const endsAt = row.timerEndsAt ? row.timerEndsAt.getTime() : null;
  const running = endsAt != null;
  const remainingMs = running
    ? Math.max(0, endsAt - Date.now())
    : (row.timerRemainingMs ?? row.timerDurationMs);
  return {
    durationMs: row.timerDurationMs,
    remainingMs,
    endsAt: endsAt != null ? new Date(endsAt).toISOString() : null,
    running,
  };
}

function rowKey(row: ProgressRow) {
  return [
    row.teamId,
    row.stage,
    row.status,
    row.attempts,
    row.currentItemId,
    row.timerEndsAt?.getTime() ?? null,
    row.timerRemainingMs,
    row.timerDurationMs,
    row.passedAt?.getTime() ?? null,
    row.updatedAt.getTime(),
  ];
}

function hash(value: unknown) {
  return createHash("sha1").update(JSON.stringify(value)).digest("hex").slice(0, 16);
}

function isUnlocked(stage: number, rows: ProgressRow[]) {
  if (stage === 1) return true;
  return rows.find((r) => r.stage === stage - 1)?.status === "passed";
}

async function fetchItems(rows: ProgressRow[]) {
  const idOf = (stage: number) => rows.find((r) => r.stage === stage)?.currentItemId ?? null;
  const [id1, id2, id3, id4] = [idOf(1), idOf(2), idOf(3), idOf(4)];
  const [p1, p2, p3, p4] = await Promise.all([
    id1 ? db.select().from(stage1Photos).where(eq(stage1Photos.id, id1)) : Promise.resolve([] as Stage1Row[]),
    id2 ? db.select().from(stage2Questions).where(eq(stage2Questions.id, id2)) : Promise.resolve([] as Stage2Row[]),
    id3 ? db.select().from(stage3Photos).where(eq(stage3Photos.id, id3)) : Promise.resolve([] as Stage3Row[]),
    id4 ? db.select().from(stage4Songs).where(eq(stage4Songs.id, id4)) : Promise.resolve([] as Stage4Row[]),
  ]);
  return { 1: p1[0] ?? null, 2: p2[0] ?? null, 3: p3[0] ?? null, 4: p4[0] ?? null } as const;
}

/** 玩家端看得到的題目資訊：Stage 02 不含答案，Stage 03 不含答案與完整照片，Stage 04 不含歌名 */
function toPublicItem(
  stage: StageNumber,
  item: Stage1Row | Stage2Row | Stage3Row | Stage4Row | null,
): Stage1Item | Stage2Item | Stage3Item | Stage4Item | null {
  if (!item) return null;
  if (stage === 1) {
    const row = item as Stage1Row;
    return { id: row.id, imageUrl: row.imageUrl, label: row.label, isSample: row.isSample };
  }
  if (stage === 2) {
    const row = item as Stage2Row;
    return { id: row.id, category: row.category, isSample: row.isSample };
  }
  if (stage === 3) {
    const row = item as Stage3Row;
    return {
      id: row.id,
      imageUrl: row.imageUrl,
      part: row.part as PhotoPart,
      partLabel: row.partLabel,
      isSample: row.isSample,
    };
  }
  const row = item as Stage4Row;
  return { id: row.id, emoji: row.emoji, lyric: row.lyric, isSample: row.isSample };
}

/** 玩家端完整狀態 */
export async function buildTeamState(teamId: number): Promise<TeamState> {
  const team = await getTeamOrThrow(teamId);
  const [rows, stats] = await Promise.all([getProgress(teamId), getBankStats()]);
  const items = await fetchItems(rows);

  const stages: PublicStage[] = STAGE_NUMBERS.map((stage) => {
    const row = rows.find((r) => r.stage === stage);
    return {
      stage,
      status: row?.status ?? "pending",
      attempts: row?.attempts ?? 0,
      currentItemId: row?.currentItemId ?? null,
      item: toPublicItem(stage, items[stage]),
      timer: stage === 2 && row ? toTimer(row) : null,
      passedAt: row?.passedAt?.toISOString() ?? null,
      updatedAt: row?.updatedAt.toISOString() ?? new Date(0).toISOString(),
      unlocked: isUnlocked(stage, rows),
      bankSize: stats.sizes[stage - 1],
    };
  });

  return {
    team: { id: team.id, number: team.teamNumber, name: team.name },
    stages,
    version: hash({
      t: [team.teamNumber, team.name],
      b: stats.sizes,
      r: rows.map(rowKey),
    }),
    serverTime: Date.now(),
  };
}

/** 玩家端輕量狀態（輪詢同步用，不含圖片） */
export async function buildTeamMeta(teamId: number): Promise<TeamMeta> {
  const team = await getTeamOrThrow(teamId);
  const [rows, stats] = await Promise.all([getProgress(teamId), getBankStats()]);
  return {
    team: { id: team.id, number: team.teamNumber, name: team.name },
    stages: STAGE_NUMBERS.map((stage) => {
      const row = rows.find((r) => r.stage === stage);
      return {
        stage,
        status: row?.status ?? "pending",
        attempts: row?.attempts ?? 0,
        currentItemId: row?.currentItemId ?? null,
        unlocked: isUnlocked(stage, rows),
        bankSize: stats.sizes[stage - 1],
      };
    }),
    version: hash({
      t: [team.teamNumber, team.name],
      b: stats.sizes,
      r: rows.map(rowKey),
    }),
    serverTime: Date.now(),
  };
}

function toAdminStage(
  stage: StageNumber,
  row: ProgressRow | undefined,
  item: Stage1Row | Stage2Row | Stage3Row | Stage4Row | null,
): AdminStageInfo {
  const base = {
    stage,
    status: row?.status ?? "pending",
    attempts: row?.attempts ?? 0,
    currentItemId: row?.currentItemId ?? null,
    timer: stage === 2 && row ? toTimer(row) : null,
    passedAt: row?.passedAt?.toISOString() ?? null,
    updatedAt: row?.updatedAt.toISOString() ?? new Date(0).toISOString(),
  };
  if (!item) {
    return { ...base, itemLabel: null, itemSubtitle: null, itemImage: null, fullImageUrl: null, part: null };
  }
  if (stage === 1) {
    const r = item as Stage1Row;
    return { ...base, itemLabel: r.label || `照片 #${r.id}`, itemSubtitle: null, itemImage: r.imageUrl, fullImageUrl: null, part: null };
  }
  if (stage === 2) {
    const r = item as Stage2Row;
    return { ...base, itemLabel: r.word, itemSubtitle: null, itemImage: null, fullImageUrl: null, part: null };
  }
  if (stage === 3) {
    const r = item as Stage3Row;
    return {
      ...base,
      itemLabel: r.answer,
      itemSubtitle: null,
      itemImage: r.imageUrl,
      fullImageUrl: r.fullImageUrl,
      part: partLabel(r.part as PhotoPart, r.partLabel),
    };
  }
  const r = item as Stage4Row;
  return {
    ...base,
    itemLabel: r.title,
    itemSubtitle: r.artist ?? null,
    itemImage: null,
    fullImageUrl: null,
    part: null,
  };
}

/** 管理員／關主視角：包含目前題目的答案 */
export async function buildAdminTeam(teamId: number): Promise<AdminTeamInfo> {
  const team = await getTeamOrThrow(teamId);
  const rows = await getProgress(teamId);
  const items = await fetchItems(rows);
  return {
    id: team.id,
    number: team.teamNumber,
    name: team.name,
    createdAt: team.createdAt.toISOString(),
    stages: STAGE_NUMBERS.map((stage) =>
      toAdminStage(stage, rows.find((r) => r.stage === stage), items[stage]),
    ),
  };
}

/** 管理後台總覽：所有隊伍的進度。includeImages=false 時不附圖片（輪詢同步用） */
export async function buildAdminOverview(includeImages = true): Promise<AdminOverview> {
  const [allTeams, allRows, stats] = await Promise.all([
    db.select().from(teams).orderBy(teams.teamNumber),
    db.select().from(stageProgress),
    getBankStats(),
  ]);

  const idsOf = (stage: number) =>
    [...new Set(allRows.filter((r) => r.stage === stage && r.currentItemId != null).map((r) => r.currentItemId as number))];
  const [ids1, ids2, ids3, ids4] = [idsOf(1), idsOf(2), idsOf(3), idsOf(4)];
  const [p1, p2, p3, p4] = includeImages
    ? await Promise.all([
        ids1.length ? db.select().from(stage1Photos).where(inArray(stage1Photos.id, ids1)) : Promise.resolve([] as Stage1Row[]),
        ids2.length ? db.select().from(stage2Questions).where(inArray(stage2Questions.id, ids2)) : Promise.resolve([] as Stage2Row[]),
        ids3.length ? db.select().from(stage3Photos).where(inArray(stage3Photos.id, ids3)) : Promise.resolve([] as Stage3Row[]),
        ids4.length ? db.select().from(stage4Songs).where(inArray(stage4Songs.id, ids4)) : Promise.resolve([] as Stage4Row[]),
      ])
    : ([[], [], [], []] as [Stage1Row[], Stage2Row[], Stage3Row[], Stage4Row[]]);
  const maps = {
    1: new Map(p1.map((r) => [r.id, r])),
    2: new Map(p2.map((r) => [r.id, r])),
    3: new Map(p3.map((r) => [r.id, r])),
    4: new Map(p4.map((r) => [r.id, r])),
  };

  const teamList: AdminTeamInfo[] = allTeams.map((team) => ({
    id: team.id,
    number: team.teamNumber,
    name: team.name,
    createdAt: team.createdAt.toISOString(),
    stages: STAGE_NUMBERS.map((stage) => {
      const row = allRows.find((r) => r.teamId === team.id && r.stage === stage);
      const item = row?.currentItemId != null ? (maps[stage].get(row.currentItemId) ?? null) : null;
      return toAdminStage(stage, row, item);
    }),
  }));

  const teamsOut: AdminTeamInfo[] = includeImages
    ? teamList
    : teamList.map((team) => ({
        ...team,
        stages: team.stages.map((stage) => ({ ...stage, itemImage: null, fullImageUrl: null })),
      }));

  return {
    teams: teamsOut,
    counts: {
      teams: allTeams.length,
      stage1: stats.sizes[0],
      stage2: stats.sizes[1],
      stage3: stats.sizes[2],
      stage4: stats.sizes[3],
      samples: { stage1: stats.samples[0], stage2: stats.samples[1], stage3: stats.samples[2], stage4: stats.samples[3] },
    },
    version: hash({
      t: allTeams.map((t) => [t.id, t.teamNumber, t.name]),
      b: stats.sizes,
      p: stats.samples,
      r: allRows.map(rowKey),
    }),
    serverTime: Date.now(),
  };
}
