import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type AppDatabase = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __christmasGamePool?: Pool;
  __christmasGameDb?: AppDatabase;
};

function requireDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is required：請在本機 .env.local 或 Vercel Environment Variables 設定 Supabase 連線字串",
    );
  }
  return databaseUrl;
}

/**
 * Supabase 連線設定：
 * - Supabase（直連 db.*.supabase.co 或 pooler *.pooler.supabase.com）強制要求 SSL，
 *   因此偵測到 Supabase 連線字串時自動開啟 SSL。
 * - Serverless 環境連線數有限，Pool 上限設小一點；正式部署建議使用 Supabase
 *   的連線池（Session pooler，port 5432）連線字串。
 */
function createPool(): Pool {
  const databaseUrl = requireDatabaseUrl();
  const isSupabase =
    databaseUrl.includes("supabase.co") || databaseUrl.includes("supabase.com");
  return new Pool({
    connectionString: databaseUrl,
    ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
}

/**
 * 連線一律「首次使用時」才建立：
 * Next.js 在 build 階段收集頁面資料時會載入這個模組，此時不需要 DATABASE_URL；
 * 等到第一個查詢發生才初始化，若屆時缺少設定會拋出清楚的錯誤。
 */
export function getPool(): Pool {
  globalForDb.__christmasGamePool ??= createPool();
  return globalForDb.__christmasGamePool;
}

export function getDb(): AppDatabase {
  globalForDb.__christmasGameDb ??= drizzle(getPool(), { schema });
  return globalForDb.__christmasGameDb;
}

/** 既有程式碼沿用 `db`：透過 Proxy 延後到第一次存取時才初始化連線 */
export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, property) {
    const instance = getDb();
    const value = (instance as unknown as Record<string | symbol, unknown>)[property];
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(instance)
      : value;
  },
});
