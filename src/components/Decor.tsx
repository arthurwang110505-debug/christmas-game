"use client";

import { useEffect } from "react";

const FONT_URL =
  "https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@600;700;900&display=swap";

/** 以非阻塞方式載入標題字型；失敗時自動退回系統字型 */
export function FontLoader() {
  useEffect(() => {
    if (document.querySelector(`link[href="${FONT_URL}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FONT_URL;
    document.head.appendChild(link);
  }, []);
  return null;
}

const BAUBLES = [
  { x: 88, y: 104, c: "#c2424a", t: 1 },
  { x: 116, y: 100, c: "#c99a33", t: 1 },
  { x: 92, y: 138, c: "#e8cd93", t: 2 },
  { x: 70, y: 142, c: "#c2424a", t: 2 },
  { x: 108, y: 152, c: "#c2424a", t: 2 },
  { x: 132, y: 138, c: "#c99a33", t: 2 },
  { x: 100, y: 190, c: "#c99a33", t: 3 },
  { x: 62, y: 192, c: "#c2424a", t: 3 },
  { x: 84, y: 206, c: "#e8cd93", t: 3 },
  { x: 116, y: 204, c: "#c2424a", t: 3 },
  { x: 142, y: 192, c: "#c99a33", t: 3 },
];

/**
 * 平面風格的聖誕樹：lit 代表已點亮的層數（0～4），用來呈現闖關進度。
 * 沒有光暈與動畫，只靠顏色區分亮滅。
 */
export function ChristmasTree({ lit = 3, className = "w-64" }: { lit?: number; className?: string }) {
  return (
    <svg viewBox="0 0 200 250" className={className} role="img" aria-label="聖誕樹">
      <ellipse cx="100" cy="240" rx="58" ry="6" fill="rgba(33, 49, 42, 0.12)" />
      <rect x="91" y="214" width="18" height="24" rx="3" fill="#8a5a35" />
      <path d="M100 118 L182 220 L18 220 Z" fill="#2a6e54" />
      <path d="M100 74 L162 168 L38 168 Z" fill="#2f7a5e" />
      <path d="M100 34 L140 116 L60 116 Z" fill="#35876a" />
      {BAUBLES.map((bauble, index) => {
        const on = lit >= bauble.t;
        return (
          <circle
            key={index}
            cx={bauble.x}
            cy={bauble.y}
            r={on ? 5 : 4}
            fill={on ? bauble.c : "#1f4a3a"}
          />
        );
      })}
      <polygon
        points="100,6 106,20 121,20 109,29 114,43 100,34 86,43 91,29 79,20 94,20"
        fill={lit > 0 ? "#c99a33" : "#b9b09a"}
      />
    </svg>
  );
}
