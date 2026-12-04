"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Users } from "lucide-react";
import { apiRequest, friendlyError, recallTeam, rememberTeam, type StoredTeam } from "@/lib/client";
import type { TeamState } from "@/lib/types";

const QUICK_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export default function SetupPage() {
  const router = useRouter();
  const [number, setNumber] = useState<number | null>(null);
  const [custom, setCustom] = useState("");
  const [name, setName] = useState("");
  const [existing, setExisting] = useState<TeamState | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<StoredTeam | null>(null);

  useEffect(() => {
    setLast(recallTeam());
  }, []);

  const selected = number ?? (custom.trim() ? Number(custom) : null);
  const validNumber = selected !== null && Number.isInteger(selected) && selected >= 1 && selected <= 99;

  // 選擇編號後，先確認這個編號是否已經有隊伍
  useEffect(() => {
    if (!validNumber || selected === null) {
      setExisting(null);
      return;
    }
    let alive = true;
    setChecking(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/teams?number=${selected}`, { cache: "no-store" });
        if (!alive) return;
        if (res.ok) {
          const data = (await res.json()) as { state: TeamState };
          setExisting(data.state);
          setName(data.state.team.name);
        } else {
          setExisting(null);
        }
      } catch {
        if (alive) setExisting(null);
      } finally {
        if (alive) setChecking(false);
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [selected, validNumber]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validNumber || selected === null) {
      setError("請選擇隊伍編號");
      return;
    }
    if (!name.trim()) {
      setError("請輸入隊伍名稱");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const data = await apiRequest<{ state: TeamState }>("/api/teams", {
        method: "POST",
        body: { name: name.trim(), number: selected },
      });
      rememberTeam(data.state.team);
      router.push(`/team/${data.state.team.id}`);
    } catch (err) {
      setError(friendlyError(err));
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
      <div className="mb-5">
        <Link href="/" className="btn btn-outline btn-sm">
          <ArrowLeft className="h-4 w-4" /> 首頁
        </Link>
      </div>

      <form onSubmit={submit} className="card-cream p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-pine text-snow">
            <Users className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">建立隊伍</h1>
            <p className="text-sm text-ink-2">輸入隊伍名稱並選擇隊伍編號</p>
          </div>
        </div>

        <fieldset className="mt-6">
          <legend className="text-sm font-semibold">隊伍編號</legend>
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {QUICK_NUMBERS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setNumber(value);
                  setCustom("");
                }}
                className={`rounded-lg py-3 font-display text-lg font-bold transition ${
                  number === value ? "bg-pine text-snow" : "bg-ink/5 text-ink hover:bg-ink/10"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={99}
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value);
              setNumber(null);
            }}
            placeholder="其他編號（13～99）"
            className="input input-sm mt-3 sm:w-56"
          />
        </fieldset>

        <div className="mt-5">
          <label htmlFor="team-name" className="block text-sm font-semibold">
            隊伍名稱
          </label>
          <input
            id="team-name"
            value={name}
            maxLength={24}
            onChange={(e) => setName(e.target.value)}
            placeholder="例如：聖誕快樂隊"
            className="input mt-1.5"
          />
        </div>

        {checking && <p className="mt-3 text-xs text-ink-2">檢查隊伍紀錄中…</p>}
        {!checking && existing && (
          <p className="mt-3 rounded-lg border border-gold/45 bg-gold/15 px-3 py-2 text-sm leading-relaxed text-ink-2">
            第 {existing.team.number} 隊已經存在（{existing.team.name}），已通過{" "}
            {existing.stages.filter((s) => s.status === "passed").length} 關。繼續後會接續這份紀錄。
          </p>
        )}
        {error && <p className="mt-3 text-sm text-berry-2">{error}</p>}

        <button type="submit" disabled={busy || checking} className="btn btn-primary mt-6 w-full py-3.5 text-base">
          {busy ? "建立中…" : existing ? "接續紀錄並開始" : "建立隊伍並開始"}
          <ArrowRight className="h-5 w-5" />
        </button>
      </form>

      {last && !existing && (
        <p className="mt-4 text-center text-sm text-ink-2">
          上次使用的是第 {last.number} 隊 {last.name}，
          <Link href={`/team/${last.id}`} className="text-pine font-semibold underline underline-offset-4">
            直接繼續
          </Link>
          。
        </p>
      )}
    </main>
  );
}
