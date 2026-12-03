import type { PhotoPart, StageStatus } from "@/db/schema";

export type { PhotoPart, StageStatus };
export type StageNumber = 1 | 2 | 3 | 4;
export type ContentKind = "stage1" | "stage2" | "stage3" | "stage4";

export const STAGE_NUMBERS: StageNumber[] = [1, 2, 3, 4];

export const TOTAL_STAGES = STAGE_NUMBERS.length;

export interface StageMeta {
  number: StageNumber;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  steps: string[];
}

/** 四個關卡的固定資訊（題目與玩法不可增減；順序即闖關順序） */
export const STAGES: StageMeta[] = [
  {
    number: 1,
    code: "01",
    title: "動作 Ctrl C, Ctrl V",
    subtitle: "動作模仿",
    description: "觀察參考照片，全組一起擺出照片中的姿勢。",
    steps: ["全組一起觀察螢幕上的參考照片", "所有組員模仿照片中的動作", "請關主檢查，判定通過或重新挑戰"],
  },
  {
    number: 2,
    code: "02",
    title: "你畫我猜",
    subtitle: "畫畫猜題",
    description: "一位組員負責畫畫，其他組員看畫猜答案。",
    steps: ["抽取題目，只有畫畫的同學看得到", "在畫板上畫出答案，不能寫字也不能說話", "組員猜中後，由關主揭曉答案並判定"],
  },
  {
    number: 3,
    code: "03",
    title: "誰是照片中的人？",
    subtitle: "局部特寫猜同學",
    description: "從眼睛、鼻子或嘴巴等局部特寫，猜出這位同學是誰。",
    steps: ["觀察螢幕上的局部特寫照片", "全組討論後說出答案", "由關主揭曉答案並判定是否通過"],
  },
  {
    number: 4,
    code: "04",
    title: "猜歌大賽",
    subtitle: "聽線索猜歌名",
    description: "看著 emoji 與歌詞提示，全組一起猜出這是什麼歌，由關主揭曉答案並判定。",
    steps: ["全組一起看手機上的 emoji 與歌詞提示", "討論後說出你們猜的歌名", "由關主揭曉答案並判定通過或重新挑戰"],
  },
];

export const STATUS_META: Record<StageStatus, { label: string; chipClass: string; dotClass: string }> = {
  pending: { label: "尚未開始", chipClass: "border border-ink/20 bg-ink/5 text-ink-2", dotClass: "bg-ink/40" },
  in_progress: { label: "挑戰中", chipClass: "border border-gold/50 bg-gold/15 text-[#7a5b16]", dotClass: "bg-gold" },
  retry: { label: "重新挑戰", chipClass: "border border-berry/35 bg-berry/10 text-berry-2", dotClass: "bg-berry" },
  passed: { label: "已通過", chipClass: "border border-holly/40 bg-holly/10 text-[#1f6b4a]", dotClass: "bg-holly" },
};

export const PART_OPTIONS: { value: PhotoPart; label: string }[] = [
  { value: "eyes", label: "眼睛" },
  { value: "nose", label: "鼻子" },
  { value: "mouth", label: "嘴巴" },
  { value: "other", label: "其他" },
];

export function partLabel(part: PhotoPart, custom: string): string {
  if (part === "other") return custom.trim() || "其他部位";
  return PART_OPTIONS.find((p) => p.value === part)?.label ?? "其他";
}

/* ---------- 玩家端資料（不含答案） ---------- */

export interface Stage1Item {
  id: number;
  imageUrl: string;
  label: string;
  isSample: boolean;
}

export interface Stage2Item {
  id: number;
  category: string;
  isSample: boolean;
}

export interface Stage3Item {
  id: number;
  imageUrl: string;
  part: PhotoPart;
  partLabel: string;
  isSample: boolean;
}

export interface Stage4Item {
  id: number;
  emoji: string;
  lyric: string;
  isSample: boolean;
}

export interface TimerState {
  durationMs: number;
  remainingMs: number;
  endsAt: string | null;
  running: boolean;
}

export interface PublicStage {
  stage: number;
  status: StageStatus;
  attempts: number;
  currentItemId: number | null;
  item: Stage1Item | Stage2Item | Stage3Item | Stage4Item | null;
  timer: TimerState | null;
  passedAt: string | null;
  updatedAt: string;
  unlocked: boolean;
  bankSize: number;
}

export interface TeamState {
  team: { id: number; number: number; name: string };
  stages: PublicStage[];
  version: string;
  serverTime: number;
}

export interface TeamMeta {
  team: { id: number; number: number; name: string };
  stages: {
    stage: number;
    status: StageStatus;
    attempts: number;
    currentItemId: number | null;
    unlocked: boolean;
    bankSize: number;
  }[];
  version: string;
  serverTime: number;
}

/* ---------- 管理員端資料（含答案） ---------- */

export interface AdminStageInfo {
  stage: number;
  status: StageStatus;
  attempts: number;
  currentItemId: number | null;
  itemLabel: string | null;
  itemSubtitle: string | null;
  itemImage: string | null;
  fullImageUrl: string | null;
  part: string | null;
  timer: TimerState | null;
  passedAt: string | null;
  updatedAt: string;
}

export interface AdminTeamInfo {
  id: number;
  number: number;
  name: string;
  createdAt: string;
  stages: AdminStageInfo[];
}

export interface AdminOverview {
  teams: AdminTeamInfo[];
  counts: {
    teams: number;
    stage1: number;
    stage2: number;
    stage3: number;
    stage4: number;
    samples: { stage1: number; stage2: number; stage3: number; stage4: number };
  };
  version: string;
  serverTime: number;
}

/* ---------- 題庫內容 ---------- */

export interface Stage1Photo {
  id: number;
  imageUrl: string;
  label: string;
  isSample: boolean;
  createdAt: string;
}

export interface Stage2Question {
  id: number;
  word: string;
  category: string;
  isSample: boolean;
  createdAt: string;
}

export interface Stage3Photo {
  id: number;
  imageUrl: string;
  fullImageUrl: string | null;
  part: PhotoPart;
  partLabel: string;
  answer: string;
  isSample: boolean;
  createdAt: string;
}

export type Stage4Difficulty = 1 | 2 | 3;

export const STAGE4_DIFFICULTY_META: Record<Stage4Difficulty, { label: string; chip: string }> = {
  1: { label: "簡單", chip: "border border-holly/40 bg-holly/10 text-[#1f6b4a]" },
  2: { label: "普通", chip: "border border-gold/50 bg-gold/15 text-[#7a5b16]" },
  3: { label: "困難", chip: "border border-berry/35 bg-berry/10 text-berry-2" },
};

export interface Stage4Song {
  id: number;
  emoji: string;
  lyric: string;
  title: string;
  artist: string | null;
  category: string;
  difficulty: Stage4Difficulty;
  isSample: boolean;
  createdAt: string;
}
