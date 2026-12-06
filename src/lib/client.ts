/**
 * 瀏覽器端共用函式：API 呼叫、本機紀錄、圖片處理、音效。
 * 僅供 Client Component 使用。
 */

export async function apiRequest<T>(
  url: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const hasBody = options.body !== undefined;
  const res = await fetch(url, {
    method: options.method ?? "GET",
    headers: hasBody ? { "Content-Type": "application/json" } : undefined,
    body: hasBody ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data && typeof data.error === "string" ? data.error : "操作失敗，請稍後再試";
    throw new Error(message);
  }
  return data as T;
}

/**
 * 把底層連線類錯誤轉成玩家看得懂的話；其他訊息（多半是我們自己的中文驗證訊息）原樣保留。
 * 技術細節不該出現在學生眼前，玩家端顯示錯誤前先過這一層。
 */
const WAKE_HINTS = ["ECONNREFUSED"];
const CONNECTION_HINTS = [
  "ETIMEDOUT",
  "ECONNRESET",
  "fetch failed",
  "Failed to fetch",
  "NetworkError",
  "Load failed",
  "fetch failed",
];

export function friendlyError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes("資料庫連線尚未設定")) {
    return "系統還沒設定好，請呼叫關主處理。";
  }
  if (message.includes("資料庫連線失敗")) {
    return "連線有點問題，請再試一次；如果一直失敗，請呼叫關主。";
  }
  if (WAKE_HINTS.some((hint) => message.includes(hint))) {
    return "系統還在喚醒，請等幾秒再試一次；如果一直失敗，請呼叫關主。";
  }
  if (CONNECTION_HINTS.some((hint) => message.includes(hint))) {
    return "連線有點問題，請再試一次；如果一直失敗，請呼叫關主。";
  }
  return message;
}

/* ---------- 記住上次使用的隊伍（重新整理或回到首頁時可以接續） ---------- */

const TEAM_KEY = "cpc:last-team";

export interface StoredTeam {
  id: number;
  number: number;
  name: string;
}

export function rememberTeam(team: StoredTeam) {
  try {
    localStorage.setItem(TEAM_KEY, JSON.stringify(team));
  } catch {
    // 無痕模式等情況下無法寫入，忽略即可
  }
}

export function recallTeam(): StoredTeam | null {
  try {
    const raw = localStorage.getItem(TEAM_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<StoredTeam>;
    if (typeof value.id === "number" && typeof value.number === "number" && typeof value.name === "string") {
      return { id: value.id, number: value.number, name: value.name };
    }
  } catch {
    // 資料損毀時忽略
  }
  return null;
}

/* ---------- 小工具 ---------- */

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" });
}

/** 時間到的提示音（Web Audio，不需要音檔） */
export function playTimeUp() {
  try {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    [0, 0.28, 0.56].forEach((offset, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + offset;
      osc.type = "sine";
      osc.frequency.value = index === 2 ? 660 : 880;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
    setTimeout(() => void ctx.close(), 1500);
  } catch {
    // 瀏覽器不支援或未允許播放聲音時忽略
  }
}

/** 短促的「啵」一聲：抽題、看題等小事件的確認音 */
export function playPop() {
  try {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, start);
    osc.frequency.exponentialRampToValueAtTime(760, start + 0.07);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.14, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.12);
    setTimeout(() => void ctx.close(), 400);
  } catch {
    // 忽略
  }
}

/** 過關的勝利音樂：上行琶音 → 大三和弦 → 一串鈴鐺聲，大約一秒半 */
export function playWinJingle() {
  try {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);

    const note = (freq: number, start: number, length: number, peak: number, type: OscillatorType = "triangle") => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + length + 0.05);
    };

    const t = ctx.currentTime;
    // 上行琶音（G4 C5 E5 G5），一音比一音快
    [392, 523.25, 659.25, 783.99].forEach((freq, i) => note(freq, t + i * 0.09, 0.18, 0.15));
    // 收尾和弦 C 大三和弦 + 高八度
    const chordAt = t + 0.4;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq) => note(freq, chordAt, 0.85, 0.08, "sine"));
    note(261.63, chordAt, 0.7, 0.1, "triangle");
    // 鈴鐺：高音短促、隨機一點點，像雪橇鈴
    for (let i = 0; i < 7; i++) {
      const at = chordAt + 0.05 + i * 0.075;
      note(2093 + (i % 3) * 330, at, 0.12, 0.035, "sine");
    }
    setTimeout(() => void ctx.close(), 2200);
  } catch {
    // 瀏覽器封鎖自動播放時靜靜跳過（視覺慶祝不受影響）
  }
}

/** 倒數最後幾秒的「滴答」聲；最後一秒音高拉高 */
export function playTick(final = false) {
  try {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime;
    osc.type = "square";
    osc.frequency.value = final ? 1320 : 990;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.06, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.08);
    setTimeout(() => void ctx.close(), 300);
  } catch {
    // 忽略
  }
}

/** 手機震動（不支援的裝置，例如 iPhone Safari，會直接略過） */
export function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // 忽略
  }
}

/* ---------- 圖片處理（全部在瀏覽器完成，輸出 JPEG，不含 EXIF） ---------- */

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export async function fileToImage(file: File): Promise<HTMLImageElement> {
  if (!file.type.startsWith("image/")) throw new Error("請選擇圖片檔");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("無法讀取這個圖片格式，請改用 JPG 或 PNG"));
      img.src = url;
    });
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("瀏覽器不支援圖片處理");
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

/** 等比例縮小到指定邊長內 */
export function resizeToDataUrl(img: HTMLImageElement, maxDim = 1280, quality = 0.82): string {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const { canvas, ctx } = makeCanvas(img.naturalWidth * scale, img.naturalHeight * scale);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** 依裁切框（0～1 的相對座標）裁切出局部特寫 */
export function cropToDataUrl(
  img: HTMLImageElement,
  rect: CropRect,
  maxDim = 720,
  quality = 0.88,
): string {
  const sx = Math.round(rect.x * img.naturalWidth);
  const sy = Math.round(rect.y * img.naturalHeight);
  const sw = Math.max(1, Math.round(rect.w * img.naturalWidth));
  const sh = Math.max(1, Math.round(rect.h * img.naturalHeight));
  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const { canvas, ctx } = makeCanvas(sw * scale, sh * scale);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}
