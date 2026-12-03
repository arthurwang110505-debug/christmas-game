import { boolean, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export type StageStatus = "pending" | "in_progress" | "passed" | "retry";
export type PhotoPart = "eyes" | "nose" | "mouth" | "other";

/** 隊伍：隊伍編號唯一，重複選擇同一編號會接續既有紀錄 */
export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  teamNumber: integer("team_number").notNull().unique(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** 每一隊每一關的闖關紀錄 */
export const stageProgress = pgTable(
  "stage_progress",
  {
    id: serial("id").primaryKey(),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    stage: integer("stage").notNull(),
    status: text("status").$type<StageStatus>().notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    currentItemId: integer("current_item_id"),
    timerEndsAt: timestamp("timer_ends_at", { withTimezone: true }),
    timerRemainingMs: integer("timer_remaining_ms"),
    timerDurationMs: integer("timer_duration_ms"),
    passedAt: timestamp("passed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("stage_progress_team_stage_idx").on(table.teamId, table.stage)],
);

/** Stage 01：動作參考照片 */
export const stage1Photos = pgTable("stage1_photos", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  label: text("label").notNull().default(""),
  isSample: boolean("is_sample").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Stage 02：你畫我猜題庫 */
export const stage2Questions = pgTable("stage2_questions", {
  id: serial("id").primaryKey(),
  word: text("word").notNull(),
  category: text("category").notNull().default(""),
  isSample: boolean("is_sample").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Stage 03：局部裁切照片與答案 */
export const stage3Photos = pgTable("stage3_photos", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  fullImageUrl: text("full_image_url"),
  part: text("part").$type<PhotoPart>().notNull().default("other"),
  partLabel: text("part_label").notNull().default(""),
  answer: text("answer").notNull(),
  isSample: boolean("is_sample").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** 系統設定（目前用於記錄範例內容是否已載入過） */
export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/** Stage 04：猜歌大賽題庫（emoji 線索 + 歌詞提示 + 答案） */
export const stage4Songs = pgTable("stage4_songs", {
  id: serial("id").primaryKey(),
  emoji: text("emoji").notNull().default(""),
  lyric: text("lyric").notNull().default(""),
  title: text("title").notNull(),
  artist: text("artist"),
  category: text("category").notNull().default(""),
  difficulty: integer("difficulty").notNull().default(2),
  isSample: boolean("is_sample").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
