import { useAnimate } from "motion/react";
import { useEffect } from "react";
import { Mark } from "./baton/BatonPrimitives";

/*
  Intro: the screen is lime with the dark logo tile in the middle. It holds, shrinks into a
  rounded square in the centre, then flies into the hero flow chart's first node
  (#flow-origin) and fades, handing over to the page.
*/
export default function Preloader({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const [scope, animate] = useAnimate();

  useEffect(() => {
    let alive = true;
    const skip = () => {
      if (!alive) return;
      alive = false;
      onReveal();
      onDone();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") skip();
    };
    const el = scope.current;
    el?.addEventListener("click", skip);
    window.addEventListener("keydown", onKeyDown);

    const run = async () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const W = window.innerWidth;
      const H = window.innerHeight;
      if (reduce) {
        onReveal();
        await animate(scope.current, { opacity: 0 }, { duration: 0.2 });
        if (alive) onDone();
        return;
      }
      const S = Math.min(W, H) * 0.3;
      await animate(scope.current, { opacity: 1 }, { duration: 0.18 });
      if (!alive) return;
      onReveal();
      await animate(
        scope.current,
        { left: (W - S) / 2, top: (H - S) / 2, width: S, height: S, borderRadius: S * 0.3 },
        { duration: 0.42, ease: [0.76, 0, 0.24, 1] },
      );
      if (!alive) return;
      const target = document.getElementById("flow-origin")?.getBoundingClientRect();
      const T = 38;
      const tx = target && target.width ? target.left + target.width / 2 : W / 2;
      const ty = target && target.width ? target.top + target.height / 2 : H / 2;
      await animate(
        scope.current,
        { left: tx - T / 2, top: ty - T / 2, width: T, height: T, borderRadius: T * 0.3 },
        { duration: 0.35, ease: [0.65, 0, 0.35, 1] },
      );
      if (!alive) return;
      await animate(scope.current, { opacity: 0, scale: 0.6 }, { duration: 0.2, ease: "easeOut" });
      if (alive) onDone();
    };
    run();
    return () => {
      alive = false;
      el?.removeEventListener("click", skip);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [animate, scope, onReveal, onDone]);

  return (
    <div
      ref={scope}
      aria-hidden
      className="fixed z-[95] grid place-items-center bg-lime"
      style={{ left: 0, top: 0, width: "100vw", height: "100vh", borderRadius: 0 }}
    >
      <span
        className="grid shrink-0 place-items-center rounded-[11px] bg-on-lime text-lime"
        style={{ width: "min(44px, calc(100% - 6px))", height: "min(44px, calc(100% - 6px))" }}
      >
        <Mark className="h-[60%] w-[60%]" />
      </span>
    </div>
  );
}

