import { desc, eq, ilike } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { ensureDbReady, insertSamples } from "@/db/bootstrap";
import { stage1Photos, stage2Questions, stage3Photos, stage4Songs } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { errorResponse, HttpError } from "@/lib/errors";
import type {
  ContentKind,
  PhotoPart,
  Stage1Photo,
  Stage2Question,
  Stage3Photo,
  Stage4Difficulty,
  Stage4Song,
} from "@/lib/types";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ kind: string }> };

const MAX_IMAGE_LENGTH = 3_500_000;
const NOT_FOUND = "找不到這個項目";

function isKind(value: string): value is ContentKind {
  return value === "stage1" || value === "stage2" || value === "stage3" || value === "stage4";
}

function parseDifficulty(value: unknown): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 3) return 2;
  return n;
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function image(value: unknown, required: boolean): string | null {
  if (typeof value !== "string" || value.length === 0) {
    if (required) throw new HttpError(400, "請上傳圖片");
    return null;
  }
  if (!value.startsWith("data:image/") && !value.startsWith("/samples/")) {
    throw new HttpError(400, "圖片格式不正確");
  }
  if (value.length > MAX_IMAGE_LENGTH) throw new HttpError(400, "圖片太大，請壓縮後再上傳");
  return value;
}

function isPart(value: unknown): value is PhotoPart {
  return value === "eyes" || value === "nose" || value === "mouth" || value === "other";
}

function parseId(value: unknown): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "無效的編號");
  return id;
}

const toStage1 = (row: typeof stage1Photos.$inferSelect): Stage1Photo => ({
  id: row.id,
  imageUrl: row.imageUrl,
  label: row.label,
  isSample: row.isSample,
  createdAt: row.createdAt.toISOString(),
});

const toStage2 = (row: typeof stage2Questions.$inferSelect): Stage2Question => ({
  id: row.id,
  word: row.word,
  category: row.category,
  isSample: row.isSample,
  createdAt: row.createdAt.toISOString(),
});

const toStage3 = (row: typeof stage3Photos.$inferSelect): Stage3Photo => ({
  id: row.id,
  imageUrl: row.imageUrl,
  fullImageUrl: row.fullImageUrl,
  part: row.part,
  partLabel: row.partLabel,
  answer: row.answer,
  isSample: row.isSample,
  createdAt: row.createdAt.toISOString(),
});

const toStage4 = (row: typeof stage4Songs.$inferSelect): Stage4Song => ({
  id: row.id,
  emoji: row.emoji,
  lyric: row.lyric,
  title: row.title,
  artist: row.artist,
  category: row.category,
  difficulty: row.difficulty as Stage4Difficulty,
  isSample: row.isSample,
  createdAt: row.createdAt.toISOString(),
});

async function list(
  kind: ContentKind,
): Promise<(Stage1Photo | Stage2Question | Stage3Photo | Stage4Song)[]> {
  if (kind === "stage1") {
    return (await db.select().from(stage1Photos).orderBy(desc(stage1Photos.id))).map(toStage1);
  }
  if (kind === "stage2") {
    return (await db.select().from(stage2Questions).orderBy(desc(stage2Questions.id))).map(toStage2);
  }
  if (kind === "stage3") {
    return (await db.select().from(stage3Photos).orderBy(desc(stage3Photos.id))).map(toStage3);
  }
  return (await db.select().from(stage4Songs).orderBy(desc(stage4Songs.id))).map(toStage4);
}

