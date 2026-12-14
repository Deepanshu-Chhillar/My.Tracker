import { useEffect, useRef } from "react";

/*
  Threads: a fixed, full-viewport <canvas> that draws a fan of glowing fibres.
*/

type V2 = [number, number];
type Pose = {
  s: V2; // centre of the start line (viewport fractions)
  sSp: V2; // half-length of the start line (fractions of W, H)
  sAng: number; // direction strands leave the start line (degrees, y down)
  k: V2; // knot
  kSp: number; // knot thickness (fraction of the larger viewport side)
  kAng: number; // direction strands pass through the knot
  e: V2; // centre of the end line
  eSp: V2;
  eAng: number; // direction strands arrive at the end line
  h: [number, number, number, number]; // handle lengths: start, into knot, out of knot, end (fraction of larger side)
  wave: number; // ripple amplitude (fraction of larger side)
  fanS: number; // extra start angle per unit of start-line position (degrees): the fan opens
  fanE: number; // same at the end line
  lane: number; // 0 = strands swap places freely (fan), 1 = each keeps its lane (parallel waves)
};

const P = (
  s: V2, sSp: V2, sAng: number, k: V2, kSp: number, kAng: number, e: V2, eSp: V2, eAng: number, h: Pose["h"], wave: number, fanS = 0, fanE = 0, lane = 0,
): Pose => ({ s, sSp, sAng, k, kSp, kAng, e, eSp, eAng, h, wave, fanS, fanE, lane });

const POSES: Record<string, { wide: Pose; tall: Pose }> = {
  // a tight U: in from the top right, through the knot left of centre, out to the bottom
  hero: {
    wide: P([0.72, 0.02], [0.42, 0.09], 130, [0.37, 0.67], 0.005, 92, [0.72, 1.06], [0.33, -0.05], 60, [0.17, 0.16, 0.15, 0.2], 0.014, 38, 30),
    tall: P([0.72, 0.0], [0.45, 0.06], 120, [0.22, 0.58], 0.006, 92, [0.66, 1.04], [0.45, -0.04], 66, [0.15, 0.13, 0.13, 0.17], 0.014, 30, 26),
  },
  flow: {
    wide: P([0.7, -0.12], [0.55, 0.02], 115, [0.4, 0.5], 0.16, 120, [0.05, 1.12], [0.65, 0.02], 108, [0.3, 0.25, 0.25, 0.3], 0.03, 0, 0, 0.55),
    tall: P([0.8, -0.1], [0.8, 0.02], 110, [0.45, 0.5], 0.2, 112, [0.2, 1.1], [0.9, 0.02], 100, [0.25, 0.2, 0.2, 0.25], 0.03, 0, 0, 0.55),
  },
  drift: {
    wide: P([0.25, -0.12], [0.55, 0.02], 66, [0.6, 0.48], 0.16, 86, [0.45, 1.12], [0.65, 0.02], 114, [0.3, 0.25, 0.25, 0.3], 0.03, 0, 0, 0.55),
    tall: P([0.2, -0.1], [0.8, 0.02], 70, [0.55, 0.5], 0.2, 95, [0.4, 1.1], [0.9, 0.02], 110, [0.25, 0.2, 0.2, 0.25], 0.03, 0, 0, 0.55),
  },
  // long waves rising from the left edge to the right edge
  wave: {
    wide: P([-0.08, 0.72], [0.02, 0.36], -16, [0.5, 0.56], 0.16, -20, [1.08, 0.4], [0.02, 0.42], -12, [0.3, 0.25, 0.25, 0.3], 0.03, 0, 0, 0.85),
    tall: P([-0.12, 0.72], [0.02, 0.3], -20, [0.5, 0.58], 0.2, -22, [1.12, 0.42], [0.02, 0.34], -16, [0.32, 0.26, 0.26, 0.32], 0.03, 0, 0, 0.85),
  },
};

