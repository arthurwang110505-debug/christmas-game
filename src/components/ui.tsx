"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowRight,
  Brush,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Maximize2,
  Music,
  PersonStanding,
  RotateCcw,
  ScanFace,
  ShieldCheck,
  X,
} from "lucide-react";
import { ConfettiBurst } from "@/components/Decor";
import { apiRequest, buzz, playWinJingle } from "@/lib/client";
import {
  STATUS_META,
  type AdminStageInfo,
  type AdminTeamInfo,
  type PublicStage,
  type StageNumber,
  type StageStatus,
  type TeamState,
} from "@/lib/types";

export function StageIcon({ stage, className = "h-6 w-6" }: { stage: number; className?: string }) {
  if (stage === 1) return <PersonStanding className={className} />;
  if (stage === 2) return <Brush className={className} />;
  if (stage === 4) return <Music className={className} />;
  return <ScanFace className={className} />;
}

export function StatusChip({ status, dark = false }: { status: StageStatus; dark?: boolean }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${
        dark ? "border border-cream/25 bg-cream/10 text-cream" : meta.chipClass
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}

/** 照片檢視：支援全螢幕（不支援 Fullscreen API 的裝置會改用全螢幕覆蓋層） */
export function FullscreenPhoto({ src, alt }: { src: string; alt: string }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [overlay, setOverlay] = useState(false);

  useEffect(() => {
    if (!overlay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOverlay(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlay]);

  const open = async () => {
    const el = stageRef.current;
    if (el && typeof el.requestFullscreen === "function") {
      try {
        await el.requestFullscreen();
        // 嘗試轉成橫向方便觀察姿勢（多數手機瀏覽器不允許，失敗時忽略）
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (mode: string) => Promise<void>;
        };
        orientation?.lock?.("landscape").catch(() => {});
        return;
      } catch {
        // 瀏覽器不允許時，改用覆蓋層
      }
    }
    setOverlay(true);
  };

  return (
    <>
      <div ref={stageRef} className="photo-stage group relative overflow-hidden rounded-xl bg-[#0b130f]">
        <img src={src} alt={alt} draggable={false} className="mx-auto block max-h-[62vh] w-full object-contain" />
        <button
          type="button"
          onClick={open}
          className="photo-fullscreen-btn absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-night/85 px-2.5 py-1.5 text-xs font-semibold text-cream transition hover:bg-night"
        >
          <Maximize2 className="h-3.5 w-3.5" /> 全螢幕
        </button>
      </div>
      <AnimatePresence>
        {overlay && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOverlay(false)}
          >
            <img
              src={src}
              alt={alt}
              className="max-h-full max-w-full object-contain"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              type="button"
              onClick={() => setOverlay(false)}
              className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-md bg-white/15 px-3 py-2 text-sm font-semibold text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" /> 關閉
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const CONFETTI_COLORS = ["#c2424a", "#c99a33", "#2e7d54", "#e8cd93", "#ef4f58", "#3fcf86"];

const CONFETTI = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  wave: i % 2, // 兩波：0 立即、1 延後 0.3s
  angle: (i / 36) * Math.PI * 2 + (i % 3) * 0.2,
  dist: 130 + (i % 5) * 44,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  size: 7 + (i % 3) * 3,
  rot: (i * 47) % 360,
}));

/** 過關慶祝：印章重重蓋下 + 衝擊波 + 左右彩帶砲 + 勝利音樂 + 手機震動（派對的焦點時刻） */
export function Celebration({
  open,
  subtitle,
  nextHref,
  nextLabel,
  onClose,
}: {
  open: boolean;
  subtitle: string;
  nextHref: string;
  nextLabel: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    playWinJingle();
    buzz([70, 50, 140]);
  }, [open]);

  return (
    <>
      <ConfettiBurst fireKey={open ? "stage-clear" : null} waves={3} />
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-night/65 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* 蓋章瞬間的白色閃光 */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-snow"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0, 0.55, 0] }}
              transition={{ duration: 0.7, times: [0, 0.3, 0.42, 1], ease: "easeOut" }}
            />
            <div className="relative w-full max-w-md text-center">
              <div className="pointer-events-none absolute top-1/2 left-1/2">
                {CONFETTI.map((piece) => (
                  <motion.span
                    key={piece.id}
                    className="absolute rounded-sm"
                    style={{
                      width: piece.size,
                      height: piece.size * 0.6,
                      backgroundColor: piece.color,
                      left: -piece.size / 2,
                      top: -piece.size / 2,
                    }}
                    initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
                    animate={{
                      x: Math.cos(piece.angle) * piece.dist,
                      y: Math.sin(piece.angle) * piece.dist + 70,
                      opacity: 0,
                      rotate: piece.rot + 400,
                      scale: 0.7,
                    }}
                    transition={{ duration: 1.5, delay: 0.18 + piece.wave * 0.3, ease: "easeOut" }}
                  />
                ))}
              </div>

              <div className="relative inline-block">
                {/* 衝擊波：兩圈金色往外擴散 */}
                {[0, 1].map((ring) => (
                  <motion.span
                    key={ring}
                    aria-hidden
                    className="pointer-events-none absolute inset-0 rounded-2xl border-4 border-gold-2"
                    initial={{ scale: 1, opacity: 0 }}
                    animate={{ scale: 1.7 + ring * 0.35, opacity: [0, 0.85, 0] }}
                    transition={{ duration: 0.9, delay: 0.2 + ring * 0.14, ease: [0.16, 1, 0.3, 1] }}
                  />
                ))}
                <motion.div
                  initial={{ scale: 2.4, rotate: -14, opacity: 0 }}
                  animate={{
                    scale: [2.4, 0.92, 1.04, 1],
                    rotate: [-14, -1, -3, -2],
                    opacity: [0, 1, 1, 1],
                  }}
                  transition={{ duration: 0.6, times: [0, 0.45, 0.7, 1], ease: "easeOut" }}
                  className="relative mx-auto inline-flex flex-col items-center rounded-2xl bg-linear-to-b from-gold-2 via-gold to-[#a87f27] p-[3px] shadow-[0_24px_60px_-20px_rgba(18,39,31,0.6)]"
                >
                  <div className="inline-flex flex-col items-center rounded-[13px] bg-snow px-10 py-7 text-ink">
                    <span className="text-xs font-bold tracking-[0.3em] text-berry">STAGE CLEAR</span>
                    <motion.span
                      className="mt-1.5 font-display text-5xl font-black text-pine"
                      initial={{ scale: 1 }}
                      animate={{ scale: [1, 1.12, 1] }}
                      transition={{ delay: 0.62, duration: 0.4, ease: "easeOut" }}
                    >
                      通過！
                    </motion.span>
                    <span className="mt-2 text-sm text-ink-2">{subtitle}</span>
                  </div>
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"
              >
                <Link href={nextHref} className="btn btn-gold btn-shine px-6 py-3 text-base">
                  {nextLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button type="button" onClick={onClose} className="btn btn-ghost bg-snow">
                  留在本關
                </button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** 關主輸入通行碼 */
export function PasscodeModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [defaultHint, setDefaultHint] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPasscode("");
    setError(null);
    apiRequest<{ authenticated: boolean; defaultPasscode: boolean }>("/api/admin/session")
      .then((data) => setDefaultHint(data.defaultPasscode))
      .catch(() => {});
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiRequest("/api/admin/session", { method: "POST", body: { passcode } });
      onSuccess();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-night/60 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.97, opacity: 0 }}
            className="card-cream w-full max-w-sm p-6"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-berry/10 text-berry">
                <KeyRound className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-xl font-bold text-ink">關主驗證</h3>
                <p className="text-xs text-ink-2">輸入管理員通行碼以解鎖</p>
              </div>
            </div>
            <input
              type="password"
              autoComplete="current-password"
              enterKeyHint="go"
              autoFocus
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="通行碼"
              className="input mt-5 text-center text-xl tracking-[0.3em]"
            />
            {error && <p className="mt-3 text-sm text-berry-2">{error}</p>}
            {defaultHint && (
              <p className="mt-3 rounded-lg border border-gold/45 bg-gold/15 px-3 py-2 text-xs leading-relaxed text-ink-2">
                尚未設定 ADMIN_PASSCODE 環境變數，目前使用預設通行碼 <b>1225</b>。正式活動前請先設定。
              </p>
            )}
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={onClose} className="btn btn-outline flex-1">
                取消
              </button>
              <button type="submit" disabled={busy || !passcode} className="btn btn-primary flex-1">
                {busy ? "驗證中…" : "解鎖"}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface StageMasterPanelProps {
  teamId: number;
  stage: StageNumber;
  stageState: PublicStage;
  onState: (state: TeamState) => void;
  note?: string;
  children?: ReactNode;
}

/**
 * 關主控制台：通過／重新挑戰與答案揭曉。
 * 預設鎖定，需輸入管理員通行碼才能操作；答案只會在解鎖後從伺服器取得。
 * 深色面板：與一般玩家介面區隔，代表僅限關主操作。
 */
export function StageMasterPanel({
  teamId,
  stage,
  stageState,
  onState,
  note,
  children,
}: StageMasterPanelProps) {
  const [authed, setAuthed] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [askPasscode, setAskPasscode] = useState(false);
  const [info, setInfo] = useState<AdminStageInfo | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasItem = stageState.item !== null;
  const itemKey = stageState.item ? String(stageState.item.id) : "none";

  useEffect(() => {
    apiRequest<{ authenticated: boolean }>("/api/admin/session")
      .then((data) => setAuthed(data.authenticated))
      .catch(() => setAuthed(false));
  }, []);

  useEffect(() => {
    setRevealed(false);
  }, [itemKey, stage]);

  useEffect(() => {
    if (!unlocked) return;
    let alive = true;
    apiRequest<{ team: AdminTeamInfo }>(`/api/admin/teams/${teamId}`)
      .then((data) => {
        if (alive) setInfo(data.team.stages.find((s) => s.stage === stage) ?? null);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [unlocked, teamId, stage, itemKey, stageState.status]);

  const judge = async (decision: "pass" | "retry") => {
    setBusy(decision);
    setError(null);
    try {
      const data = await apiRequest<{ state: TeamState }>(`/api/admin/teams/${teamId}`, {
        method: "POST",
        body: { action: "judge", stage, decision },
      });
      onState(data.state);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (!unlocked) {
    return (
      <div className="rounded-xl bg-night p-5 text-cream">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-gold-2">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold">關主控制台</h2>
            <p className="text-xs text-cream/65">通過／重新挑戰與答案揭曉，僅限關主使用</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => (authed ? setUnlocked(true) : setAskPasscode(true))}
          className="btn btn-gold mt-4 w-full"
        >
          <KeyRound className="h-4 w-4" /> 解鎖關主控制台
        </button>
        <PasscodeModal
          open={askPasscode}
          onClose={() => setAskPasscode(false)}
          onSuccess={() => {
            setAuthed(true);
            setUnlocked(true);
            setAskPasscode(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-night p-5 text-cream">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-gold-2">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold">關主控制台</h2>
            <p className="text-xs text-cream/60">已解鎖 · 本關挑戰 {stageState.attempts} 次</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setUnlocked(false);
            setRevealed(false);
          }}
          className="btn btn-ghost btn-sm text-cream"
        >
          <Lock className="h-3.5 w-3.5" /> 鎖定
        </button>
      </div>

      {note && <p className="mt-3 rounded-lg bg-white/10 px-3 py-2 text-sm text-cream/90">{note}</p>}

      {stage > 1 && (
        <div className="mt-4 rounded-lg bg-white/5 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-cream/65">目前題目</span>
            <button
              type="button"
              onClick={() => setRevealed((value) => !value)}
              disabled={!hasItem}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-2 hover:underline disabled:opacity-40"
            >
              {revealed ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> 隱藏答案
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> 揭曉答案
                </>
              )}
            </button>
          </div>
          {!hasItem ? (
            <p className="mt-2 text-sm text-cream/55">尚未抽取題目</p>
          ) : revealed && info ? (
            <div className="mt-2">
              <p className="font-display text-2xl font-bold text-gold-2">{info.itemLabel}</p>
              {info.itemSubtitle && (
                <p className="mt-1 text-sm text-cream/70">— {info.itemSubtitle}</p>
              )}
              {info.fullImageUrl && (
                <img src={info.fullImageUrl} alt="完整照片" className="mt-2 max-h-56 w-full rounded-lg object-contain" />
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-cream/55">答案已隱藏，只有關主可以揭曉</p>
          )}
        </div>
      )}

      {children}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => judge("pass")}
          disabled={!hasItem || stageState.status === "passed" || busy !== null}
          className="btn btn-success"
        >
          <Check className="h-4 w-4" /> 通過
        </button>
        <button
          type="button"
          onClick={() => judge("retry")}
          disabled={!hasItem || stageState.status === "pending" || busy !== null}
          className="btn btn-ghost text-cream"
        >
          <RotateCcw className="h-4 w-4" /> 重新挑戰
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-[#ffb3b3]">{error}</p>}
    </div>
  );
}
