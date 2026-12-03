import { NextResponse } from "next/server";
import { ensureDbReady } from "@/db/bootstrap";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  adminPasscodeInfo,
  checkPasscode,
  clearLoginFailures,
  createAdminToken,
  isAdminAuthenticated,
  isRateLimited,
  recordLoginFailure,
} from "@/lib/admin-auth";
import { errorResponse } from "@/lib/errors";

export const dynamic = "force-dynamic";

function clientKey(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

function isHttps(req: Request) {
  return req.url.startsWith("https://") || req.headers.get("x-forwarded-proto") === "https";
}

export async function GET() {
  try {
    await ensureDbReady();
    return NextResponse.json({
      authenticated: await isAdminAuthenticated(),
      defaultPasscode: adminPasscodeInfo().isDefault,
    });
  } catch (err) {
    return errorResponse(err);
  }
}

/** 管理員登入：驗證通行碼後寫入 HttpOnly 簽章 Cookie */
export async function POST(req: Request) {
  try {
    await ensureDbReady();
    const key = clientKey(req);
    if (isRateLimited(key)) {
      return NextResponse.json({ error: "嘗試次數過多，請 10 分鐘後再試" }, { status: 429 });
    }
    const body = (await req.json().catch(() => null)) as { passcode?: unknown } | null;
    const passcode = typeof body?.passcode === "string" ? body.passcode : "";
    if (!checkPasscode(passcode)) {
      recordLoginFailure(key);
      return NextResponse.json({ error: "通行碼錯誤" }, { status: 401 });
    }
    clearLoginFailures(key);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE, createAdminToken(), {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps(req),
      path: "/",
      maxAge: ADMIN_SESSION_MAX_AGE,
    });
    return res;
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE);
  return res;
}
