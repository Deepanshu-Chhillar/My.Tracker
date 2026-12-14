import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import { Mark } from "./BatonPrimitives";

gsap.registerPlugin(ScrollTrigger);

const STATEMENT = "Good engineering feels like *nothing was skipped.*";
const LABEL = "| what we are building toward";

const words = STATEMENT.split(/(\*[^*]+\*)/).flatMap((part) => {
  const it = part.startsWith("*");
  return (it ? part.slice(1, -1) : part)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => ({ w, it }));
});

export default function Manifesto() {
  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [reduce] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    if (reduce) return;
    const ctx = gsap.context(() => {
      const p = panel.current!;
      const tile = () => Math.min(Math.max(window.innerHeight * 0.155, 120), 220);
      const fullW = () => window.innerWidth;
      const fullH = () => Math.max(window.innerHeight * 0.54, 360);
      gsap.set(p, { width: tile, height: tile, borderRadius: () => tile() * 0.3 });
      gsap.set(".m-char", { opacity: 0 });
      gsap.set(".m-word", { opacity: 0.14 });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });
      tl.to(p, { width: fullW, height: fullH, borderRadius: 20, duration: 0.26, ease: "power2.inOut" }, 0)
        .to(".m-char", { opacity: 1, duration: 0.002, stagger: 0.003 }, 0.26)
        .to(".m-word", { opacity: 1, duration: 0.04, stagger: 0.036 }, 0.34)
        .to(p, { width: tile, height: tile, borderRadius: () => tile() * 0.3, duration: 0.16, ease: "power2.inOut" }, 0.74)
        .to(p, { scale: 0.32, opacity: 0, duration: 0.1, ease: "power1.in" }, 0.9);
    }, section);
    return () => ctx.revert();
  }, [reduce]);

  return (
    <section ref={section} data-pose="flow" className={reduce ? "frame py-24" : "relative h-[340vh]"}>
      <div className={reduce ? "" : "sticky top-0 grid h-[100svh] place-items-center overflow-hidden"}>
        <div
          ref={panel}
          className={`relative overflow-hidden bg-lime text-on-lime ${reduce ? "rounded-[20px] py-16" : ""}`}
        >
          <div
            className={`${reduce ? "w-full" : "absolute left-1/2 w-[100vw] -translate-x-1/2"} flex flex-col items-center px-6 text-center`}
            style={reduce ? undefined : { top: "calc(50% - 0.4 * max(54svh, 360px))" }}
          >
            <p className="font-mono text-[12px] text-on-lime/55 md:text-[clamp(11px,0.82vw,16px)]">
              {LABEL.split("").map((c, i) => (
                <span key={i} className="m-char">
                  {c}
                </span>
              ))}
            </p>
            <p className="mt-5 max-w-[17em] text-[clamp(28px,3.2vw,64px)] leading-[1.1] font-medium tracking-[-0.03em] md:mt-[1.6vw]">
              {words.map((wd, i) => (
                <span key={i} className={`m-word ${wd.it ? "accent" : ""}`}>
                  {wd.w}{" "}
                </span>
              ))}
            </p>
          </div>
          <span
            className={`${reduce ? "mx-auto mt-10" : "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"} grid h-[clamp(40px,3vw,58px)] w-[clamp(40px,3vw,58px)] place-items-center rounded-[28%] bg-on-lime text-lime`}
          >
            <Mark className="h-[58%] w-[58%]" />
          </span>
        </div>
      </div>
    </section>
  );
}

