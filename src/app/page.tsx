"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Gift, ShieldCheck, Sparkles, Users } from "lucide-react";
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
    icon: Sparkles,
    title: "重新挑戰",
    text: "沒過關可以重新抽題再試一次，四關都通過就破關！",
  },
];

export default function HomePage() {
  const [last, setLast] = useState<StoredTeam | null>(null);

  useEffect(() => {
    setLast(recallTeam());
  }, []);

  return (
    <>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-20 pb-16 sm:px-6 lg:px-8">
        <section className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <p className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3.5 py-1.5 text-xs font-semibold tracking-[0.2em] text-gold-2">
              <Sparkles className="h-3.5 w-3.5" /> 班級聖誕派對 · 分組闖關
            </p>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.05] tracking-tight text-snow sm:text-6xl lg:text-7xl">
              Christmas
              <span className="block italic text-gold">Party</span>
              Challenge
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/80 sm:text-lg">
              四個關卡、四位關主。每一組依序完成「動作模仿」、「你畫我猜」、「猜猜照片中的人」與「猜歌大賽」，由關主現場判定是否通過。
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/setup" className="btn btn-primary px-7 py-4 text-base">
                開始遊戲 <ArrowRight className="h-5 w-5" />
              </Link>
              {last && (
                <Link href={`/team/${last.id}`} className="btn btn-ghost px-6 py-4 text-base">
                  繼續：第 {last.number} 隊 {last.name}
                </Link>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="mx-auto w-full max-w-sm"
          >
            <ChristmasTree lit={4} className="float-slow w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.5)]" />
          </motion.div>
        </section>

        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold text-snow sm:text-3xl">四個關卡</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STAGES.map((meta) => (
              <div key={meta.number} className="card-glass p-6 text-cream">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold tracking-[0.25em] text-gold-2">
                    STAGE {meta.code}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gold/15 text-gold-2">
                    <StageIcon stage={meta.number} className="h-5 w-5" />
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-snow">{meta.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-cream/75">{meta.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-bold text-snow sm:text-3xl">遊戲規則</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {RULES.map((rule, index) => {
              const Icon = rule.icon;
              return (
                <div key={rule.title} className="card-cream p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pine text-gold-2">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-sm font-bold text-berry">STEP {index + 1}</span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold">{rule.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{rule.text}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-10 text-center text-xs text-cream/45 sm:px-6">
        Christmas Party Challenge · 班級聖誕派對專用 ｜{" "}
        <Link href="/admin" className="underline-offset-4 hover:text-cream hover:underline">
          管理員後台
        </Link>
      </footer>
    </>
  );
}
