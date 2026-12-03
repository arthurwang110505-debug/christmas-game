import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { HttpError } from "./errors";

export const ADMIN_COOKIE = "cpc_admin";

/** 未設定 ADMIN_PASSCODE 環境變數時的預設通行碼 */
const DEFAULT_PASSCODE = "1225";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export function adminPasscodeInfo() {
  const fromEnv = process.env.ADMIN_PASSCODE?.trim();
  return {
    passcode: fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_PASSCODE,
    isDefault: !(fromEnv && fromEnv.length > 0),
  };
}

function signingSecret() {
  const sessionSecret = process.env.SESSION_SECRET?.trim();
  if (sessionSecret) return sessionSecret;
  return `christmas-party-challenge:${adminPasscodeInfo().passcode}`;
}

function sign(payload: string) {
  return createHmac("sha256", signingSecret()).update(payload).digest("hex");
}

export function createAdminToken() {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `admin.${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [role, expStr, signature] = parts;
  if (role !== "admin") return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expected = sign(`admin.${expStr}`);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifyAdminToken(store.get(ADMIN_COOKIE)?.value);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdminAuthenticated())) {
    throw new HttpError(401, "需要管理員權限，請先輸入通行碼");
  }
}

export function checkPasscode(input: string): boolean {
  const { passcode } = adminPasscodeInfo();
  const a = createHash("sha256").update(input).digest();
  const b = createHash("sha256").update(passcode).digest();
  return timingSafeEqual(a, b);
}

/* ---------- 登入失敗次數限制（每個 IP 10 分鐘最多 10 次） ---------- */

const globalForRateLimit = globalThis as typeof globalThis & {
  __cpcLoginAttempts?: Map<string, { count: number; resetAt: number }>;
};
const loginAttempts = globalForRateLimit.__cpcLoginAttempts ?? new Map<string, { count: number; resetAt: number }>();
globalForRateLimit.__cpcLoginAttempts = loginAttempts;

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 10;

export function isRateLimited(key: string): boolean {
  const now = Date.now();
  const record = loginAttempts.get(key);
  if (!record || record.resetAt < now) {
    loginAttempts.set(key, { count: 0, resetAt: now + WINDOW_MS });
    return false;
  }
  return record.count >= MAX_ATTEMPTS;
}

export function recordLoginFailure(key: string) {
  const record = loginAttempts.get(key);
  if (record) record.count += 1;
}

export function clearLoginFailures(key: string) {
  loginAttempts.delete(key);
}

export const ADMIN_SESSION_MAX_AGE = SESSION_TTL_MS / 1000;
