"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Gift, RotateCcw, ShieldCheck, Users } from "lucide-react";
import { ChristmasTree } from "@/components/Decor";
import { StageIcon } from "@/components/ui";
import { recallTeam, type StoredTeam } from "@/lib/client";
import { STAGES } from "@/lib/types";

const RULES = [
  {
    icon: Users,
    title: "先建立隊伍",
    text: "輸入隊伍名稱並選擇隊伍編號，每一隊都會有獨立的闖關紀錄。",
  },
  {
    icon: Gift,
    title: "依序闖關",
    text: "四個關卡依序進行，完成前一關並通過後才會解鎖下一關。",
  },
  {
    icon: ShieldCheck,
    title: "關主判定",
    text: "每一關由關主現場判定「通過」或「重新挑戰」，結果即時同步。",
  },
  {
    icon: RotateCcw,
    title: "重新挑戰",
    text: "沒過關可以重新抽題再試一次，四關都通過就完成挑戰。",
  },
];

const TITLE = Array.from("聖誕派對闖關");
/** 「聖誕」用莓果紅、「闖關」用松綠，其餘維持墨色 */
const TITLE_ACCENT: Record<number, string> = { 0: "text-berry", 1: "text-berry", 4: "text-pine", 5: "text-pine" };

export default function HomePage() {
  const [last, setLast] = useState<StoredTeam | null>(null);

  useEffect(() => {
    setLast(recallTeam());
  }, []);

  return (
    <>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
        <section className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <h1
              aria-label="聖誕派對闖關"
              className="font-display text-5xl font-black leading-[1.15] text-ink sm:text-6xl lg:text-7xl"
            >
              {TITLE.map((char, index) => (
                <span
                  key={index}
                  aria-hidden
                  className={`hop-char ${TITLE_ACCENT[index] ?? ""}`}
                  style={{ animationDelay: `${0.05 + index * 0.07}s` }}
                >
                  {char}
                </span>
              ))}
            </h1>
            <p className="mt-2 text-xs font-bold tracking-[0.35em] text-[#8a6a25]">
              CHRISTMAS PARTY CHALLENGE
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-2">
              班級聖誕派對專用的分組闖關：四個關卡、四位關主，每一組依序完成動作模仿、你畫我猜、猜猜照片中的人與猜歌大賽，由關主現場判定是否通過。
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/setup" className="btn btn-primary btn-shine px-7 py-3.5 text-lg">
                開始遊戲 <ArrowRight className="h-5 w-5" />
              </Link>
              {last && (
                <Link href={`/team/${last.id}`} className="btn btn-outline px-5 py-3 text-base">
                  繼續：第 {last.number} 隊 {last.name}
                </Link>
              )}
            </div>
          </div>

          <div className="mx-auto w-full max-w-[240px]">
            <ChristmasTree lit={4} className="w-full" />
          </div>
        </section>

        <section className="mt-16">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 rotate-45 bg-berry" aria-hidden />
            <h2 className="font-display text-2xl font-bold text-ink">四個關卡</h2>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STAGES.map((meta) => (
              <div key={meta.number} className="card-cream p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-[0.18em] text-berry">
                    STAGE {meta.code}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-paper-2 text-pine">
                    <StageIcon stage={meta.number} className="h-5 w-5" />
                  </span>
                </div>
                <h3 className="mt-3.5 font-display text-lg font-bold text-ink">{meta.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{meta.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 rotate-45 bg-pine" aria-hidden />
            <h2 className="font-display text-2xl font-bold text-ink">遊戲規則</h2>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {RULES.map((rule, index) => {
              const Icon = rule.icon;
              return (
                <div key={rule.title} className="card-glass p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-pine shadow-[0_1px_0_rgba(31,45,39,0.08)]">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-xs font-bold tracking-[0.18em] text-berry">
                      STEP {index + 1}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-ink">{rule.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{rule.text}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-10 text-center text-xs text-ink-2 sm:px-6">
        Christmas Party Challenge · 班級聖誕派對專用 ｜{" "}
        <Link href="/admin" className="underline-offset-4 hover:text-ink hover:underline">
          管理員後台
        </Link>
      </footer>
    </>
  );
}
