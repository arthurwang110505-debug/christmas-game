"use client";

import { useEffect, useId, useRef, useState } from "react";

const FONT_URL =
  "https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@600;700;900&display=swap";

/** 以非阻塞方式載入標題字型；失敗時自動退回系統字型 */
export function FontLoader() {
  useEffect(() => {
    if (!document.querySelector('link[data-cpc-font-preconnect]')) {
      const pre = document.createElement("link");
      pre.rel = "preconnect";
      pre.href = "https://fonts.gstatic.com";
      pre.crossOrigin = "anonymous";
      pre.setAttribute("data-cpc-font-preconnect", "");
      document.head.appendChild(pre);
    }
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
  phase: number;
  alpha: number;
}

/** 背景細雪：少量、低調、離開畫面就停止（支援 prefers-reduced-motion） */
export function Snowfall() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = window.innerWidth < 640 ? 26 : 48;
    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.6 + 0.7,
      vy: Math.random() * 0.0005 + 0.0002,
      phase: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.22 + 0.1,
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
      time += 0.008;
      for (const f of flakes) {
        f.y += f.vy * (0.6 + f.r / 3);
        f.x += Math.sin(time + f.phase) * 0.00018;
        if (f.y > 1.02) {
          f.y = -0.02;
          f.x = Math.random();
        }
        if (f.x < -0.02) f.x = 1.02;
        if (f.x > 1.02) f.x = -0.02;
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

const BULB_COLORS = ["#e2585f", "#e2b34d", "#57c48e", "#6ca9dd", "#dd8ab0"];

/** 頁面頂端的聖誕燈串：細線、小燈泡、慢閃爍 */
export function StringLights() {
  const [count, setCount] = useState(14);

  useEffect(() => {
    const update = () =>
      setCount(window.innerWidth < 640 ? 8 : window.innerWidth < 1024 ? 13 : 18);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const swags = count <= 8 ? 2 : count <= 13 ? 3 : 3;
  const perSwag = Math.ceil(count / swags);
  const sag = count <= 8 ? 12 : 15;

  const bulbs: { key: string; x: number; y: number; color: string }[] = [];
  for (let s = 0; s < swags; s++) {
    for (let i = 0; i < perSwag; i++) {
      const t = (i + 0.5) / perSwag;
      bulbs.push({
        key: `${s}-${i}`,
        x: ((s + t) / swags) * 100,
        y: 4 + Math.sin(Math.PI * t) * sag,
        color: BULB_COLORS[(s * perSwag + i) % BULB_COLORS.length],
      });
    }
  }

  const wire = Array.from({ length: swags }, (_, s) => {
    const x0 = (s / swags) * 100;
    const x1 = ((s + 1) / swags) * 100;
    return `M${x0} 3 Q${(x0 + x1) / 2} ${3 + sag * 2} ${x1} 3`;
  }).join(" ");

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-30 h-11 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 40" preserveAspectRatio="none">
        <path
          d={wire}
          fill="none"
          stroke="rgba(33,49,42,0.28)"
          strokeWidth="1.4"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {bulbs.map((bulb, index) => (
        <span
          key={bulb.key}
          className="bulb absolute -translate-x-1/2"
          style={{
            left: `${bulb.x}%`,
            top: `${bulb.y}px`,
            animationDelay: `${((index * 0.53) % 3.2).toFixed(2)}s`,
          }}
        >
          <span className="block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: bulb.color }} />
        </span>
      ))}
    </div>
  );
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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const treeId = `ctree-${uid}`;
  const foilId = `cfoil-${uid}`;
  const woodId = `cwood-${uid}`;

  return (
    <svg viewBox="0 0 200 250" className={className} role="img" aria-label="聖誕樹">
      <defs>
        <linearGradient id={treeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#378a6c" />
          <stop offset="100%" stopColor="#276a51" />
        </linearGradient>
        <linearGradient id={foilId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f2d488" />
          <stop offset="55%" stopColor="#c99a33" />
          <stop offset="100%" stopColor="#a87f27" />
        </linearGradient>
        <linearGradient id={woodId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#96683f" />
          <stop offset="100%" stopColor="#7a5230" />
        </linearGradient>
      </defs>
      <g className="tree-sway">
        <ellipse cx="100" cy="240" rx="58" ry="6" fill="rgba(33, 49, 42, 0.12)" />
        <rect x="91" y="214" width="18" height="24" rx="3" fill={`url(#${woodId})`} />
        <path d="M100 118 L182 220 L18 220 Z" fill={`url(#${treeId})`} />
        <path d="M100 118 L182 220 L150 220 L100 132 Z" fill="rgba(18, 39, 31, 0.14)" />
        <path d="M100 74 L162 168 L38 168 Z" fill={`url(#${treeId})`} />
        <path d="M100 74 L162 168 L138 168 L100 84 Z" fill="rgba(18, 39, 31, 0.14)" />
        <path d="M100 34 L140 116 L60 116 Z" fill={`url(#${treeId})`} />
        <path d="M100 34 L140 116 L120 116 L100 42 Z" fill="rgba(18, 39, 31, 0.14)" />
        {BAUBLES.map((bauble, index) => {
          const on = lit >= bauble.t;
          if (!on) return <circle key={index} cx={bauble.x} cy={bauble.y} r={4} fill="#1f4a3a" />;
          return (
            <g key={index} className="bulb" style={{ animationDelay: `${((index * 0.37) % 3.2).toFixed(2)}s` }}>
              <circle cx={bauble.x} cy={bauble.y} r={5} fill={bauble.c} />
              <circle cx={bauble.x - 1.7} cy={bauble.y - 1.7} r={1.3} fill="rgba(255, 255, 255, 0.6)" />
            </g>
          );
        })}
        <polygon
          points="100,6 106,20 121,20 109,29 114,43 100,34 86,43 91,29 79,20 94,20"
          fill={lit > 0 ? `url(#${foilId})` : "#b9b09a"}
        />
      </g>
    </svg>
  );
}
