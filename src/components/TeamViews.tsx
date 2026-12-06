"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Lock, RotateCcw, Sparkles, Trophy, Users } from "lucide-react";
import { ChristmasTree, ConfettiBurst } from "@/components/Decor";
import { StageFourView, StageOneView, StageThreeView, StageTwoView } from "@/components/StageViews";
import { Celebration, StageIcon, StatusChip } from "@/components/ui";
import { useTeamState } from "@/hooks/useGame";
import { apiRequest, formatTime, friendlyError } from "@/lib/client";
import { STAGES, type StageNumber, type TeamState } from "@/lib/types";

function LoadingBlock() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 2500);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 pt-16 pb-16">
      <div className="card-glass px-8 py-6 text-center">
        <p className="flex items-center justify-center gap-1.5 text-sm tracking-widest text-ink-2">
          載入中
          <span aria-hidden className="loading-dot inline-block h-1.5 w-1.5 rounded-full bg-ink-2" />
          <span
            aria-hidden
            className="loading-dot inline-block h-1.5 w-1.5 rounded-full bg-ink-2"
            style={{ animationDelay: "0.15s" }}
          />
          <span
            aria-hidden
            className="loading-dot inline-block h-1.5 w-1.5 rounded-full bg-ink-2"
            style={{ animationDelay: "0.3s" }}
          />
        </p>
        {slow && (
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-ink-2">
            資料庫喚醒中，最長可能需要約一分鐘。畫面就緒後會自動繼續，不用重新整理。
          </p>
        )}
      </div>
    </div>
  );
}

function OfflineBar({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold/50 bg-gold/15 px-4 py-2.5 text-sm text-ink">
      <span>連線不穩定，正在自動重試。</span>
      <button type="button" onClick={onRetry} className="btn btn-outline btn-sm">
        立即重試
      </button>
    </div>
  );
}

function ErrorBlock({ message, teamId }: { message: string; teamId: number }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 items-center px-4 pt-16 pb-16">
      <div className="card-cream w-full p-7 text-center">
        <h1 className="font-display text-2xl font-bold">無法載入隊伍資料</h1>
        <p className="mt-2 text-sm text-ink-2">{friendlyError(message)}</p>
        <div className="mt-5 flex flex-col gap-3">
          <Link href={`/team/${teamId}`} className="btn btn-primary">
            重新載入
          </Link>
          <Link href="/setup" className="btn btn-outline">
            重新建立隊伍
          </Link>
        </div>
      </div>
    </div>
  );
}

