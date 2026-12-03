import { eq, sql } from "drizzle-orm";
import { db } from "./index";
import { appMeta, stage1Photos, stage2Questions, stage3Photos, stage4Songs, type PhotoPart } from "./schema";
import { SAMPLE_STAGE1, SAMPLE_STAGE2, SAMPLE_STAGE3, SAMPLE_STAGE4 } from "./samples";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const globalForBootstrap = globalThis as typeof globalThis & {
  __cpcDbReady?: Promise<void>;
};

const SAMPLES_FLAG = "samples_seeded";

/**
 * 確保資料表存在。每一個行程只會執行一次。
 * 這讓系統部署到任何 PostgreSQL 都能直接運作，不必另外手動跑 migration。
 */
export function ensureDbReady(): Promise<void> {
  if (!globalForBootstrap.__cpcDbReady) {
    globalForBootstrap.__cpcDbReady = bootstrap().catch((err) => {
      globalForBootstrap.__cpcDbReady = undefined;
      throw err;
    });
  }
  return globalForBootstrap.__cpcDbReady;
}

async function bootstrap() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS teams (
      id serial PRIMARY KEY,
      team_number integer NOT NULL UNIQUE,
      name text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS stage_progress (
      id serial PRIMARY KEY,
      team_id integer NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      stage integer NOT NULL,
      status text NOT NULL DEFAULT 'pending',
      attempts integer NOT NULL DEFAULT 0,
      current_item_id integer,
      timer_ends_at timestamptz,
      timer_remaining_ms integer,
      timer_duration_ms integer,
      passed_at timestamptz,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS stage_progress_team_stage_idx
    ON stage_progress (team_id, stage)
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS stage1_photos (
      id serial PRIMARY KEY,
      image_url text NOT NULL,
      label text NOT NULL DEFAULT '',
      is_sample boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS stage2_questions (
      id serial PRIMARY KEY,
      word text NOT NULL,
      category text NOT NULL DEFAULT '',
      is_sample boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS stage3_photos (
      id serial PRIMARY KEY,
      image_url text NOT NULL,
      full_image_url text,
      part text NOT NULL DEFAULT 'other',
      part_label text NOT NULL DEFAULT '',
      answer text NOT NULL,
      is_sample boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS app_meta (
      key text PRIMARY KEY,
      value text NOT NULL
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS stage4_songs (
      id serial PRIMARY KEY,
      emoji text NOT NULL DEFAULT '',
      lyric text NOT NULL DEFAULT '',
      title text NOT NULL,
      artist text,
      category text NOT NULL DEFAULT '',
      difficulty integer NOT NULL DEFAULT 2,
      is_sample boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  // 首次啟動時載入範例內容（之後即使管理員刪除也不會再自動載入）
  await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(1225)`);
    const flag = await tx.select().from(appMeta).where(eq(appMeta.key, SAMPLES_FLAG));
    if (flag.length > 0) return;
    const counts = await tx.execute(sql`
      SELECT
        (SELECT count(*)::int FROM stage1_photos) AS s1,
        (SELECT count(*)::int FROM stage2_questions) AS s2,
        (SELECT count(*)::int FROM stage3_photos) AS s3,
        (SELECT count(*)::int FROM stage4_songs) AS s4
    `);
    const row = (counts as unknown as { rows: { s1: number; s2: number; s3: number; s4: number }[] }).rows[0];
    await insertSamples(tx, row);
    await tx.insert(appMeta).values({ key: SAMPLES_FLAG, value: new Date().toISOString() }).onConflictDoNothing();
  });
}

/** 寫入範例內容，已存在的項目會略過（各題庫各自判斷是否為空，方便單獨補齊） */
export async function insertSamples(
  tx: Tx,
  counts?: { s1: number; s2: number; s3: number; s4: number },
) {
  const c =
    counts ??
    ((
      await tx.execute(sql`
        SELECT
          (SELECT count(*)::int FROM stage1_photos) AS s1,
          (SELECT count(*)::int FROM stage2_questions) AS s2,
          (SELECT count(*)::int FROM stage3_photos) AS s3,
          (SELECT count(*)::int FROM stage4_songs) AS s4
      `)
    ) as unknown as { rows: { s1: number; s2: number; s3: number; s4: number }[] }).rows[0];

  const rows1: { imageUrl: string; label: string; isSample: boolean }[] = [];
  if (Number(c.s1) === 0) {
    const existing1 = new Set((await tx.select({ u: stage1Photos.imageUrl }).from(stage1Photos)).map((r) => r.u));
    rows1.push(
      ...SAMPLE_STAGE1.filter((s) => !existing1.has(s.imageUrl)).map((s) => ({
        imageUrl: s.imageUrl,
        label: s.label,
        isSample: true,
      })),
    );
    if (rows1.length > 0) await tx.insert(stage1Photos).values(rows1);
  }

  const rows2: { word: string; category: string; isSample: boolean }[] = [];
  if (Number(c.s2) === 0) {
    const existing2 = new Set(
      (await tx.select({ w: stage2Questions.word }).from(stage2Questions)).map((r) => r.w.toLowerCase()),
    );
    rows2.push(
      ...SAMPLE_STAGE2.filter((s) => !existing2.has(s.word.toLowerCase())).map((s) => ({
        word: s.word,
        category: s.category,
        isSample: true,
      })),
    );
    if (rows2.length > 0) await tx.insert(stage2Questions).values(rows2);
  }

  const rows3: {
    imageUrl: string;
    fullImageUrl: string | null;
    part: PhotoPart;
    partLabel: string;
    answer: string;
    isSample: boolean;
  }[] = [];
  if (Number(c.s3) === 0) {
    const existing3 = new Set((await tx.select({ u: stage3Photos.imageUrl }).from(stage3Photos)).map((r) => r.u));
    rows3.push(
      ...SAMPLE_STAGE3.filter((s) => !existing3.has(s.imageUrl)).map((s) => ({
        imageUrl: s.imageUrl,
        fullImageUrl: s.fullImageUrl,
        part: s.part,
        partLabel: s.partLabel,
        answer: s.answer,
        isSample: true,
      })),
    );
    if (rows3.length > 0) await tx.insert(stage3Photos).values(rows3);
  }

  const rows4: {
    emoji: string;
    lyric: string;
    title: string;
    artist: string | null;
    category: string;
    difficulty: number;
    isSample: boolean;
  }[] = [];
  if (Number(c.s4) === 0) {
    const existing4 = new Set(
      (await tx.select({ t: stage4Songs.title }).from(stage4Songs)).map((r) => r.t.toLowerCase()),
    );
    rows4.push(
      ...SAMPLE_STAGE4.filter((s) => !existing4.has(s.title.toLowerCase())).map((s) => ({
        emoji: s.emoji,
        lyric: s.lyric,
        title: s.title,
        artist: s.artist ?? null,
        category: s.category,
        difficulty: s.difficulty,
        isSample: true,
      })),
    );
    if (rows4.length > 0) await tx.insert(stage4Songs).values(rows4);
  }

  return { stage1: rows1.length, stage2: rows2.length, stage3: rows3.length, stage4: rows4.length };
}
