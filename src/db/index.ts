import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

/**
 * Supabase 連線設定：
 * - Supabase（直連 db.*.supabase.co 或 pooler *.pooler.supabase.com）強制要求 SSL，
 *   因此偵測到 Supabase 連線字串時自動開啟 SSL。
 * - Serverless 環境連線數有限，Pool 上限設小一點；正式部署建議使用 Supabase
 *   的連線池（Session pooler，port 5432）連線字串。
 */
const isSupabase = databaseUrl.includes("supabase.co") || databaseUrl.includes("supabase.com");

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool, { schema });
