"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Eraser,
  Eye,
  EyeOff,
  ImagePlus,
  Mic2,
  Pause,
  Play,
  RotateCcw,
  ScanFace,
  Shuffle,
  Timer,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { FullscreenPhoto, StageMasterPanel } from "@/components/ui";
import { useCountdown } from "@/hooks/useGame";
import { apiRequest, buzz, formatDuration, friendlyError, playPop, playTick, playTimeUp } from "@/lib/client";
import {
  STAGES,
  partLabel,
  type PublicStage,
  type Stage1Item,
  type Stage2Item,
  type Stage3Item,
  type Stage4Item,
  type StageNumber,
  type TeamState,
} from "@/lib/types";

export interface StageViewProps {
  teamId: number;
  stage: PublicStage;
  onState: (state: TeamState) => void;
  offsetRef: RefObject<number>;
}

const ERROR_TEXT = "text-[#ffb3b3]";

function StepsCard({ stage }: { stage: StageNumber }) {
  const meta = STAGES.find((m) => m.number === stage)!;
  return (
    <div className="card-glass p-5">
      <h2 className="font-display text-lg font-semibold text-ink">玩法</h2>
      <ol className="mt-3 space-y-2.5">
        {meta.steps.map((step, index) => (
          <li key={index} className="flex gap-3 text-sm leading-relaxed text-ink-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-white text-xs font-bold text-ink-2">
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function EmptyBank({
  bankSize,
  busy,
  onDraw,
  actionLabel,
  removed,
}: {
  bankSize: number;
  busy: boolean;
  onDraw: () => void;
  actionLabel: string;
  removed: boolean;
}) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-ink/15 px-6 py-12 text-center">
      {bankSize === 0 ? (
        <>
          <ImagePlus className="h-10 w-10 text-ink/30" />
          <p className="font-display text-lg font-semibold">題庫目前沒有內容</p>
          <p className="max-w-xs text-sm text-ink-2">請管理員先到後台新增，之後就可以開始挑戰。</p>
        </>
      ) : (
        <>
          <Shuffle className="h-10 w-10 text-berry/60" />
          <p className="font-display text-lg font-semibold">{removed ? "原本的題目已被移除" : "還沒有抽取題目"}</p>
          <button type="button" onClick={onDraw} disabled={busy} className="btn btn-primary mt-1">
            <Shuffle className="h-4 w-4" /> {busy ? "抽取中…" : actionLabel}
          </button>
        </>
      )}
    </div>
  );
}

/* =====================================================================
 * Stage 01 — 動作 Ctrl C, Ctrl V
 * ===================================================================== */

export function StageOneView({ teamId, stage, onState }: StageViewProps) {
  const item = stage.item as Stage1Item | null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const draw = async () => {
      setBusy(true);
      setError(null);
      try {
        const data = await apiRequest<{ state: TeamState }>(`/api/teams/${teamId}/draw`, {
          method: "POST",
          body: { stage: 1 },
        });
        onState(data.state);
        playPop();
    } catch (err) {
        setError(friendlyError(err));
      } finally {
        setBusy(false);
      }
    };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
      <section className="card-cream p-3 sm:p-5">
        {item ? (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.8, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 18 }}
          >
            <FullscreenPhoto src={item.imageUrl} alt={item.label || "動作參考照片"} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="font-display text-lg font-semibold">{item.label || "動作參考照片"}</p>
              {item.isSample && (
                <span className="rounded-md border border-gold/50 bg-gold/15 px-2.5 py-1 text-xs font-semibold text-[#7a5b16]">範例照片</span>
              )}
            </div>
          </motion.div>
        ) : (
          <EmptyBank
            bankSize={stage.bankSize}
            busy={busy}
            onDraw={draw}
            actionLabel="隨機抽取動作照片"
            removed={stage.currentItemId !== null}
          />
        )}
      </section>

      <aside className="space-y-5">
        <StepsCard stage={1} />
        <div className="card-glass p-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={draw}
              disabled={busy || stage.bankSize === 0 || stage.status === "passed"}
              className="btn btn-primary"
            >
              <Shuffle className="h-4 w-4" /> {busy ? "抽取中…" : item ? "重新抽取" : "隨機抽取照片"}
            </button>
            <span className="text-xs text-ink-2">題庫共 {stage.bankSize} 張</span>
          </div>
          {error && <p className={`mt-3 text-sm ${ERROR_TEXT}`}>{error}</p>}
        </div>
        <StageMasterPanel teamId={teamId} stage={1} stageState={stage} onState={onState} />
      </aside>
    </div>
  );
}