async function create(kind: ContentKind, body: Record<string, unknown>) {
  if (kind === "stage1") {
    const [row] = await db
      .insert(stage1Photos)
      .values({ imageUrl: image(body.imageUrl, true) as string, label: text(body.label, 40) })
      .returning();
    return toStage1(row);
  }

  if (kind === "stage2") {
    const word = text(body.word, 30);
    if (!word) throw new HttpError(400, "請輸入題目");
    const duplicate = await db
      .select({ id: stage2Questions.id })
      .from(stage2Questions)
      .where(ilike(stage2Questions.word, word))
      .limit(1);
    if (duplicate.length > 0) throw new HttpError(409, "這個題目已經在題庫裡了");
    const [row] = await db
      .insert(stage2Questions)
      .values({ word, category: text(body.category, 12) })
      .returning();
    return toStage2(row);
  }

  if (kind === "stage4") return createStage4(body);

  const answer = text(body.answer, 30);
  if (!answer) throw new HttpError(400, "請輸入這位同學的姓名");
  const part: PhotoPart = isPart(body.part) ? body.part : "other";
  const [row] = await db
    .insert(stage3Photos)
    .values({
      imageUrl: image(body.imageUrl, true) as string,
      fullImageUrl: image(body.fullImageUrl, false),
      part,
      partLabel: part === "other" ? text(body.partLabel, 12) : "",
      answer,
    })
    .returning();
  return toStage3(row);
}

/** Stage 04 歌曲 */
async function createStage4(body: Record<string, unknown>) {
  const title = text(body.title, 60);
  if (!title) throw new HttpError(400, "請輸入歌名");
  const lyric = text(body.lyric, 120);
  if (!lyric) throw new HttpError(400, "請輸入歌詞提示");
  const [row] = await db
    .insert(stage4Songs)
    .values({
      emoji: text(body.emoji, 20),
      lyric,
      title,
      artist: body.artist ? text(body.artist, 60) : null,
      category: text(body.category, 12),
      difficulty: parseDifficulty(body.difficulty),
    })
    .returning();
  return toStage4(row);
}

async function updateStage4(id: number, body: Record<string, unknown>) {
  const title = text(body.title, 60);
  if (!title) throw new HttpError(400, "請輸入歌名");
  const lyric = text(body.lyric, 120);
  if (!lyric) throw new HttpError(400, "請輸入歌詞提示");
  const patch: Partial<typeof stage4Songs.$inferInsert> = {
    title,
    emoji: text(body.emoji, 20),
    lyric,
    artist: body.artist ? text(body.artist, 60) : null,
    category: text(body.category, 12),
    difficulty: parseDifficulty(body.difficulty),
  };
  const [row] = await db.update(stage4Songs).set(patch).where(eq(stage4Songs.id, id)).returning();
  if (!row) throw new HttpError(404, NOT_FOUND);
  return toStage4(row);
}

/** 批次新增題目：一行一題，自動略過重複 */
async function createManyWords(body: Record<string, unknown>): Promise<Stage2Question[]> {
  const existing = new Set(
    (await db.select({ word: stage2Questions.word }).from(stage2Questions)).map((r) => r.word.toLowerCase()),
  );
  const seen = new Set<string>();
  const category = text(body.category, 12);
  const rows: { word: string; category: string }[] = [];
  for (const raw of body.words as unknown[]) {
    const word = text(raw, 30);
    if (!word) continue;
    const key = word.toLowerCase();
    if (existing.has(key) || seen.has(key)) continue;
    seen.add(key);
    rows.push({ word, category });
  }
  if (rows.length === 0) throw new HttpError(409, "沒有可新增的題目（可能都已經存在）");
  const inserted = await db.insert(stage2Questions).values(rows).returning();
  return inserted.map(toStage2);
}

async function update(kind: ContentKind, body: Record<string, unknown>) {
  const id = parseId(body.id);

  if (kind === "stage1") {
    const [row] = await db
      .update(stage1Photos)
      .set({ label: text(body.label, 40) })
      .where(eq(stage1Photos.id, id))
      .returning();
    if (!row) throw new HttpError(404, NOT_FOUND);
    return toStage1(row);
  }

  if (kind === "stage2") {
    const word = text(body.word, 30);
    if (!word) throw new HttpError(400, "請輸入題目");
    const [row] = await db
      .update(stage2Questions)
      .set({ word, category: text(body.category, 12) })
      .where(eq(stage2Questions.id, id))
      .returning();
    if (!row) throw new HttpError(404, NOT_FOUND);
    return toStage2(row);
  }

  if (kind === "stage4") return updateStage4(id, body);

  const answer = text(body.answer, 30);
  if (!answer) throw new HttpError(400, "請輸入這位同學的姓名");
  const patch: Partial<typeof stage3Photos.$inferInsert> = { answer };
  if (isPart(body.part)) {
    patch.part = body.part;
    patch.partLabel = body.part === "other" ? text(body.partLabel, 12) : "";
  }
  const [row] = await db.update(stage3Photos).set(patch).where(eq(stage3Photos.id, id)).returning();
  if (!row) throw new HttpError(404, NOT_FOUND);
  return toStage3(row);
}

