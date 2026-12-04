import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { FontLoader, Snowfall, StringLights } from "@/components/Decor";

export const metadata: Metadata = {
  title: "聖誕派對闖關｜Christmas Party Challenge",
  description: "班級聖誕派對分組闖關：動作模仿、你畫我猜、猜猜照片中的人、猜歌大賽。",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='M50 14 L86 72 L14 72 Z' fill='%231d5a44'/><rect x='43' y='72' width='14' height='16' rx='2' fill='%238a5a35'/><path d='M50 4 l4 9 10 1 -7 6 2 10 -9-5 -9 5 2-10 -7-6 10-1 z' fill='%23c99a33'/></svg>",
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f2e7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body className="min-h-dvh font-sans text-ink antialiased selection:bg-gold selection:text-night">
        <FontLoader />
        <Snowfall />
        <StringLights />
        <div aria-hidden className="top-stripe" />
        <div className="relative z-10 flex min-h-dvh flex-col">{children}</div>
      </body>
    </html>
  );
}