const COLORS: [number, number, number][] = [
  [196, 255, 77], // lime
  [214, 255, 120], // pale lime
  [150, 230, 70], // deep lime
  [96, 176, 214], // teal blue
  [238, 255, 214], // near white
];

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const DEG = Math.PI / 180;
const l2 = (a: V2, b: V2, t: number): V2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    s: l2(a.s, b.s, t),
    sSp: l2(a.sSp, b.sSp, t),
    sAng: lerp(a.sAng, b.sAng, t),
    k: l2(a.k, b.k, t),
    kSp: lerp(a.kSp, b.kSp, t),
    kAng: lerp(a.kAng, b.kAng, t),
    e: l2(a.e, b.e, t),
    eSp: l2(a.eSp, b.eSp, t),
    eAng: lerp(a.eAng, b.eAng, t),
    h: a.h.map((v, i) => lerp(v, b.h[i], t)) as Pose["h"],
    wave: lerp(a.wave, b.wave, t),
    fanS: lerp(a.fanS, b.fanS, t),
    fanE: lerp(a.fanE, b.fanE, t),
    lane: lerp(a.lane, b.lane, t),
  };
}

const N = 64; // points per strand (32 per half)

export default function Threads({ start }: { start: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const softRef = useRef<HTMLCanvasElement>(null);
  const startRef = useRef(start);
  useEffect(() => {
    startRef.current = start;
  }, [start]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const s1 = document.createElement("canvas");
    const s2 = document.createElement("canvas");
    const sD = document.createElement("canvas");
    const c1 = s1.getContext("2d")!;
    const c2 = s2.getContext("2d")!;
    const cD = sD.getContext("2d")!;
    const soft = softRef.current!;
    const cs = soft.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0, M = 0, dpr = 1, tall = false;
    let strandCount = 0;
    const rand = mulberry32(11);

    type Strand = {
      u: number; v: number; kj: number;
      da: number; dk: number; de: number;
      m: [number, number, number, number];
      ph: number; ph2: number; sp: number;
      wAmp: number; wFreq: number;
      a: number; lw: number; near: boolean;
      c: [number, number, number];
      cStart: string; cKnot: string; cEnd: string; cZero: string;
      pts: Float32Array; n: number;
    };
    type Spark = { si: number; t: number; v: number; ph: number; r: number };
    type Bokeh = { si: number; t: number; off: number; r: number; a: number; c0: string; c1: string; c2: string; v: number };
    let strands: Strand[] = [];
    let sparks: Spark[] = [];
    let bokeh: Bokeh[] = [];
    const sgn = () => rand() * 2 - 1;

    // Precompute ripple envelope lookup table (avoids ~9,000 Math.pow calls per frame)
    const envLUT = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      envLUT[i] = Math.pow(Math.min(1, Math.abs(t - 0.5) * 2.2), 1.4);
    }

    const build = () => {
      strands = [];
      for (let i = 0; i < strandCount; i++) {
        const r = rand();
        const c = r < 0.6 ? COLORS[rand() < 0.5 ? 0 : 1] : r < 0.72 ? COLORS[2] : r < 0.88 ? COLORS[3] : COLORS[4];
        const u = sgn();
        const near = rand() < 0.12;
        const a = near ? 0.1 + rand() * 0.12 : 0.16 + rand() * 0.5;
        strands.push({
          u,
          v: u * 0.35 + sgn() * 0.65,
          kj: sgn() * Math.pow(rand(), 0.6),
          da: sgn() * 7,
          dk: sgn() * 4,
          de: sgn() * 8,
          m: [0.7 + rand() * 0.6, 0.7 + rand() * 0.6, 0.7 + rand() * 0.6, 0.7 + rand() * 0.6],
          ph: rand() * 6.283,
          ph2: rand() * 6.283,
          sp: 0.6 + rand() * 0.8,
          wAmp: 0.4 + rand() * 0.9,
          wFreq: 0.9 + rand() * 0.8,
          a,
          lw: near ? 3 + rand() * 5 : 0.35 + rand() * 0.85,
          near,
          c,
          cStart: `rgba(${c[0]},${c[1]},${c[2]},${(a * 0.3).toFixed(3)})`,
          cKnot: `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`,
          cEnd: `rgba(${c[0]},${c[1]},${c[2]},${(a * 0.45).toFixed(3)})`,
          cZero: `rgba(${c[0]},${c[1]},${c[2]},0)`,
          pts: new Float32Array((N + 1) * 2),
          n: 0,
        });
      }
      sparks = [];
      for (let i = 0; i < Math.round(strandCount * 1.3); i++)
        sparks.push({ si: Math.floor(rand() * strandCount), t: rand(), v: 0.01 + rand() * 0.03, ph: rand() * 6.28, r: 0.5 + rand() * 1.3 });
      bokeh = [];
      for (let i = 0; i < 26; i++) {
        const bc = rand() < 0.5 ? COLORS[3] : COLORS[0];
        const ba = 0.04 + rand() * 0.1;
        bokeh.push({
          si: Math.floor(rand() * strandCount),
          t: rand(),
          off: sgn() * 70,
          r: 6 + rand() * 24,
          a: ba,
          c0: `rgba(${bc[0]},${bc[1]},${bc[2]},${ba.toFixed(3)})`,
          c1: `rgba(${bc[0]},${bc[1]},${bc[2]},${(ba * 0.6).toFixed(3)})`,
          c2: `rgba(${bc[0]},${bc[1]},${bc[2]},0)`,
          v: 0.002 + rand() * 0.006,
        });
      }
    };

    let marks: { y: number; pose: string }[] = [];
    let veilRanges: { top: number; bottom: number }[] = [];
    let heroDocBottom = 0;
    let heroHeight = 0;

    const readMarks = () => {
      const sy = window.scrollY;
      marks = [...document.querySelectorAll<HTMLElement>("[data-pose]")]
        .map((el) => ({ y: el.getBoundingClientRect().top + sy, pose: el.dataset.pose! }))
        .sort((a, b) => a.y - b.y);
      veilRanges = [...document.querySelectorAll<HTMLElement>(".veil")].map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top + sy, bottom: r.bottom + sy };
      });
      const heroEl = document.getElementById("hero-title");
      if (heroEl) {
        const hr = heroEl.getBoundingClientRect();
        heroDocBottom = hr.bottom + sy;
        heroHeight = hr.height;
      } else {
        heroHeight = 0;
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      M = Math.max(W, H);
      tall = W / H < 0.9;
      const n = W < 768 ? 90 : 140;
      if (n !== strandCount) {
        strandCount = n;
        build();
      }
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      s1.width = sD.width = Math.ceil(canvas.width / 4);
      s1.height = sD.height = Math.ceil(canvas.height / 4);
      s2.width = Math.ceil(canvas.width / 16);
      s2.height = Math.ceil(canvas.height / 16);
      soft.width = Math.ceil(W / 8);
      soft.height = Math.ceil(H / 8);
      readMarks();
    };
    resize();
    const ro = new ResizeObserver(() => readMarks());
    ro.observe(document.body);
    const mo = new MutationObserver(() => readMarks());
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", resize);

    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = e.clientX;
      mouse.ty = e.clientY;
      if (mouse.x < -999) { mouse.x = e.clientX; mouse.y = e.clientY; }
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const pose = (name: string, key: "wide" | "tall", scrollY: number): Pose => {
      const p = POSES[name]?.[key] ?? POSES.flow[key];
      if (name !== "hero" || heroHeight <= 0) return p;
      const bottom = heroDocBottom - scrollY;
      const ky = Math.min(0.8, Math.max(0.3, (bottom + heroHeight * (key === "wide" ? 0.55 : 2.2)) / H));
      return { ...p, k: [p.k[0], ky], e: [p.e[0], Math.max(p.e[1], ky + 0.39)] };
    };

    const poseAt = (scrollY: number): Pose => {
      const key = tall ? "tall" : "wide";
      const probe = scrollY + H * 0.5;
      if (!marks.length) return pose("flow", key, scrollY);
      let i = 0;
      while (i < marks.length - 1 && marks[i + 1].y <= probe) i++;
      const a = marks[i];
      const b = marks[i + 1];
      const pa = pose(a.pose, key, scrollY);
      if (!b || probe < a.y) return pa;
      const t = Math.min(1, Math.max(0, (probe - a.y) / (b.y - a.y)));
      return mixPose(pa, pose(b.pose, key, scrollY), smooth(Math.min(1, Math.max(0, (t - 0.4) / 0.6))));
    };

    let cur: Pose = poseAt(window.scrollY);
    let reveal = reduce ? 1 : 0;
    let startAt = -1;
    let raf = 0;
    let last = performance.now();
    let time = rand() * 100;

    const bez = (a: V2, b: V2, c: V2, d: V2, t: number, out: Float32Array, o: number) => {
      const u = 1 - t;
      const A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t;
      out[o] = A * a[0] + B * b[0] + C * c[0] + D * d[0];
      out[o + 1] = A * a[1] + B * b[1] + C * c[1] + D * d[1];
    };
    const base = new Float32Array((N + 1) * 2);
    const layout = (st: Strand, tMax: number) => {
      const sway = reduce ? 0 : 1;
      const uu = st.u + 0.06 * sway * Math.sin(time * 0.23 * st.sp + st.ph);
      const vv = lerp(st.v, st.u, cur.lane) + 0.07 * sway * Math.sin(time * 0.19 * st.sp + st.ph2);
      const S: V2 = [(cur.s[0] + cur.sSp[0] * uu) * W, (cur.s[1] + cur.sSp[1] * uu) * H];
      const aS = (cur.sAng + uu * cur.fanS + st.da + 3 * sway * Math.sin(time * 0.31 + st.ph)) * DEG;
      const P1: V2 = [S[0] + Math.cos(aS) * cur.h[0] * M * st.m[0], S[1] + Math.sin(aS) * cur.h[0] * M * st.m[0]];
      const aK = (cur.kAng + st.dk) * DEG;
      const kd: V2 = [Math.cos(aK), Math.sin(aK)];
      const kOff = cur.kSp * M * (lerp(st.kj, st.u, cur.lane) + 0.25 * sway * Math.sin(time * 0.4 + st.ph2));
      const K: V2 = [cur.k[0] * W - kd[1] * kOff, cur.k[1] * H + kd[0] * kOff];
      const P2: V2 = [K[0] - kd[0] * cur.h[1] * M * st.m[1], K[1] - kd[1] * cur.h[1] * M * st.m[1]];
      const Q1: V2 = [K[0] + kd[0] * cur.h[2] * M * st.m[2], K[1] + kd[1] * cur.h[2] * M * st.m[2]];
      const E: V2 = [(cur.e[0] + cur.eSp[0] * vv) * W, (cur.e[1] + cur.eSp[1] * vv) * H];
      const aE = (cur.eAng - vv * cur.fanE + st.de + 3 * sway * Math.sin(time * 0.27 + st.ph2)) * DEG;
      const Q2: V2 = [E[0] - Math.cos(aE) * cur.h[3] * M * st.m[3], E[1] - Math.sin(aE) * cur.h[3] * M * st.m[3]];

      const half = N / 2;
      let n = 0;
      for (let i = 0; i <= N; i++) {
        if (i / N > tMax) break;
        if (i <= half) bez(S, P1, P2, K, i / half, base, i * 2);
        else bez(K, Q1, Q2, E, (i - half) / half, base, i * 2);
        n++;
      }
      const amp = cur.wave * M * st.wAmp;
      const out = st.pts;
      for (let i = 0; i < n; i++) {
        const t = i / N;
        const j0 = Math.max(0, i - 1), j1 = Math.min(n - 1, i + 1);
        let tx = base[j1 * 2] - base[j0 * 2];
        let ty = base[j1 * 2 + 1] - base[j0 * 2 + 1];
        const len = Math.sqrt(tx * tx + ty * ty) || 1;
        tx /= len;
        ty /= len;
        const env = envLUT[i];
        const d = amp * env * Math.sin(6.283 * (t * st.wFreq - time * 0.09 * st.sp) + st.ph);
        let x = base[i * 2] - ty * d;
        let y = base[i * 2 + 1] + tx * d;
        const dx = x - mouse.x, dy = y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 28900) {
          const dd = Math.sqrt(d2) || 1;
          const f = Math.pow(1 - dd / 170, 2) * 16;
          x += (dx / dd) * f;
          y += (dy / dd) * f;
        }
        out[i * 2] = x;
        out[i * 2 + 1] = y;
      }
      st.n = n;
    };

    const strokeRun = (g: CanvasRenderingContext2D, st: Strand, from: number, to: number, c0: string, c1Str: string) => {
      if (to - from < 1) return;
      const p = st.pts;
      const grad = g.createLinearGradient(p[from * 2], p[from * 2 + 1], p[to * 2], p[to * 2 + 1]);
      grad.addColorStop(0, c0);
      grad.addColorStop(1, c1Str);
      g.strokeStyle = grad;
      g.beginPath();
      g.moveTo(p[from * 2], p[from * 2 + 1]);
      for (let i = from + 1; i <= to; i++) g.lineTo(p[i * 2], p[i * 2 + 1]);
      g.stroke();
    };

    const drawStrand = (g: CanvasRenderingContext2D, st: Strand, widthMul: number) => {
      const n = st.n;
      if (n < 2) return;
      const half = N / 2;
      const head = n - 1;
      const growing = reveal < 1;
      g.lineWidth = st.lw * widthMul;
      if (head <= half) {
        strokeRun(g, st, 0, head, st.cStart, growing ? st.cZero : st.cKnot);
      } else {
        strokeRun(g, st, 0, half, st.cStart, st.cKnot);
        strokeRun(g, st, half, head, st.cKnot, growing && head < N ? st.cZero : st.cEnd);
      }
    };

    let veilOn = false;
    let veilFull = false;
    let lastClip = "";
    const clipSoft = (scrollY: number) => {
      let top = Infinity;
      let bottom = -Infinity;
      for (let i = 0; i < veilRanges.length; i++) {
        const vr = veilRanges[i];
        const rTop = vr.top - scrollY;
        const rBottom = vr.bottom - scrollY;
        if (rBottom > 0 && rTop < H) {
          if (rTop < top) top = rTop;
          if (rBottom > bottom) bottom = rBottom;
        }
      }
      veilOn = bottom > top;
      veilFull = veilOn && top <= 0 && bottom >= H;
      soft.style.visibility = veilOn ? "visible" : "hidden";
      if (veilOn) {
        const nextClip = `inset(${Math.max(0, Math.round(top))}px 0 ${Math.max(0, Math.round(H - bottom))}px 0)`;
        if (nextClip !== lastClip) {
          lastClip = nextClip;
          soft.style.clipPath = nextClip;
        }
      }
    };

    const pointOn = (st: Strand, t: number): V2 | null => {
      const f = t * N;
      const i = Math.floor(f);
      if (i + 1 >= st.n) return null;
      const w = f - i;
      const p = st.pts;
      return [lerp(p[i * 2], p[i * 2 + 2], w), lerp(p[i * 2 + 1], p[i * 2 + 3], w)];
    };

    const draw = (now: number) => {
      if (document.hidden) {
        raf = 0;
        return;
      }
      const scrollY = window.scrollY;
      clipSoft(scrollY);
      const full = veilFull;
      // Throttle veiled aurora pass to ~30fps so workspace typing & tables stay 100% responsive
      if (full && !reduce && startAt >= 0 && now - last < 32) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduce) time += dt;
      mouse.x = lerp(mouse.x, mouse.tx, 0.12);
      mouse.y = lerp(mouse.y, mouse.ty, 0.12);
      if (startRef.current && startAt < 0) startAt = now;
      if (!reduce && startAt >= 0) reveal = Math.min(1, (now - startAt) / 2200);
      const target = poseAt(scrollY);
      cur = reduce ? target : mixPose(cur, target, 0.06);
      const tMax = (1 - Math.pow(1 - reveal, 3)) * 1.02;

      const gx = full ? c1 : ctx;
      const k = full ? s1.width / W : dpr;
      gx.setTransform(1, 0, 0, 1, 0, 0);
      gx.globalCompositeOperation = "source-over";
      gx.globalAlpha = 1;
      gx.clearRect(0, 0, full ? s1.width : canvas.width, full ? s1.height : canvas.height);
      gx.globalAlpha = full ? 0.45 : 1;
      gx.setTransform(k, 0, 0, k, 0, 0);
      gx.globalCompositeOperation = "lighter";
      gx.lineCap = "butt";
      gx.lineJoin = "round";

      const kd = sD.width / W;
      cD.setTransform(1, 0, 0, 1, 0, 0);
      cD.clearRect(0, 0, sD.width, sD.height);
      cD.setTransform(kd, 0, 0, kd, 0, 0);
      cD.globalCompositeOperation = "lighter";
      cD.lineCap = "round";
      cD.lineJoin = "round";

      for (const st of strands) {
        layout(st, tMax);
        if (st.near) drawStrand(cD, st, 1);
        else drawStrand(gx, st, full ? 2.2 : 1);
      }
      gx.setTransform(1, 0, 0, 1, 0, 0);
      gx.drawImage(sD, 0, 0, full ? s1.width : canvas.width, full ? s1.height : canvas.height);
      gx.setTransform(k, 0, 0, k, 0, 0);

      if (!full) {
        for (const sp of sparks) {
          if (!reduce) sp.t = (sp.t + sp.v * dt) % 1;
          const st = strands[sp.si];
          const q = st && !st.near ? pointOn(st, sp.t) : null;
          if (!q) continue;
          const near = 1 - Math.min(1, Math.abs(sp.t - 0.5) * 2);
          const a = (0.25 + 0.75 * Math.abs(Math.sin(time * 1.7 + sp.ph))) * (0.35 + 0.65 * near);
          gx.fillStyle = `rgba(230,255,180,${a * 0.85})`;
          gx.beginPath();
          gx.arc(q[0], q[1], sp.r, 0, 6.283);
          gx.fill();
        }
      }

      for (const bk of bokeh) {
        if (!reduce) bk.t = (bk.t + bk.v * dt) % 1;
        const q = pointOn(strands[bk.si], bk.t);
        if (!q) continue;
        const x = q[0] + bk.off, y = q[1] + bk.off * 0.4;
        const rg = gx.createRadialGradient(x, y, 0, x, y, bk.r);
        rg.addColorStop(0, bk.c0);
        rg.addColorStop(0.7, bk.c1);
        rg.addColorStop(1, bk.c2);
        gx.fillStyle = rg;
        gx.beginPath();
        gx.arc(x, y, bk.r, 0, 6.283);
        gx.fill();
      }

      if (tMax > 0.5) {
        const x = cur.k[0] * W, y = cur.k[1] * H;
        const R = M * 0.14;
        const hg = gx.createRadialGradient(x, y, 0, x, y, R);
        hg.addColorStop(0, "rgba(200,255,90,0.16)");
        hg.addColorStop(0.15, "rgba(190,250,80,0.09)");
        hg.addColorStop(0.4, "rgba(170,240,70,0.03)");
        hg.addColorStop(0.7, "rgba(160,230,60,0.008)");
        hg.addColorStop(1, "rgba(150,220,60,0)");
        gx.fillStyle = hg;
        gx.fillRect(x - R, y - R, R * 2, R * 2);
      }

      gx.setTransform(1, 0, 0, 1, 0, 0);
      gx.globalCompositeOperation = "source-over";
      gx.globalAlpha = 1;

      if (!full) {
        c1.globalCompositeOperation = "copy";
        c1.drawImage(canvas, 0, 0, s1.width, s1.height);
        c2.globalCompositeOperation = "copy";
        c2.drawImage(s1, 0, 0, s2.width, s2.height);
      }
      if (veilOn) {
        cs.globalCompositeOperation = "source-over";
        cs.filter = "none";
        cs.fillStyle = "#040504";
        cs.fillRect(0, 0, soft.width, soft.height);
        cs.filter = "blur(2.6px)";
        cs.globalCompositeOperation = "lighter";
        for (let i = 0; i < 2; i++) cs.drawImage(s1, 0, 0, soft.width, soft.height);
        cs.filter = "none";
        cs.globalCompositeOperation = "source-over";
      }
      if (!full) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.7;
        ctx.drawImage(s1, 0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 0.85;
        ctx.drawImage(s2, 0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }

      if (!reduce || startAt < 0) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    const onScroll = () => {
      clipSoft(window.scrollY);
      if (reduce) requestAnimationFrame(draw);
    };
    const onResizeStill = () => {
      if (reduce) requestAnimationFrame(draw);
    };
    const onVis = () => {
      if (!document.hidden && !raf && (!reduce || startAt < 0)) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    };
    window.addEventListener("resize", onResizeStill);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResizeStill);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-full w-full" />
      <canvas ref={softRef} aria-hidden className="pointer-events-none invisible fixed inset-0 z-0 h-full w-full" />
    </>
  );
}

