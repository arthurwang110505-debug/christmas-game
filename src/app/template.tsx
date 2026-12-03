"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";

/** 每次切換頁面都會重新掛載，帶來一致的淡入轉場 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="flex min-h-dvh flex-col"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
