import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { ensureDbReady } from "@/db/bootstrap";
import { teams } from "@/db/schema";
import { errorResponse, HttpError } from "@/lib/errors";
import { buildTeamState } from "@/lib/team-state";

export const dynamic = "force-dynamic";

function parseNumber(value: unknown): number {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > 99) {
    throw new HttpError(400, "請選擇有效的隊伍編號（1～99）");
  }
  return number;
}

/** 查詢某個編號是否已經有隊伍（建立隊伍前先確認） */
export async function GET(req: Request) {
  try {
    await ensureDbReady();
    const number = parseNumber(new URL(req.url).searchParams.get("number"));
    const [team] = await db.select().from(teams).where(eq(teams.teamNumber, number));
    if (!team) return NextResponse.json({ exists: false }, { status: 404 });
    return NextResponse.json({ exists: true, state: await buildTeamState(team.id) });
  } catch (err) {
    return errorResponse(err);
  }
}

/** 建立隊伍；若編號已存在則接續既有紀錄 */
export async function POST(req: Request) {
  try {
    await ensureDbReady();
    const body = (await req.json().catch(() => null)) as { name?: unknown; number?: unknown } | null;
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name) throw new HttpError(400, "請輸入隊伍名稱");
    if (name.length > 24) throw new HttpError(400, "隊伍名稱請勿超過 24 個字");
    const number = parseNumber(body?.number);

    const inserted = await db
      .insert(teams)
      .values({ teamNumber: number, name })
      .onConflictDoNothing({ target: teams.teamNumber })
      .returning();

    let resumed = false;
    let team = inserted[0];
    if (!team) {
      const [existing] = await db.select().from(teams).where(eq(teams.teamNumber, number));
      if (!existing) throw new HttpError(500, "隊伍建立失敗，請再試一次");
      resumed = true;
      if (existing.name === name) {
        team = existing;
      } else {
        const [updated] = await db
          .update(teams)
          .set({ name, updatedAt: new Date() })
          .where(eq(teams.id, existing.id))
          .returning();
        team = updated;
      }
    }

    return NextResponse.json({ state: await buildTeamState(team.id), resumed });
  } catch (err) {
    return errorResponse(err);
  }
}
