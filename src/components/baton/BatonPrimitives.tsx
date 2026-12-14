import { animate, motion, useInView, useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef, useState, type ReactNode, type PointerEvent as RPointerEvent } from "react";

export const EASE = [0.22, 1, 0.36, 1] as const;

export function Mark({ className = "", color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M5.6 16.4 13.4 8.6" stroke={color} strokeWidth="3.6" strokeLinecap="round" fill="none" />
      <circle cx="17.4" cy="15.6" r="2.3" fill={color} />
    </svg>
  );
}

export function LogoTile({ className = "" }: { className?: string }) {
  return (
    <span className={`grid place-items-center rounded-[28%] bg-lime text-on-lime ${className}`}>
      <Mark className="h-[62%] w-[62%]" />
    </span>
  );
}

export function Logo({ label = "Baton", className = "" }: { label?: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[0.45em] font-medium tracking-[-0.02em] ${className}`}>
      <LogoTile className="h-[1.55em] w-[1.55em]" />
      {label}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.04] px-3 py-1 text-[clamp(12px,0.92vw,17px)] text-ink/80">
      <span className="h-1.5 w-1.5 rounded-full bg-lime" />
      {children}
    </span>
  );
}

function parse(text: string) {
  const out: { w: string; it: boolean }[] = [];
  text.split(/(\*[^*]+\*)/).forEach((part) => {
    if (!part) return;
    const it = part.startsWith("*");
    const clean = it ? part.slice(1, -1) : part;
    clean.split(/(\s+)/).forEach((w) => {
      if (w.trim()) out.push({ w, it });
    });
  });
  return out;
}

export function BlurText({
  text,
  className = "",
  delay = 0,
  stagger = 0.06,
  as = "h2",
  trigger,
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  trigger?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const show = trigger ?? inView;
  const words = parse(text);
  const TagComp = motion[as];
  return (
    <TagComp ref={ref as never} className={className}>
      {words.map((wd, i) => (
        <motion.span
          key={i}
          className={`inline-block whitespace-pre ${wd.it ? "accent pr-[0.06em]" : ""}`}
          initial={{ opacity: 0, filter: "blur(12px)", y: "0.18em" }}
          animate={show ? { opacity: 1, filter: "blur(0px)", y: "0em" } : undefined}
          transition={{ duration: 0.9, ease: EASE, delay: delay + i * stagger }}
        >
          {wd.w}
          {i < words.length - 1 ? " " : ""}
        </motion.span>
      ))}
    </TagComp>
  );
}

export function TypeText({
  text,
  className = "",
  delay = 0,
  speed = 24,
  trigger,
}: {
  text: string;
  className?: string;
  delay?: number;
  speed?: number;
  trigger?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  const show = trigger ?? inView;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!show) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(text.length);
      return;
    }
    let i = 0;
    let id = 0;
    const t = window.setTimeout(() => {
      id = window.setInterval(() => {
        i++;
        setN(i);
        if (i >= text.length) window.clearInterval(id);
      }, speed);
    }, delay * 1000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
    };
  }, [show, text, delay, speed]);
  return (
    <span ref={ref} className={`font-mono ${className}`}>
      {text.slice(0, n)}
      <span className="opacity-0">{text.slice(n)}</span>
    </span>
  );
}

export function CountUp({
  to,
  className = "",
  format = (v: number) => Math.round(v).toLocaleString("en-US"),
  duration = 1.8,
  delay = 0,
}: {
  to: number;
  className?: string;
  format?: (v: number) => string;
  duration?: number;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = animate(0, to, {
      duration: still ? 0 : duration,
      delay: still ? 0 : delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: setV,
    });
    return () => c.stop();
  }, [inView, to, duration, delay]);
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {format(v)}
    </span>
  );
}

export function Rise({
  children,
  className = "",
  delay = 0,
  y = 24,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: "blur(10px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 1, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

function setSweepOrigin(e: RPointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
}

export function Button({
  children,
  variant = "lime",
  className = "",
  href,
  type,
  onClick,
}: {
  children: ReactNode;
  variant?: "lime" | "ghost" | "dark";
  className?: string;
  href?: string;
  type?: "submit" | "button";
  onClick?: () => void;
}) {
  const styles = {
    lime: "bg-lime text-on-lime hover:text-lime [--sweep:var(--color-on-lime)]",
    ghost: "border border-white/12 bg-white/[0.05] text-ink hover:text-on-lime [--sweep:var(--color-lime)]",
    dark: "bg-on-lime text-lime hover:text-on-lime [--sweep:var(--color-lime)]",
  }[variant];
  const cls = `sweep inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-colors duration-300 cursor-pointer ${styles} ${className}`;
  if (type || onClick)
    return (
      <button
        type={type ?? "button"}
        onClick={onClick}
        onPointerEnter={setSweepOrigin}
        onPointerLeave={setSweepOrigin}
        className={cls}
      >
        {children}
      </button>
    );
  return (
    <a href={href ?? "#start"} onPointerEnter={setSweepOrigin} onPointerLeave={setSweepOrigin} className={cls}>
      {children}
    </a>
  );
}

export function CursorRing() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });
  const [hot, setHot] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    setOn(true);
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setHot(!!(e.target as Element).closest?.("a,button,input,[role=slider],select"));
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);
  if (!on) return null;
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[100] rounded-full border-[1.5px] border-lime/80"
      style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
      animate={{ width: hot ? 52 : 34, height: hot ? 52 : 34, opacity: hot ? 0.55 : 0.9 }}
      transition={{ duration: 0.3, ease: EASE }}
    />
  );
}

