"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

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

/** 背景飄雪：在米色紙底上也看得見的雪片（支援 prefers-reduced-motion） */
export function Snowfall() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = window.innerWidth < 640 ? 40 : 72;
    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 2.2 + 1,
      vy: Math.random() * 0.0007 + 0.0003,
      phase: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.35 + 0.55,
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
        // 淡淡的冷灰外緣，讓白雪在米色底上浮出來
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = `rgba(96,128,124,${(f.alpha * 0.28).toFixed(3)})`;
        ctx.stroke();
      }
    };

    const tick = () => {
      time += 0.01;
      for (const f of flakes) {
        f.y += f.vy * (0.6 + f.r / 3);
        f.x += Math.sin(time + f.phase) * 0.00028;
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

    // 分頁切到背景時停止動畫，省電
    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden && !reduceMotion) frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (reduceMotion) {
      draw();
    } else {
      frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0" />;
}

const BULB_COLORS = ["#ef4f58", "#f2bd3c", "#3fcf86", "#4fa6ee", "#f07ab4"];

/** 頁面頂端的聖誕燈串：會發光、像跑馬燈一樣輪流亮起 */
export function StringLights() {
  const [count, setCount] = useState(14);

  useEffect(() => {
    const update = () =>
      setCount(window.innerWidth < 640 ? 10 : window.innerWidth < 1024 ? 15 : 21);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const swags = count <= 10 ? 2 : 3;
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
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-30 h-12 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 40" preserveAspectRatio="none">
        <path
          d={wire}
          fill="none"
          stroke="rgba(33,49,42,0.4)"
          strokeWidth="1.4"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {bulbs.map((bulb, index) => (
        <span
          key={bulb.key}
          className="absolute flex -translate-x-1/2 flex-col items-center"
          style={{ left: `${bulb.x}%`, top: `${bulb.y - 1}px` }}
        >
          <span className="block h-[3px] w-[5px] rounded-[1px] bg-[#3a4a42]" />
          <span
            className="bulb-chase block h-[9px] w-[7px] rounded-b-full rounded-t-[45%]"
            style={
              {
                backgroundColor: bulb.color,
                "--bulb": bulb.color,
                animationDelay: `${((index % 5) * 0.32).toFixed(2)}s`,
              } as CSSProperties
            }
          />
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
 * 點亮的彩球會閃爍；四關全通過時頂端星星會跳動發亮。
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
          className={lit >= 4 ? "star-pop" : undefined}
          points="100,6 106,20 121,20 109,29 114,43 100,34 86,43 91,29 79,20 94,20"
          fill={lit > 0 ? `url(#${foilId})` : "#b9b09a"}
        />
      </g>
    </svg>
  );
}

const CONFETTI_PALETTE = ["#c2424a", "#c99a33", "#2e7d54", "#e8cd93", "#ef4f58", "#3fcf86", "#fffdf8"];

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  flip: number;
  vf: number;
  color: string;
  round: boolean;
}

/**
 * 彩帶砲：從畫面左右下角往上噴，再受重力飄落。
 * fireKey 每次變成新的非 null 值就噴一次；減少動態偏好時完全不播放。
 */
export function ConfettiBurst({ fireKey, waves = 2 }: { fireKey: string | number | null; waves?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // 動畫的生命週期跟元件走：fireKey 變回 null（例如關閉彈窗）時讓彩帶自然落完，不會突然消失
  const run = useRef<{ frame: number; timers: number[] }>({ frame: 0, timers: [] });

  useEffect(() => {
    const current = run.current;
    return () => {
      cancelAnimationFrame(current.frame);
      current.timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    if (fireKey === null) return;
    cancelAnimationFrame(run.current.frame);
    run.current.timers.forEach((t) => clearTimeout(t));
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const small = width < 640;
    const perSide = small ? 55 : 90;
    const pieces: Piece[] = [];
    const power = Math.max(height * 0.028, 18);

    const fire = () => {
      for (const side of [0, 1]) {
        for (let i = 0; i < perSide; i++) {
          const dir = side === 0 ? 1 : -1;
          const theta = (48 + Math.random() * 34) * (Math.PI / 180); // 發射仰角
          const speed = power * (0.6 + Math.random() * 0.55);
          pieces.push({
            x: side === 0 ? -10 : width + 10,
            y: height * 0.92,
            vx: dir * Math.cos(theta) * speed,
            vy: -Math.sin(theta) * speed,
            w: 6 + Math.random() * 6,
            h: 4 + Math.random() * 5,
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 0.35,
            flip: Math.random() * Math.PI * 2,
            vf: 0.08 + Math.random() * 0.12,
            color: CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)],
            round: Math.random() < 0.22,
          });
        }
      }
    };

    fire();
    const timers: number[] = [];
    for (let w = 1; w < waves; w++) timers.push(window.setTimeout(fire, w * 420));
    run.current.timers = timers;

    const started = performance.now();
    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const p of pieces) {
        p.vy += 0.42; // 重力
        p.vx *= 0.985; // 空氣阻力
        p.vy *= 0.985;
        if (p.vy > 4.2) p.vy = 4.2; // 終端速度，像紙片一樣飄
        p.x += p.vx + Math.sin(p.flip) * 0.6;
        p.y += p.vy;
        p.rot += p.vr;
        p.flip += p.vf;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.flip));
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.h * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
      const alive = pieces.some((p) => p.y < height + 30);
      if (alive && now - started < 6500) {
        run.current.frame = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };
    run.current.frame = requestAnimationFrame(tick);
  }, [fireKey, waves]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[60]" />;
}