/** 關卡選擇 */
export function TeamHub({ teamId }: { teamId: number }) {
  const { state, error, offline, refresh } = useTeamState(teamId);

  // 已有資料時不因短暫的網路錯誤而整頁替換
  if (!state) return error ? <ErrorBlock message={error} teamId={teamId} /> : <LoadingBlock />;

  const passed = state.stages.filter((s) => s.status === "passed").length;
  const allPassed = passed === STAGES.length;
  const nextUp = state.stages.find((s) => s.unlocked && s.status !== "passed")?.stage ?? null;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-berry">
            TEAM {String(state.team.number).padStart(2, "0")}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">{state.team.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-ink/15 bg-white/70 px-3.5 py-2 text-sm text-ink-2">
            已完成 <b className="text-pine">{passed}</b> / {STAGES.length} 關
          </div>
          <Link href={`/team/${teamId}/results`} className="btn btn-outline">
            <Trophy className="h-4 w-4" /> 結果
          </Link>
        </div>
      </header>

      {offline && <OfflineBar onRetry={() => void refresh()} />}

      <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-ink/10">
        <motion.div
          className="candy-stripe h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${(passed / STAGES.length) * 100}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
      {allPassed && (
        <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-pine">
          <Sparkles className="h-4 w-4 text-gold" /> 四關全數通過，可到結果頁查看！
        </p>
      )}

      <section className="mt-8 grid gap-5 lg:grid-cols-3">
        {STAGES.map((meta, index) => {
          const stage = state.stages.find((s) => s.stage === meta.number)!;
          const locked = !stage.unlocked;
          const isPassed = stage.status === "passed";
          const isNext = meta.number === nextUp;
          const label = isPassed
            ? "回顧這一關"
            : stage.status === "retry"
              ? "再次挑戰"
              : stage.status === "in_progress"
                ? "繼續挑戰"
                : "進入關卡";
          return (
            <motion.div
              key={meta.number}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: Math.min(index * 0.06, 0.18),
                duration: 0.35,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`card-cream card-hover relative flex flex-col p-5 ${locked ? "opacity-60" : ""} ${
                isNext ? "next-up" : ""
              }`}
            >
              {isPassed && (
                <span
                  aria-hidden
                  className="stamp-wobble pointer-events-none absolute -top-3 right-14 rounded-md border-2 border-holly bg-snow px-2 py-0.5 font-display text-sm font-black tracking-widest text-holly shadow-[0_4px_10px_-4px_rgba(31,90,60,0.4)]"
                >
                  過關
                </span>
              )}
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-berry">
                  STAGE {meta.code}
                  {isNext && (
                    <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] tracking-normal text-[#221a08]">
                      輪到你們！
                    </span>
                  )}
                </span>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    isNext ? "bg-gold/20 text-[#7a5b16]" : isPassed ? "bg-holly/10 text-holly" : "bg-paper-2 text-pine"
                  }`}
                >
                  <StageIcon stage={meta.number} className={`h-5 w-5 ${isNext ? "animate-bob" : ""}`} />
                </span>
              </div>
              <h2 className="mt-3.5 font-display text-xl font-bold leading-snug text-ink">{meta.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-2">{meta.description}</p>
              <div className="mt-5 flex items-center justify-between gap-2">
                <StatusChip status={stage.status} />
                <span className="text-xs text-ink-2">挑戰 {stage.attempts} 次</span>
              </div>
              {!locked && stage.status !== "passed" && stage.currentItemId !== null && (
                <p className="animate-breathe mt-2 rounded-md border border-gold/50 bg-gold/15 px-2.5 py-1.5 text-xs font-semibold text-[#7a5b16]">
                  已抽題 · 等待關主判定
                </p>
              )}
              <div className="mt-5">
                {locked ? (
                  <div className="flex items-center justify-center gap-2 rounded-lg bg-ink/5 px-5 py-3 text-sm font-semibold text-ink-2">
                    <Lock className="h-4 w-4" /> 完成上一關後解鎖
                  </div>
                ) : (
                  <Link
                    href={`/team/${teamId}/stage/${meta.number}`}
                    className={`btn w-full ${isPassed ? "btn-outline" : "btn-primary"} ${isNext ? "btn-shine" : ""}`}
                  >
                    {label}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </motion.div>
          );
        })}
      </section>

      <div className="mt-8 flex items-center justify-center gap-4 text-center text-sm">
        <Link href="/setup" className="text-ink-2 underline-offset-4 hover:text-ink hover:underline">
          切換隊伍
        </Link>
        <span aria-hidden className="text-ink/25">
          ｜
        </span>
        <Link href="/admin" className="text-ink-2 underline-offset-4 hover:text-ink hover:underline">
          關主後台
        </Link>
      </div>
    </main>
  );
}

/** 關卡外框：依關卡編號載入對應的專屬介面 */
export function StageClient({ teamId, stage }: { teamId: number; stage: StageNumber }) {
  const { state, error, offline, refresh, applyState, offsetRef } = useTeamState(teamId);
  const [dismissed, setDismissed] = useState<string | null>(null);

  if (!state) return error ? <ErrorBlock message={error} teamId={teamId} /> : <LoadingBlock />;

  const current = state.stages.find((s) => s.stage === stage)!;
  const meta = STAGES.find((m) => m.number === stage)!;
  const isLast = stage === STAGES.length;
  const nextHref = isLast ? `/team/${teamId}/results` : `/team/${teamId}/stage/${stage + 1}`;
  const nextLabel = isLast ? "查看結果" : "前往下一關";
  const viewProps = { teamId, stage: current, onState: applyState, offsetRef };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/team/${teamId}`} className="btn btn-outline btn-sm">
          <ArrowLeft className="h-4 w-4" /> 關卡選擇
        </Link>
        <div className="flex items-center gap-2 text-sm text-ink-2">
          <Users className="h-4 w-4" /> 第 {state.team.number} 隊 · {state.team.name}
        </div>
      </div>

      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold tracking-[0.2em] text-berry">STAGE {meta.code}</span>
          <StatusChip status={current.status} />
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">{meta.title}</h1>
        <p className="mt-1 text-sm text-ink-2">{meta.description}</p>
        {offline && current.unlocked && <OfflineBar onRetry={() => void refresh()} />}
      </header>

      {!current.unlocked ? (
        <div className="card-cream p-8 text-center">
          <Lock className="mx-auto h-10 w-10 text-ink/30" />
          <h2 className="mt-3 font-display text-xl font-bold">這一關還沒解鎖</h2>
          <p className="mt-1 text-sm text-ink-2">請先完成上一關並由關主判定通過。</p>
          <Link href={`/team/${teamId}`} className="btn btn-primary mt-5">
            回到關卡選擇
          </Link>
        </div>
      ) : stage === 1 ? (
        <StageOneView {...viewProps} />
      ) : stage === 2 ? (
        <StageTwoView {...viewProps} />
      ) : stage === 3 ? (
        <StageThreeView {...viewProps} />
      ) : (
        <StageFourView {...viewProps} />
      )}

      <Celebration
        open={current.status === "passed" && dismissed !== current.passedAt}
        subtitle={`${meta.title} 挑戰成功`}
        nextHref={nextHref}
        nextLabel={nextLabel}
        onClose={() => setDismissed(current.passedAt)}
      />
    </main>
  );
}

