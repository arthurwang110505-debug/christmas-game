"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Lock, RotateCcw, Sparkles, Trophy, Users } from "lucide-react";
import { ChristmasTree } from "@/components/Decor";
import { StageFourView, StageOneView, StageThreeView, StageTwoView } from "@/components/StageViews";
import { Celebration, StageIcon, StatusChip } from "@/components/ui";
import { useTeamState } from "@/hooks/useGame";
import { apiRequest, formatTime } from "@/lib/client";
import { STAGES, type StageNumber, type TeamState } from "@/lib/types";

function LoadingBlock() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 pt-24 pb-16">
      <p className="animate-pulse text-sm tracking-widest text-cream/60">載入中…</p>
    </div>
  );
}

function ErrorBlock({ message, teamId }: { message: string; teamId: number }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 items-center px-4 pt-24 pb-16">
      <div className="card-cream w-full p-7 text-center">
        <h1 className="font-display text-2xl font-bold">無法載入隊伍資料</h1>
        <p className="mt-2 text-sm text-ink-2">{message}</p>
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
  const { state, error } = useTeamState(teamId);

  // 已有資料時不因短暫的網路錯誤而整頁替換
  if (!state) return error ? <ErrorBlock message={error} teamId={teamId} /> : <LoadingBlock />;

  const passed = state.stages.filter((s) => s.status === "passed").length;
  const allPassed = passed === STAGES.length;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-20 pb-16 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-gold-2">
            TEAM {String(state.team.number).padStart(2, "0")}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-snow sm:text-4xl">{state.team.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-full border border-cream/15 bg-cream/5 px-4 py-2 text-sm text-cream/80">
            已完成 <b className="text-gold-2">{passed}</b> / {STAGES.length} 關
          </div>
          <Link href={`/team/${teamId}/results`} className="btn btn-ghost">
            <Trophy className="h-4 w-4" /> 結果
          </Link>
        </div>
      </header>

      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-cream/10">
        <motion.div
          className="h-full rounded-full bg-linear-to-r from-berry via-gold to-gold-2"
          initial={{ width: 0 }}
          animate={{ width: `${(passed / STAGES.length) * 100}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
          {allPassed && (
        <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-gold-2">
          <Sparkles className="h-4 w-4" /> 恭喜！{STAGES.length} 個關卡全部通過，可以到結果頁看看。
        </p>
      )}

      <section className="mt-8 grid gap-5 lg:grid-cols-3">
        {STAGES.map((meta, index) => {
          const stage = state.stages.find((s) => s.stage === meta.number)!;
          const locked = !stage.unlocked;
          const isPassed = stage.status === "passed";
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
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 * index, duration: 0.45 }}
              className={`card-cream flex flex-col p-6 ${locked ? "opacity-70" : ""}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold tracking-[0.25em] text-berry">STAGE {meta.code}</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pine text-gold-2">
                  <StageIcon stage={meta.number} className="h-5 w-5" />
                </span>
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold leading-snug">{meta.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-2">{meta.description}</p>
              <div className="mt-5 flex items-center justify-between gap-2">
                <StatusChip status={stage.status} />
                <span className="text-xs text-ink-2">挑戰 {stage.attempts} 次</span>
              </div>
              <div className="mt-5">
                {locked ? (
                  <div className="flex items-center justify-center gap-2 rounded-full bg-ink/5 px-5 py-3 text-sm font-semibold text-ink-2">
                    <Lock className="h-4 w-4" /> 完成上一關後解鎖
                  </div>
                ) : (
                  <Link
                    href={`/team/${teamId}/stage/${meta.number}`}
                    className={`btn w-full ${isPassed ? "btn-outline" : "btn-primary"}`}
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

      <div className="mt-8 text-center">
        <Link href="/setup" className="text-sm text-cream/55 underline-offset-4 hover:text-cream hover:underline">
          切換隊伍
        </Link>
      </div>
    </main>
  );
}

/** 關卡外框：依關卡編號載入對應的專屬介面 */
export function StageClient({ teamId, stage }: { teamId: number; stage: StageNumber }) {
  const { state, error, applyState, offsetRef } = useTeamState(teamId);
  const [dismissed, setDismissed] = useState<string | null>(null);

  if (!state) return error ? <ErrorBlock message={error} teamId={teamId} /> : <LoadingBlock />;

  const current = state.stages.find((s) => s.stage === stage)!;
  const meta = STAGES.find((m) => m.number === stage)!;
  const isLast = stage === STAGES.length;
  const nextHref = isLast ? `/team/${teamId}/results` : `/team/${teamId}/stage/${stage + 1}`;
  const nextLabel = isLast ? "查看結果" : "前往下一關";
  const viewProps = { teamId, stage: current, onState: applyState, offsetRef };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-20 pb-16 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/team/${teamId}`} className="btn btn-ghost btn-sm">
          <ArrowLeft className="h-4 w-4" /> 關卡選擇
        </Link>
        <div className="flex items-center gap-2 text-sm text-cream/75">
          <Users className="h-4 w-4 text-gold-2" /> 第 {state.team.number} 隊 · {state.team.name}
        </div>
      </div>

      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-display text-sm font-bold tracking-[0.3em] text-gold-2">STAGE {meta.code}</span>
          <StatusChip status={current.status} dark />
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-snow sm:text-4xl">{meta.title}</h1>
        <p className="mt-1 text-sm text-cream/70">{meta.description}</p>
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
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-20 pb-16 sm:px-6">
      <div className="mb-6">
        <Link href={`/team/${teamId}`} className="btn btn-ghost btn-sm">
          <ArrowLeft className="h-4 w-4" /> 關卡選擇
        </Link>
      </div>
      <div className="card-cream p-6 sm:p-10">
        <div className="grid items-center gap-8 md:grid-cols-[200px_minmax(0,1fr)]">
          <div className="mx-auto w-44">
            <ChristmasTree lit={passed} className="w-full" />
          </div>
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-berry">
              TEAM {String(state.team.number).padStart(2, "0")}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{state.team.name}</h1>
            <p className="mt-3 inline-flex items-center gap-2 font-display text-xl font-semibold text-pine">
              {allPassed && <Sparkles className="h-5 w-5 text-gold" />}
              {allPassed ? `恭喜！${STAGES.length} 關全部破關！` : `總完成關卡數：${passed} / ${STAGES.length}`}
            </p>

            <div className="mt-5 space-y-2.5">
              {state.stages.map((stage) => {
                const meta = STAGES.find((m) => m.number === stage.stage)!;
                return (
                  <div
                    key={stage.stage}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-white/70 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pine text-gold-2">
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

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/team/${teamId}`} className="btn btn-primary">
                回到關卡選擇
              </Link>
              <button type="button" onClick={restart} disabled={busy} className="btn btn-outline">
                <RotateCcw className="h-4 w-4" /> {busy ? "重置中…" : "重新開始"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
