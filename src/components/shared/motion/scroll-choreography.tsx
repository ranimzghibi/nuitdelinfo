"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { getGsap, prefersReducedMotion } from "@/lib/motion/gsap";

/**
 * Declarative scroll effects for server-rendered markup. Each effect has a
 * purpose in the story; with reduced motion nothing animates (final states).
 *
 *  data-reveal="lines"   children `.mask-line > span` slide up when entering
 *  data-depth="0.25"     parallax depth (fraction of the viewport)
 *
 * Only for the static shell. Content streamed inside <Suspense> uses the
 * self-contained <CountUp> and <Rise> components below, so nothing mutates
 * server HTML before React hydrates it.
 */
export function ScrollChoreography() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const { gsap, ScrollTrigger } = getGsap();
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal='lines']").forEach((el) => {
        gsap.from(el.querySelectorAll(".mask-line > span"), {
          yPercent: 110,
          duration: 1.1,
          stagger: 0.1,
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 80%" },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-depth]").forEach((el) => {
        const depth = Number(el.dataset.depth ?? 0.2);
        gsap.fromTo(el, { yPercent: depth * 60 }, { yPercent: -depth * 60, ease: "none", scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true } });
      });
    });
    // Images and fonts change layout: refresh once everything has loaded.
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    return () => {
      window.removeEventListener("load", refresh);
      ctx.revert();
    };
  }, []);
  return null;
}

/** Number that counts up once when it enters the viewport (React-owned text). */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (!inView || reduce) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 1600);
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduce, value]);
  return (
    <span ref={ref} className={className}>
      {shown.toLocaleString("en-GB")}
    </span>
  );
}

/** Children rise with perspective, staggered, when the group scrolls into view. */
export function Rise({ children, className, as = "ul" }: { children: ReactNode[]; className?: string; as?: "ul" | "ol" }) {
  const reduce = useReducedMotion();
  const List = as === "ul" ? motion.ul : motion.ol;
  return (
    <List
      className={className}
      initial={reduce ? false : "hidden"}
      whileInView="shown"
      viewport={{ once: true, margin: "-15% 0px" }}
      transition={{ staggerChildren: 0.12 }}
      style={{ perspective: 900 }}
    >
      {children.map((child, i) => (
        <motion.li
          key={i}
          variants={{ hidden: { opacity: 0, y: 70, rotateX: -16 }, shown: { opacity: 1, y: 0, rotateX: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } } }}
          className="list-none"
        >
          {child}
        </motion.li>
      ))}
    </List>
  );
}
