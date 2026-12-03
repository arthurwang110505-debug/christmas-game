import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { FontLoader, Snowfall, StringLights } from "@/components/Decor";

export const metadata: Metadata = {
  title: "Christmas Party Challenge｜聖誕派對闖關",
  description: "班級聖誕派對分組闖關遊戲：動作模仿、你畫我猜、猜猜照片中的人是誰。",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🎄</text></svg>",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1a16",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body className="min-h-dvh font-sans text-cream antialiased selection:bg-gold selection:text-night">
        <FontLoader />
        <Snowfall />
        <StringLights />
        <div className="relative z-10 flex min-h-dvh flex-col">{children}</div>
      </body>
    </html>
  );
}
