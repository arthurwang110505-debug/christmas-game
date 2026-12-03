"use client";

import { useEffect, useId, useRef, useState } from "react";

const FONT_URL =
  "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500..800;1,9..144,500..700&family=Noto+Serif+TC:wght@600;700;900&display=swap";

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

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  alpha: number;
}

/** 背景飄雪（Canvas） */
export function Snowfall() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = window.innerWidth < 640 ? 40 : 80;
    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 2.2 + 0.8,
      vy: Math.random() * 0.0007 + 0.0003,
      vx: (Math.random() - 0.5) * 0.0004,
      phase: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.45 + 0.2,
    }));

    let width = 0;
    let height = 0;
    let frame = 0;
    let time = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x * width, f.y * height, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.alpha})`;
        ctx.fill();
      }
    };

    const tick = () => {
      time += 0.012;
      for (const f of flakes) {
        f.y += f.vy * (0.6 + f.r / 3);
        f.x += f.vx + Math.sin(time + f.phase) * 0.00022;
        if (f.y > 1.03) {
          f.y = -0.03;
          f.x = Math.random();
        }
        if (f.x < -0.03) f.x = 1.03;
        if (f.x > 1.03) f.x = -0.03;
      }
      draw();
      frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    if (reduceMotion) {
      draw();
    } else {
      frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0" />;
}

const BULB_COLORS = ["#ff5d5d", "#ffc94d", "#5fe0a0", "#6cc4ff", "#ff8fc7"];

/** 頁面頂端的聖誕燈串 */
export function StringLights() {
  const [count, setCount] = useState(16);

  useEffect(() => {
    const update = () =>
      setCount(window.innerWidth < 640 ? 9 : window.innerWidth < 1024 ? 15 : 22);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const swags = count <= 9 ? 2 : count <= 15 ? 3 : 4;
  const perSwag = Math.ceil(count / swags);
  const sag = count <= 9 ? 13 : 17;

  const bulbs: { key: string; x: number; y: number; color: string }[] = [];
  for (let s = 0; s < swags; s++) {
    for (let i = 0; i < perSwag; i++) {
      const t = (i + 0.5) / perSwag;
      bulbs.push({
        key: `${s}-${i}`,
        x: ((s + t) / swags) * 100,
        y: 5 + Math.sin(Math.PI * t) * sag,
        color: BULB_COLORS[(s * perSwag + i) % BULB_COLORS.length],
      });
    }
  }

  const wire = Array.from({ length: swags }, (_, s) => {
    const x0 = (s / swags) * 100;
    const x1 = ((s + 1) / swags) * 100;
    return `M${x0} 4 Q${(x0 + x1) / 2} ${4 + sag * 2} ${x1} 4`;
  }).join(" ");

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-30 h-12 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 48" preserveAspectRatio="none">
        <path
          d={wire}
          fill="none"
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {bulbs.map((bulb, index) => (
        <span
          key={bulb.key}
          className="bulb absolute -translate-x-1/2"
          style={{ left: `${bulb.x}%`, top: `${bulb.y}px`, animationDelay: `${((index * 0.37) % 2.4).toFixed(2)}s` }}
        >
          <span className="block h-1.5 w-2 rounded-t-sm bg-[#2b4a3f]" />
          <span
            className="block h-3.5 w-2.5 rounded-full"
            style={{ backgroundColor: bulb.color, boxShadow: `0 0 12px 3px ${bulb.color}` }}
          />
        </span>
      ))}
    </div>
  );
}

const TREE_LIGHTS = [
  { x: 100, y: 80, c: "#ff5d5d", t: 1 },
  { x: 84, y: 102, c: "#ffc94d", t: 1 },
  { x: 118, y: 100, c: "#6cc4ff", t: 1 },
  { x: 88, y: 124, c: "#ff8fc7", t: 2 },
  { x: 70, y: 142, c: "#5fe0a0", t: 2 },
  { x: 102, y: 152, c: "#ff5d5d", t: 2 },
  { x: 130, y: 138, c: "#ffc94d", t: 2 },
  { x: 100, y: 186, c: "#ff8fc7", t: 3 },
  { x: 56, y: 196, c: "#ffc94d", t: 3 },
  { x: 84, y: 208, c: "#6cc4ff", t: 3 },
  { x: 114, y: 204, c: "#5fe0a0", t: 3 },
  { x: 144, y: 194, c: "#ff5d5d", t: 3 },
];

/** 聖誕樹：lit 代表已點亮的層數（0～3），用來呈現闖關進度 */
export function ChristmasTree({ lit = 3, className = "w-64" }: { lit?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const treeId = `tree-${uid}`;
  const glowId = `glow-${uid}`;

  return (
    <svg viewBox="0 0 200 250" className={className} role="img" aria-label="聖誕樹">
      <defs>
        <linearGradient id={treeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#35a583" />
          <stop offset="100%" stopColor="#14503f" />
        </linearGradient>
        <radialGradient id={glowId}>
          <stop offset="0%" stopColor="rgba(240,185,85,0.6)" />
          <stop offset="100%" stopColor="rgba(240,185,85,0)" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="120" r="96" fill={`url(#${glowId})`} opacity={0.3 + lit * 0.2} />
      <ellipse cx="100" cy="238" rx="64" ry="8" fill="rgba(0,0,0,0.35)" />
      <rect x="90" y="212" width="20" height="26" rx="4" fill="#7a4a2b" />
      <g className="tree-sway">
        <path d="M100 118 L184 222 L16 222 Z" fill={`url(#${treeId})`} stroke="#0f3d30" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M100 74 L164 170 L36 170 Z" fill={`url(#${treeId})`} stroke="#0f3d30" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M100 34 L142 118 L58 118 Z" fill={`url(#${treeId})`} stroke="#0f3d30" strokeWidth="1.5" strokeLinejoin="round" />
        {TREE_LIGHTS.map((light, index) => {
          const on = lit >= light.t;
          return (
            <circle
              key={index}
              cx={light.x}
              cy={light.y}
              r={on ? 4 : 3}
              fill={on ? light.c : "#0f3d30"}
              opacity={on ? 1 : 0.5}
              style={
                on
                  ? {
                      filter: `drop-shadow(0 0 5px ${light.c})`,
                      animation: `cpc-twinkle ${(1.8 + (index % 4) * 0.4).toFixed(1)}s ease-in-out infinite alternate`,
                      animationDelay: `${(index * 0.21).toFixed(2)}s`,
                    }
                  : undefined
              }
            />
          );
        })}
        <polygon
          points="100,6 106,20 121,20 109,29 114,43 100,34 86,43 91,29 79,20 94,20"
          fill="#ffd98a"
          opacity={lit > 0 ? 1 : 0.45}
          style={lit > 0 ? { filter: "drop-shadow(0 0 8px rgba(255,217,138,0.9))" } : undefined}
        />
      </g>
    </svg>
  );
}
