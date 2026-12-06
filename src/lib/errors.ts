import { NextResponse } from "next/server";

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

/**
 * 資料庫連線相關錯誤的分類：只用於決定回傳給前端的訊息，不會外洩連線字串等敏感資訊。
 * 真正的錯誤細節仍會寫入伺服器日誌，方便關主／管理員排查。
 */
const MISSING_DATABASE_URL_HINTS = [
  "DATABASE_URL is required",
  "DATABASE_URL is not set",
  "DATABASE_URL 未設定",
];

/** pg 連線層錯誤碼：連線被拒、逾時、DNS 失敗、密碼錯誤、資料庫不存在等 */
const DATABASE_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "28P01", // invalid_password（密碼錯誤）
  "3D000", // invalid_catalog_name（資料庫不存在）
  "57P03", // cannot_connect_now（Supabase 暫停／喚醒中）
  "08000",
  "08001",
  "08003",
  "08006", // 連線例外
  "53300", // too_many_connections
]);

const DATABASE_CONNECTION_HINTS = [
  "Connection terminated",
  "Connection Timeout",
  "password authentication failed",
  "terminating connection",
  "Connection closed",
  "socket hang up",
  "SASL",
  "getaddrinfo",
];

/**
 * Drizzle 會把底層錯誤包一層（原始錯誤放在 `cause`），所以要沿著 cause 鏈往下找
 * 錯誤碼與訊息，否則連線類錯誤會被誤判成未知錯誤。
 */
function* errorChain(err: unknown): Generator<unknown> {
  let current: unknown = err;
  const seen = new Set<unknown>();
  while (current != null && !seen.has(current)) {
    seen.add(current);
    yield current;
    current =
      typeof current === "object" && "cause" in current
        ? (current as { cause?: unknown }).cause
        : undefined;
  }
}

function errorCode(err: unknown): string | undefined {
  for (const item of errorChain(err)) {
    if (typeof item === "object" && item !== null && "code" in item) {
      const code = (item as { code?: unknown }).code;
      if (typeof code === "string") return code;
    }
  }
  return undefined;
}

function errorMessage(err: unknown): string {
  const parts: string[] = [];
  for (const item of errorChain(err)) {
    if (item instanceof Error) parts.push(item.message);
    else if (typeof item === "string") parts.push(item);
  }
  return parts.join(" ");
}

/** DATABASE_URL 未設定（部署環境漏設環境變數） */
export function isMissingDatabaseUrl(err: unknown): boolean {
  const message = errorMessage(err);
  return MISSING_DATABASE_URL_HINTS.some((hint) => message.includes(hint));
}

/** 資料庫連不上（密碼錯誤、連線被拒、逾時、Supabase 喚醒中……） */
export function isDatabaseConnectionError(err: unknown): boolean {
  const code = errorCode(err);
  if (code && DATABASE_ERROR_CODES.has(code)) return true;
  const message = errorMessage(err);
  return DATABASE_CONNECTION_HINTS.some((hint) => message.includes(hint));
}

export function errorResponse(err: unknown) {
  if (err instanceof HttpError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error("[christmas-party-challenge] API error:", err);
  if (isMissingDatabaseUrl(err)) {
    return NextResponse.json(
      { error: "資料庫連線尚未設定（伺服器缺少 DATABASE_URL）" },
      { status: 500 },
    );
  }
  if (isDatabaseConnectionError(err)) {
    return NextResponse.json({ error: "資料庫連線失敗，請稍後再試" }, { status: 500 });
  }
  return NextResponse.json({ error: "伺服器發生錯誤，請稍後再試" }, { status: 500 });
}