/* =====================================================================
 * Stage 02 — 你畫我猜
 * ===================================================================== */

const CANVAS_W = 1200;
const CANVAS_H = 900;
const PEN_COLORS = ["#1c2b26", "#c9353f", "#1f7a5c", "#f0a93a", "#2f6fde", "#7a4bc2", "#8a5a3c", "#ff7fa8"];
const PEN_SIZES = [
  { label: "細", value: 5 },
  { label: "中", value: 11 },
  { label: "粗", value: 22 },
];
type Point = { x: number; y: number };

/** 互動式畫板：支援滑鼠、觸控與觸控筆 */
function DrawingBoard({ disabled, resetKey }: { disabled: boolean; resetKey: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const history = useRef<string[]>([]);
  const stroke = useRef<{ last: Point; mid: Point } | null>(null);
  const [color, setColor] = useState(PEN_COLORS[0]);
  const [size, setSize] = useState(PEN_SIZES[1].value);
  const [eraser, setEraser] = useState(false);
  const [canUndo, setCanUndo] = useState(false);

  const getContext = () => canvasRef.current?.getContext("2d") ?? null;

  const fillWhite = useCallback(() => {
    const ctx = getContext();
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }, []);

  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    history.current.push(canvas.toDataURL("image/png"));
    if (history.current.length > 12) history.current.shift();
    setCanUndo(history.current.length > 1);
  }, []);

  useEffect(() => {
    fillWhite();
    history.current = [];
    pushHistory();
  }, [resetKey, fillWhite, pushHistory]);

  const toPoint = (e: ReactPointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const start = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const ctx = getContext();
    if (disabled || !ctx) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const point = toPoint(e);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = eraser ? "#ffffff" : color;
    ctx.fillStyle = eraser ? "#ffffff" : color;
    ctx.lineWidth = eraser ? Math.max(size * 2.4, 30) : size;
    ctx.beginPath();
    ctx.arc(point.x, point.y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    stroke.current = { last: point, mid: point };
  };

  const move = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const current = stroke.current;
    const ctx = getContext();
    if (!current || !ctx) return;
    e.preventDefault();
    const point = toPoint(e);
    const mid = { x: (current.last.x + point.x) / 2, y: (current.last.y + point.y) / 2 };
    ctx.beginPath();
    ctx.moveTo(current.mid.x, current.mid.y);
    ctx.quadraticCurveTo(current.last.x, current.last.y, mid.x, mid.y);
    ctx.stroke();
    current.last = point;
    current.mid = mid;
  };

  const end = () => {
    if (!stroke.current) return;
    stroke.current = null;
    pushHistory();
  };

  const undo = () => {
    if (history.current.length <= 1) return;
    history.current.pop();
    const snapshot = history.current[history.current.length - 1];
    const img = new Image();
    img.onload = () => {
      const ctx = getContext();
      if (ctx) ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
    };
    img.src = snapshot;
    setCanUndo(history.current.length > 1);
  };

  const clear = () => {
    fillWhite();
    pushHistory();
  };

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        className={`block aspect-[4/3] w-full touch-none rounded-xl bg-white shadow-xl ring-1 ring-black/10 ${
          disabled ? "cursor-not-allowed opacity-60" : "cursor-crosshair"
        }`}
      />
      <div className="card-cream mt-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {PEN_COLORS.map((pen) => (
            <button
              key={pen}
              type="button"
              aria-label={`畫筆顏色 ${pen}`}
              onClick={() => {
                setColor(pen);
                setEraser(false);
              }}
              className={`h-8 w-8 rounded-full border-2 transition ${
                !eraser && color === pen ? "scale-110 border-ink ring-2 ring-gold" : "border-white shadow"
              }`}
              style={{ backgroundColor: pen }}
            />
          ))}
          <span className="mx-1 h-6 w-px bg-ink/10" />
          {PEN_SIZES.map((pen) => (
            <button
              key={pen.value}
              type="button"
              onClick={() => setSize(pen.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                size === pen.value ? "bg-ink text-cream" : "bg-ink/5 text-ink-2 hover:bg-ink/10"
              }`}
            >
              {pen.label}
            </button>
          ))}
          <span className="mx-1 h-6 w-px bg-ink/10" />
          <button
            type="button"
            onClick={() => setEraser((value) => !value)}
            className={`btn btn-sm ${eraser ? "btn-dark" : "btn-outline"}`}
          >
            <Eraser className="h-3.5 w-3.5" /> 橡皮擦
          </button>
          <button type="button" onClick={undo} disabled={!canUndo} className="btn btn-outline btn-sm">
            <Undo2 className="h-3.5 w-3.5" /> 復原
          </button>
          <button type="button" onClick={clear} className="btn btn-outline btn-sm text-berry-2">
            <Trash2 className="h-3.5 w-3.5" /> 清除
          </button>
        </div>
      </div>
    </div>
  );
}

export function StageTwoView({ teamId, stage, onState, offsetRef }: StageViewProps) {
  const item = stage.item as Stage2Item | null;
  const { remainingMs, expired } = useCountdown(stage.timer, offsetRef);
  const [word, setWord] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sound, setSound] = useState(true);

  const itemId = item?.id ?? null;

  useEffect(() => {
    setWord(null);
    setRevealing(false);
  }, [itemId]);

  useEffect(() => {
    if (!expired) return;
    if (sound) playTimeUp();
    buzz([200, 80, 200]);
  }, [expired, sound]);

  // 最後 5 秒每秒「滴」一聲，炒熱氣氛
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const timerRunning = Boolean(stage.timer?.running);
  useEffect(() => {
    if (!sound || !timerRunning || secondsLeft < 1 || secondsLeft > 5) return;
    playTick(secondsLeft === 1);
  }, [secondsLeft, sound, timerRunning]);

  useEffect(() => {
    if (!revealing) return;
    const stop = () => setRevealing(false);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("keyup", stop);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("keyup", stop);
      window.removeEventListener("blur", stop);
    };
  }, [revealing]);

  const draw = async () => {
    if (item && !window.confirm("確定要重新抽題嗎？目前的題目與畫作會被清除。")) return;
    setBusy("draw");
    setError(null);
    try {
      const data = await apiRequest<{ state: TeamState }>(`/api/teams/${teamId}/draw`, {
        method: "POST",
        body: { stage: 2 },
      });
      onState(data.state);
      playPop();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(null);
    }
  };

  const timerAction = async (action: string, durationMs?: number) => {
    setBusy(action);
    setError(null);
    try {
      const data = await apiRequest<{ state: TeamState }>(`/api/teams/${teamId}/timer`, {
        method: "POST",
        body: { action, durationMs },
      });
      onState(data.state);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(null);
    }
  };

  /** 畫手按住時才向伺服器取回題目；放開就隱藏 */
  const startReveal = async () => {
    setRevealing(true);
    if (word) return;
    try {
      const data = await apiRequest<{ word: string }>(`/api/teams/${teamId}/word`);
      setWord(data.word);
      playPop();
    } catch (err) {
      setRevealing(false);
      setError(friendlyError(err));
    }
  };

  const timer = stage.timer;
  const duration = timer?.durationMs ?? 60_000;
  const progress = Math.min(100, Math.max(0, (remainingMs / duration) * 100));
  const urgent = Boolean(timer?.running) && !expired && remainingMs <= 10_000;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
      <section className="space-y-4">
        {!item ? (
          <div className="card-cream p-2">
            <EmptyBank
              bankSize={stage.bankSize}
              busy={busy === "draw"}
              onDraw={draw}
              actionLabel="隨機抽取題目"
              removed={stage.currentItemId !== null}
            />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {/* 倒數計時 */}
              <div className="card-cream p-3 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-2 sm:tracking-[0.15em]">
                    <Timer className="h-4 w-4 text-berry" /> 倒數
                  </span>
                  <button
                    type="button"
                    onClick={() => setSound((value) => !value)}
                    aria-label={sound ? "關閉提示音" : "開啟提示音"}
                    className="rounded-full p-1 text-ink-2 hover:bg-ink/5"
                  >
                    {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  </button>
                </div>
                <div
                  className={`mt-1 text-4xl font-bold tabular-nums sm:text-5xl ${
                    expired ? "text-berry" : urgent ? "animate-urgent text-berry" : "text-ink"
                  }`}
                >
                  {formatDuration(remainingMs)}
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10">
                  <div
                    className={`h-full rounded-full transition-[width] duration-200 ${urgent ? "candy-stripe" : "bg-berry"}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => timerAction(timer?.running ? "pause" : "start")}
                    disabled={expired || busy !== null}
                    className="btn btn-primary btn-sm flex-1"
                  >
                    {timer?.running ? (
                      <>
                        <Pause className="h-3.5 w-3.5" /> 暫停
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> 開始
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => timerAction("reset")}
                    disabled={busy !== null}
                    className="btn btn-outline btn-sm"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> 重置
                  </button>
                </div>
                <div className="mt-3 hidden flex-wrap items-center gap-1.5 text-xs text-ink-2 sm:flex">
                  <span>時間</span>
                  {[30, 60, 90, 120].map((seconds) => (
                    <button
                      key={seconds}
                      type="button"
                      onClick={() => timerAction("duration", seconds * 1000)}
                      disabled={timer?.running || busy !== null}
                      className={`rounded-full px-2.5 py-1 font-semibold disabled:opacity-40 ${
                        duration === seconds * 1000 ? "bg-ink text-cream" : "bg-ink/5 hover:bg-ink/10"
                      }`}
                    >
                      {seconds} 秒
                    </button>
                  ))}
                </div>
              </div>

              {/* 題目：只有畫畫的人看得到 */}
              <div className="card-cream p-3 sm:p-5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-2 sm:tracking-[0.15em]">
                  <EyeOff className="h-4 w-4 text-berry" /> 題目（僅畫手可看）
                </span>
                <div className="mt-2 flex min-h-[72px] items-center justify-center rounded-xl border border-dashed border-ink/20 bg-white/70 px-3 py-2 text-center sm:min-h-[84px]">
                  {revealing && word ? (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className="font-display text-2xl font-bold text-berry sm:text-4xl"
                    >
                      {word}
                    </motion.span>
                  ) : (
                    <span className="text-sm text-ink-2">題目已隱藏</span>
                  )}
                </div>
                <button
                  type="button"
                  onPointerDown={startReveal}
                  onKeyDown={(e) => {
                    if ((e.key === " " || e.key === "Enter") && !e.repeat && !revealing) {
                      e.preventDefault();
                      void startReveal();
                    }
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  aria-pressed={revealing}
                  className="btn btn-dark btn-sm mt-3 w-full touch-none select-none"
                >
                  <Eye className="h-3.5 w-3.5" /> 按住顯示題目
                </button>
                <p className="mt-2 text-xs leading-relaxed text-ink-2">
                  {item.category ? `類別：${item.category}。` : ""}請畫畫的同學看完題目再開始畫。
                </p>
              </div>
            </div>

            <div className="relative">
              <DrawingBoard disabled={expired} resetKey={item.id} />
              <AnimatePresence>
                {expired && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-night/70 backdrop-blur-sm"
                  >
                    <span className="animate-stamp inline-block rounded-xl border-4 border-gold-2 px-6 py-2 font-display text-5xl font-bold text-gold-2">
                      時間到
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </>
        )}
        {error && <p className={`text-sm ${ERROR_TEXT}`}>{error}</p>}
      </section>

      <aside className="space-y-5">
        <StepsCard stage={2} />
        <StageMasterPanel teamId={teamId} stage={2} stageState={stage} onState={onState}>
          <button
            type="button"
            onClick={draw}
            disabled={busy !== null || stage.bankSize === 0 || stage.status === "passed"}
            className="btn btn-ghost btn-sm mt-4 w-full"
          >
            <Shuffle className="h-3.5 w-3.5" /> 重新抽題
          </button>
        </StageMasterPanel>
      </aside>
    </div>
  );
}

/* =====================================================================
 * Stage 03 — 誰是照片中的人？
 * ===================================================================== */

export function StageThreeView({ teamId, stage, onState }: StageViewProps) {
  const item = stage.item as Stage3Item | null;
  const [guess, setGuess] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const itemId = item?.id ?? null;

  useEffect(() => {
    setGuess("");
  }, [itemId]);

  const draw = async () => {
    setBusy(true);
    setError(null);
    try {
      const data = await apiRequest<{ state: TeamState }>(`/api/teams/${teamId}/draw`, {
        method: "POST",
        body: { stage: 3 },
      });
      onState(data.state);
      playPop();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
      <section className="rounded-xl border border-ink/20 bg-night p-3 sm:p-5">
        {item ? (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.8, rotate: 4 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 18 }}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-cream">
                <ScanFace className="h-4 w-4" /> 特寫部位：{partLabel(item.part, item.partLabel)}
              </span>
              {item.isSample && (
                <span className="rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-cream/80">
                  範例照片
                </span>
              )}
            </div>
            <FullscreenPhoto src={item.imageUrl} alt="局部特寫照片" />
            <p className="mt-3 text-center text-xs text-cream/55">猜猜看，這是哪一位同學？</p>
          </motion.div>
        ) : (
          <div className="rounded-lg bg-white">
            <EmptyBank
              bankSize={stage.bankSize}
              busy={busy}
              onDraw={draw}
              actionLabel="隨機抽取照片"
              removed={stage.currentItemId !== null}
            />
          </div>
        )}
      </section>

      <aside className="space-y-5">
        <StepsCard stage={3} />
        <div className="card-glass p-5">
          <label htmlFor="stage3-guess" className="block text-sm font-semibold text-ink">
            組員的回答（可選）
          </label>
          <input
            id="stage3-guess"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            maxLength={30}
            placeholder="輸入你們猜的名字"
            className="input mt-2"
          />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={draw}
              disabled={busy || stage.bankSize === 0 || stage.status === "passed"}
              className="btn btn-primary"
            >
              <Shuffle className="h-4 w-4" /> {busy ? "抽取中…" : item ? "重新抽題" : "隨機抽取照片"}
            </button>
            <span className="text-xs text-ink-2">題庫共 {stage.bankSize} 張</span>
          </div>
          {error && <p className={`mt-3 text-sm ${ERROR_TEXT}`}>{error}</p>}
        </div>
        <StageMasterPanel
          teamId={teamId}
          stage={3}
          stageState={stage}
          onState={onState}
          note={guess.trim() ? `組員回答：${guess.trim()}` : undefined}
        />
      </aside>
    </div>
  );
}

/* =====================================================================
 * Stage 04 — 猜歌大賽
 * ===================================================================== */

export function StageFourView({ teamId, stage, onState }: StageViewProps) {
  const item = stage.item as Stage4Item | null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const itemId = item?.id ?? null;

  useEffect(() => {
    setError(null);
  }, [itemId]);

  const draw = async () => {
    setBusy(true);
    setError(null);
    try {
      const data = await apiRequest<{ state: TeamState }>(`/api/teams/${teamId}/draw`, {
        method: "POST",
        body: { stage: 4 },
      });
      onState(data.state);
      playPop();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
      <section className="rounded-xl border border-ink/20 bg-night p-3 sm:p-5">
        {item ? (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.8, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 18 }}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-cream">
                <Mic2 className="h-4 w-4" /> 猜歌大賽
              </span>
              {item.isSample && (
                <span className="rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-cream/80">
                  範例歌曲
                </span>
              )}
            </div>
            <div className="flex min-h-[280px] flex-col items-center justify-center gap-6 px-4 py-8 text-center">
              <div aria-hidden className="animate-bob select-none text-7xl sm:text-8xl">
                {item.emoji}
              </div>
              <div>
                <p className="text-xs font-semibold tracking-[0.2em] text-cream/55">歌詞提示</p>
                <p className="mt-2 font-display text-xl leading-relaxed text-cream/90 sm:text-2xl">
                  「{item.lyric}」
                </p>
              </div>
              <p className="text-sm text-cream/55">全組一起討論，猜出這是哪一首歌。</p>
            </div>
          </motion.div>
        ) : (
          <div className="rounded-lg bg-white">
            <EmptyBank
              bankSize={stage.bankSize}
              busy={busy}
              onDraw={draw}
              actionLabel="隨機抽取歌曲"
              removed={stage.currentItemId !== null}
            />
          </div>
        )}
      </section>

      <aside className="space-y-5">
        <StepsCard stage={4} />
        <div className="card-glass p-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={draw}
              disabled={busy || stage.bankSize === 0 || stage.status === "passed"}
              className="btn btn-primary"
            >
              <Shuffle className="h-4 w-4" /> {busy ? "抽取中…" : item ? "重新抽題" : "隨機抽取歌曲"}
            </button>
            <span className="text-xs text-ink-2">題庫共 {stage.bankSize} 首</span>
          </div>
          {error && <p className={`mt-3 text-sm ${ERROR_TEXT}`}>{error}</p>}
        </div>
        <StageMasterPanel teamId={teamId} stage={4} stageState={stage} onState={onState} />
      </aside>
    </div>
  );
}
