"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Image as ImageIcon,
  ListChecks,
  LogOut,
  Music,
  RefreshCw,
  RotateCcw,
  ScanFace,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { Stage1Panel, Stage2Panel, Stage3Panel, Stage4Panel } from "@/components/admin/ContentPanels";
import { StageIcon, StatusChip } from "@/components/ui";
import { useAdminOverview } from "@/hooks/useGame";
import { apiRequest, formatDuration } from "@/lib/client";
import { STAGES, type AdminOverview, type AdminTeamInfo } from "@/lib/types";

export function AdminLogin({
  defaultPasscode,
  onSuccess,
}: {
  defaultPasscode: boolean;
  onSuccess: () => void;
}) {
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 pt-24 pb-16">
      <form onSubmit={submit} className="card-cream w-full p-7">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-pine text-snow">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">管理員登入</h1>
            <p className="text-xs text-ink-2">管理題庫、查看各組進度與手動判定</p>
          </div>
        </div>
        <label htmlFor="admin-passcode" className="mt-5 block text-sm font-semibold">
          通行碼
        </label>
        <input
          id="admin-passcode"
          type="password"
          autoComplete="current-password"
          enterKeyHint="go"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          placeholder="請輸入通行碼"
          className="input mt-1.5"
        />
        {error && <p className="mt-3 text-sm text-berry-2">{error}</p>}
        {defaultPasscode && (
          <p className="mt-3 rounded-lg border border-gold/45 bg-gold/15 px-3 py-2 text-xs leading-relaxed text-ink-2">
            尚未設定 ADMIN_PASSCODE 環境變數，目前使用預設通行碼 <b>1225</b>。正式活動前請先設定。
          </p>
        )}
        <button type="submit" disabled={busy || !passcode} className="btn btn-primary mt-5 w-full">
          {busy ? "登入中…" : "登入"}
        </button>
      </form>
    </main>
  );
}