async function remove(kind: ContentKind, id: number) {
  const deleted =
    kind === "stage1"
      ? await db.delete(stage1Photos).where(eq(stage1Photos.id, id)).returning({ id: stage1Photos.id })
      : kind === "stage2"
        ? await db.delete(stage2Questions).where(eq(stage2Questions.id, id)).returning({ id: stage2Questions.id })
        : kind === "stage3"
          ? await db.delete(stage3Photos).where(eq(stage3Photos.id, id)).returning({ id: stage3Photos.id })
          : await db.delete(stage4Songs).where(eq(stage4Songs.id, id)).returning({ id: stage4Songs.id });
  if (deleted.length === 0) throw new HttpError(404, NOT_FOUND);
}

async function removeSamples() {
  const s1 = await db.delete(stage1Photos).where(eq(stage1Photos.isSample, true)).returning({ id: stage1Photos.id });
  const s2 = await db
    .delete(stage2Questions)
    .where(eq(stage2Questions.isSample, true))
    .returning({ id: stage2Questions.id });
  const s3 = await db.delete(stage3Photos).where(eq(stage3Photos.isSample, true)).returning({ id: stage3Photos.id });
  const s4 = await db.delete(stage4Songs).where(eq(stage4Songs.isSample, true)).returning({ id: stage4Songs.id });
  return { stage1: s1.length, stage2: s2.length, stage3: s3.length, stage4: s4.length };
}

/** GET /api/admin/content/:kind  列出題庫內容 */
export async function GET(_req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    await requireAdmin();
    const { kind } = await params;
    if (!isKind(kind)) throw new HttpError(404, "找不到這個題庫");
    return NextResponse.json({ items: await list(kind) });
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * POST /api/admin/content/:kind             新增一筆
 * POST /api/admin/content/stage2 { words }  批次新增題目
 * POST /api/admin/content/samples           載入範例內容
 */
export async function POST(req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    await requireAdmin();
    const { kind } = await params;

    if (kind === "samples") {
      const added = await db.transaction((tx) => insertSamples(tx));
      return NextResponse.json({ added });
    }
    if (!isKind(kind)) throw new HttpError(404, "找不到這個題庫");

    if (Number(req.headers.get("content-length") || 0) > 6_000_000) {
      throw new HttpError(413, "上傳的內容太大，請壓縮後再試");
    }
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) throw new HttpError(400, "資料格式不正確");

    if (kind === "stage2" && Array.isArray(body.words)) {
      return NextResponse.json({ items: await createManyWords(body) });
    }
    return NextResponse.json({ item: await create(kind, body) });
  } catch (err) {
    return errorResponse(err);
  }
}

/** PATCH /api/admin/content/:kind  { id, ...欄位 }  修改 */
export async function PATCH(req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    await requireAdmin();
    const { kind } = await params;
    if (!isKind(kind)) throw new HttpError(404, "找不到這個題庫");
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) throw new HttpError(400, "資料格式不正確");
    return NextResponse.json({ item: await update(kind, body) });
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * DELETE /api/admin/content/:kind?id=123  刪除一筆
 * DELETE /api/admin/content/samples       刪除全部範例內容
 */
export async function DELETE(req: Request, { params }: Context) {
  try {
    await ensureDbReady();
    await requireAdmin();
    const { kind } = await params;
    if (kind === "samples") {
      return NextResponse.json({ removed: await removeSamples() });
    }
    if (!isKind(kind)) throw new HttpError(404, "找不到這個題庫");
    const id = parseId(new URL(req.url).searchParams.get("id"));
    await remove(kind, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
