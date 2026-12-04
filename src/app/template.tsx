"use client";

import type { ReactNode } from "react";
import { motion, MotionConfig } from "framer-motion";

/** 每次切換頁面都會重新掛載；全域尊重使用者的減少動態偏好 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className="flex min-h-dvh flex-col"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