/** 結果頁 */
export function ResultsView({ teamId }: { teamId: number }) {
  const router = useRouter();
  const { state, error, applyState } = useTeamState(teamId);
  const [busy, setBusy] = useState(false);

  if (!state) return error ? <ErrorBlock message={error} teamId={teamId} /> : <LoadingBlock />;

  const passed = state.stages.filter((s) => s.status === "passed").length;
  const allPassed = passed === STAGES.length;

  const restart = async () => {
    if (!window.confirm("確定要重新開始嗎？這一隊的闖關紀錄會全部清除。")) return;
    setBusy(true);
    try {
      const data = await apiRequest<{ state: TeamState }>(`/api/teams/${teamId}`, { method: "POST" });
      applyState(data.state);
      router.push(`/team/${teamId}`);
    } catch (err) {
      window.alert((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-12">
      <ConfettiBurst fireKey={allPassed ? "all-passed" : null} waves={3} />
      <div className="mb-6">
        <Link href={`/team/${teamId}`} className="btn btn-outline btn-sm">
          <ArrowLeft className="h-4 w-4" /> 關卡選擇
        </Link>
      </div>
      <div className="card-cream p-6 sm:p-10">
        <div className="grid items-center gap-8 md:grid-cols-[200px_minmax(0,1fr)]">
          <div className="mx-auto w-44">
            <ChristmasTree lit={passed} className="w-full" />
          </div>
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-berry">
              TEAM {String(state.team.number).padStart(2, "0")}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{state.team.name}</h1>
            {allPassed ? (
              <motion.p
                initial={{ scale: 0.6, rotate: -6, opacity: 0 }}
                animate={{ scale: 1, rotate: -2, opacity: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 14, delay: 0.2 }}
                className="mt-3 inline-flex items-center gap-2 rounded-xl border-2 border-gold bg-gold/15 px-4 py-2 font-display text-2xl font-black text-pine"
              >
                <Sparkles className="h-6 w-6 text-gold" />
                四關全數通過！
              </motion.p>
            ) : (
              <p className="mt-3 inline-flex items-center gap-2 font-display text-xl font-semibold text-pine">
                總完成關卡數：{passed} / {STAGES.length}
              </p>
            )}

            <div className="mt-5 space-y-2.5">
              {state.stages.map((stage) => {
                const meta = STAGES.find((m) => m.number === stage.stage)!;
                return (
                  <div
                    key={stage.stage}
                    className="flex items-center justify-between gap-3 rounded-lg border border-ink/10 bg-white px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-paper-2 text-pine">
                        <StageIcon stage={stage.stage} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-base font-semibold">{meta.title}</p>
                        <p className="text-xs text-ink-2">
                          挑戰 {stage.attempts} 次
                          {stage.passedAt ? ` · ${formatTime(stage.passedAt)} 通過` : ""}
                        </p>
                      </div>
                    </div>
                    <StatusChip status={stage.status} />
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href={`/team/${teamId}`} className="btn btn-primary">
                回到關卡選擇
              </Link>
              <button
                type="button"
                onClick={restart}
                disabled={busy}
                className="btn btn-outline btn-sm text-ink-2"
              >
                <RotateCcw className="h-3.5 w-3.5" /> {busy ? "重置中…" : "重新開始"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