function TeamsPanel({
  overview,
  onRefresh,
}: {
  overview: AdminOverview | null;
  onRefresh: () => Promise<void>;
}) {
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const act = async (teamId: number, body: Record<string, unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(teamId);
    setError(null);
    try {
      await apiRequest(`/api/admin/teams/${teamId}`, { method: "POST", body });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const removeTeam = async (team: AdminTeamInfo) => {
    if (!window.confirm(`確定要刪除「${team.name}」嗎？刪除後無法復原。`)) return;
    setBusy(team.id);
    setError(null);
    try {
      await apiRequest(`/api/admin/teams/${team.id}`, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (!overview) return <p className="text-sm text-ink-2">載入中…</p>;
  if (overview.teams.length === 0) {
    return (
      <div className="card-cream p-8 text-center">
        <Users className="mx-auto h-10 w-10 text-ink/30" />
        <h2 className="mt-3 font-display text-xl font-bold">還沒有隊伍</h2>
        <p className="mt-1 text-sm text-ink-2">隊伍建立後，這裡會即時顯示各組的闖關進度。</p>
      </div>
    );
  }

  // 已抽題、尚未判定（Stage 2 計時中不算在等）
  const waiting = overview.teams.flatMap((team) =>
    team.stages
      .filter(
        (s) =>
          (s.status === "in_progress" || s.status === "retry") &&
          s.currentItemId !== null &&
          !(s.stage === 2 && s.timer?.running),
      )
      .map((s) => ({ team, stage: s })),
  );

  return (
    <div className="space-y-4">
      {error && (
        <p className="rounded-lg border border-berry/35 bg-berry/10 px-4 py-3 text-sm text-berry-2">{error}</p>
      )}
      {waiting.length > 0 && (
        <section className="card-cream p-5">
          <h2 className="font-display text-lg font-bold text-ink">等待判定（{waiting.length}）</h2>
          <p className="mt-1 text-xs text-ink-2">已抽題、還沒判定的關卡。可以直接在這裡判定，不用找出那張隊伍卡。</p>
          <div className="mt-3 space-y-2">
            {waiting.map(({ team, stage }) => {
              const meta = STAGES.find((m) => m.number === stage.stage)!;
              const isBusy = busy === team.id;
              return (
                <div
                  key={`${team.id}-${stage.stage}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 bg-white px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      第 {team.number} 隊 {team.name} ·{" "}
                      <span className="font-bold text-berry">STAGE {meta.code}</span> {meta.title}
                    </p>
                    <p className="truncate text-xs text-ink-2">
                      目前題目：{stage.itemLabel ?? "—"}
                      {stage.part ? `（${stage.part}）` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={isBusy || stage.status === "passed"}
                      onClick={() => act(team.id, { action: "judge", stage: stage.stage, decision: "pass" })}
                      className="btn btn-success btn-sm"
                    >
                      <Check className="h-3.5 w-3.5" /> 通過
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || stage.status === "pending"}
                      onClick={() => act(team.id, { action: "judge", stage: stage.stage, decision: "retry" })}
                      className="btn btn-outline btn-sm"
                    >
                      重新挑戰
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {overview.teams.map((team) => {
        const passed = team.stages.filter((s) => s.status === "passed").length;
        const isBusy = busy === team.id;
        return (
          <article key={team.id} className="card-cream card-hover p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-pine font-display text-lg font-bold text-snow">
                  {team.number}
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold text-ink">{team.name}</h3>
                  <p className="text-xs text-ink-2">
                    第 {team.number} 隊 · 已完成 {passed} / {STAGES.length} 關
                  </p>
                </div>
              </div>
              <details className="relative">
                <summary className="btn btn-outline btn-sm cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
                  更多
                </summary>
                <div className="absolute right-0 z-20 mt-1 w-52 rounded-lg border border-ink/15 bg-white p-1.5 shadow-lg">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={(e) => {
                      e.currentTarget.closest("details")?.removeAttribute("open");
                      act(team.id, { action: "reset" }, `確定要重置「${team.name}」的全部闖關進度嗎？`);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-ink hover:bg-ink/5 disabled:opacity-45"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> 重置全部進度
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={(e) => {
                      e.currentTarget.closest("details")?.removeAttribute("open");
                      removeTeam(team);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-berry-2 hover:bg-berry/10 disabled:opacity-45"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> 刪除隊伍
                  </button>
                  <div className="my-1 h-px bg-ink/10" />
                  <p className="px-2.5 py-1 text-xs font-semibold text-ink-2">重置單一關卡</p>
                  {team.stages.map((s) => {
                    const m = STAGES.find((x) => x.number === s.stage)!;
                    return (
                      <button
                        key={s.stage}
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.currentTarget.closest("details")?.removeAttribute("open");
                          act(
                            team.id,
                            { action: "judge", stage: s.stage, decision: "reset" },
                            `確定要重置「${team.name}」的 Stage ${m.code} 嗎？`,
                          );
                        }}
                        className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-sm text-ink-2 hover:bg-ink/5 disabled:opacity-45"
                      >
                        重置 Stage {m.code}
                      </button>
                    );
                  })}
                </div>
              </details>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {team.stages.map((stage) => {
                const meta = STAGES.find((m) => m.number === stage.stage)!;
                return (
                  <div key={stage.stage} className="rounded-lg border border-ink/10 bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-ink-2">
                        <StageIcon stage={stage.stage} className="h-4 w-4 text-berry" /> STAGE {meta.code}
                      </span>
                      <StatusChip status={stage.status} />
                    </div>
                    <p className="mt-2 font-display text-base font-semibold">{meta.title}</p>
                    <p className="mt-1 text-xs text-ink-2">挑戰次數：{stage.attempts}</p>
                    <p className="mt-1 truncate text-xs text-ink-2">
                      目前題目：{stage.itemLabel ?? "尚未抽題"}
                      {stage.part ? `（${stage.part}）` : ""}
                    </p>
                    {stage.timer && (
                      <p className="mt-1 text-xs text-ink-2">
                        計時：{formatDuration(stage.timer.remainingMs)}
                        {stage.timer.running ? "（進行中）" : ""}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy || stage.currentItemId === null || stage.status === "passed"}
                        onClick={() => act(team.id, { action: "judge", stage: stage.stage, decision: "pass" })}
                        className="btn btn-success btn-sm"
                      >
                        <Check className="h-3.5 w-3.5" /> 通過
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || stage.currentItemId === null || stage.status === "pending"}
                        onClick={() => act(team.id, { action: "judge", stage: stage.stage, decision: "retry" })}
                        className="btn btn-outline btn-sm"
                      >
                        重新挑戰
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        );
      })}
    </div>
  );
}

type Tab = "teams" | "stage1" | "stage2" | "stage3" | "stage4";

export function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("teams");
  const [revision, setRevision] = useState(0);
  const [sampleBusy, setSampleBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { overview, refresh } = useAdminOverview();

  const sampleTotal = overview
    ? overview.counts.samples.stage1 + overview.counts.samples.stage2 + overview.counts.samples.stage3 + overview.counts.samples.stage4
    : 0;

  const removeSamples = async () => {
    if (!window.confirm("確定要刪除全部範例內容嗎？")) return;
    setSampleBusy(true);
    setActionError(null);
    try {
      await apiRequest("/api/admin/content/samples", { method: "DELETE" });
      await refresh();
      setRevision((value) => value + 1);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setSampleBusy(false);
    }
  };

  const loadSamples = async () => {
    setSampleBusy(true);
    setActionError(null);
    try {
      await apiRequest("/api/admin/content/samples", { method: "POST" });
      await refresh();
      setRevision((value) => value + 1);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setSampleBusy(false);
    }
  };

  const tabs: { id: Tab; label: string; count: number; icon: React.ReactNode }[] = [
    { id: "teams", label: "各組進度", count: overview?.counts.teams ?? 0, icon: <Users className="h-4 w-4" /> },
    { id: "stage1", label: "Stage 01 動作照片", count: overview?.counts.stage1 ?? 0, icon: <ImageIcon className="h-4 w-4" /> },
    { id: "stage2", label: "Stage 02 題庫", count: overview?.counts.stage2 ?? 0, icon: <ListChecks className="h-4 w-4" /> },
    { id: "stage3", label: "Stage 03 裁切照片", count: overview?.counts.stage3 ?? 0, icon: <ScanFace className="h-4 w-4" /> },
    { id: "stage4", label: "Stage 04 猜歌題庫", count: overview?.counts.stage4 ?? 0, icon: <Music className="h-4 w-4" /> },
  ];

  const cleared = overview ? overview.teams.filter((t) => t.stages.every((s) => s.status === "passed")).length : 0;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-20 pb-16 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-pine text-snow">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#8a6a25]">ADMIN</p>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">闖關管理後台</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => void refresh()} className="btn btn-outline btn-sm">
            <RefreshCw className="h-3.5 w-3.5" /> 重新整理
          </button>
          <button type="button" onClick={onLogout} className="btn btn-outline btn-sm">
            <LogOut className="h-3.5 w-3.5" /> 登出
          </button>
        </div>
      </header>

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "隊伍數", value: overview?.counts.teams ?? "—" },
          { label: "全部破關", value: overview ? cleared : "—" },
          { label: "已通過關卡", value: overview ? overview.teams.reduce((sum, t) => sum + t.stages.filter((s) => s.status === "passed").length, 0) : "—" },
          { label: "題庫內容", value: overview ? overview.counts.stage1 + overview.counts.stage2 + overview.counts.stage3 + overview.counts.stage4 : "—" },
        ].map((stat) => (
          <div key={stat.label} className="card-glass px-4 py-3">
            <p className="text-xs text-ink-2">{stat.label}</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-ink">{stat.value}</p>
          </div>
        ))}
      </section>

      {sampleTotal > 0 ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold/50 bg-gold/15 px-4 py-3 text-sm text-ink">
          <p className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#8a6a25]" />
            <span>
              題庫中目前有 <b>{sampleTotal}</b> 筆範例內容（AI 生成的虛構人物照片與示範題目）。正式活動前請刪除並換上自己的內容。
            </span>
          </p>
          <button type="button" onClick={removeSamples} disabled={sampleBusy} className="btn btn-gold btn-sm">
            刪除全部範例
          </button>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink/15 bg-paper-2 px-4 py-3 text-sm text-ink-2">
          <span>題庫目前沒有範例內容。想先體驗流程，可以載入範例照片與題目。</span>
          <button type="button" onClick={loadSamples} disabled={sampleBusy} className="btn btn-outline btn-sm">
            載入範例內容
          </button>
        </div>
      )}

      {actionError && (
        <p className="mt-3 rounded-lg border border-berry/35 bg-berry/10 px-4 py-3 text-sm text-berry-2">
          {actionError}
        </p>
      )}

      <nav className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${
              tab === item.id
                ? "border-pine-2 bg-pine text-snow"
                : "border-ink/15 bg-white/60 text-ink-2 hover:bg-white"
            }`}
          >
            {item.icon}
            {item.label}
            <span
              className={`rounded px-1.5 py-0.5 text-xs ${
                tab === item.id ? "bg-white/20" : "bg-ink/10"
              }`}
            >
              {item.count}
            </span>
          </button>
        ))}
      </nav>

      <section className="mt-6">
        {tab === "teams" && <TeamsPanel overview={overview} onRefresh={refresh} />}
        {tab === "stage1" && <Stage1Panel key={`s1-${revision}`} />}
        {tab === "stage2" && <Stage2Panel key={`s2-${revision}`} />}
        {tab === "stage3" && <Stage3Panel key={`s3-${revision}`} />}
        {tab === "stage4" && <Stage4Panel key={`s4-${revision}`} />}
      </section>
    </main>
  );
}
