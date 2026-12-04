"use client";

import { ArrowDown } from "lucide-react";
import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { credit, photo } from "@/config/media";
import { getGsap, prefersReducedMotion } from "@/lib/motion/gsap";

const INTRO_KEY = "op:intro-seen";
const WORDS = ["Surf", "Connect", "Protect"] as const;
const bg = photo("surf-barrel");
const fg = photo("surf-barrel-cutout");

/**
 * Runs before paint (inline script): decides whether the daylight intro plays,
 * so nothing flashes. Skipped when already seen this session, with reduced
 * motion or Save-Data.
 */
export const INTRO_DECISION_SCRIPT = `(function(){try{var d=document.documentElement;var seen=sessionStorage.getItem('${INTRO_KEY}');var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;var sd=navigator.connection&&navigator.connection.saveData;d.dataset.intro=(!seen&&!rm&&!sd)?'play':'skip';}catch(e){document.documentElement.dataset.intro='skip';}})();`;

/* Same framing for the photo and its cut-out so they stay pixel-aligned. */
const FRAME = "absolute inset-0 h-full w-full object-cover object-[40%_58%]";

/**
 * The reference hero: a daylight surf photo, one giant word, and the wave's lip,
 * the surfer and the foam layered back in front of the letters.
 */
export function SwellHero() {
  const root = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  const finish = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the decision is made by the pre-paint script in the browser
    setPlaying(document.documentElement.dataset.intro === "play");
  }, []);

  // Daylight intro: the photo settles, the word rises behind the surfer.
  useEffect(() => {
    if (!playing || !root.current) return;
    const { gsap } = getGsap();
    const el = root.current;
    document.documentElement.style.overflow = "hidden";
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.fromTo(el.querySelectorAll(".hero-photo"), { scale: 1.22, filter: "blur(10px) brightness(1.35)" }, { scale: 1, filter: "blur(0px) brightness(1)", duration: 2.2 }, 0)
      .fromTo(".intro-veil", { opacity: 1 }, { opacity: 0, duration: 1.4, ease: "power2.out" }, 0)
      .fromTo(el.querySelectorAll(".word-0 .hero-letter"), { yPercent: 115 }, { yPercent: 0, duration: 1.3, stagger: 0.07 }, 0.7)
      .fromTo(".intro-slogan", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8 }, 1.4);
    const done = () => {
      tl.progress(1).kill();
      document.documentElement.style.overflow = "";
      document.documentElement.dataset.intro = "skip";
      try {
        sessionStorage.setItem(INTRO_KEY, "1");
      } catch {
        /* private mode: the intro may replay next visit */
      }
      setPlaying(false);
    };
    finish.current = done;
    tl.eventCallback("onComplete", done);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && done();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      tl.kill();
      document.documentElement.style.overflow = "";
    };
  }, [playing]);

  // After the intro: cycling word, pointer parallax, scroll-out.
  useEffect(() => {
    if (playing || !root.current) return;
    const el = root.current;
    const { gsap } = getGsap();
    const reduce = prefersReducedMotion();
    let onMove: ((e: PointerEvent) => void) | null = null;
    const ctx = gsap.context(() => {
      if (reduce) return;
      // One word at a time, each slides up out of its mask.
      const words = gsap.utils.toArray<HTMLElement>(".hero-word");
      gsap.set(words.slice(1), { autoAlpha: 0 });
      const cycle = gsap.timeline({ repeat: -1, delay: 2.4 });
      words.forEach((w, i) => {
        const next = words[(i + 1) % words.length];
        cycle
          .to(w.querySelectorAll(".hero-letter"), { yPercent: -115, duration: 0.7, stagger: 0.035, ease: "power3.in" })
          .set(w, { autoAlpha: 0 })
          .set(next, { autoAlpha: 1 })
          .fromTo(next.querySelectorAll(".hero-letter"), { yPercent: 115 }, { yPercent: 0, duration: 0.9, stagger: 0.045, ease: "expo.out" })
          .to({}, { duration: 2.2 });
      });

      // Depth: the word drifts against the photo, which moves as one plate.
      const fine = window.matchMedia("(pointer: fine)").matches;
      if (fine) {
        const wordX = gsap.quickTo(".hero-words", "x", { duration: 0.9, ease: "power3.out" });
        const wordY = gsap.quickTo(".hero-words", "y", { duration: 0.9, ease: "power3.out" });
        const plateX = gsap.quickTo(".hero-plate", "x", { duration: 1.2, ease: "power3.out" });
        const plateY = gsap.quickTo(".hero-plate", "y", { duration: 1.2, ease: "power3.out" });
        onMove = (e: PointerEvent) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          wordX(nx * -36);
          wordY(ny * -18);
          plateX(nx * 14);
          plateY(ny * 8);
        };
        window.addEventListener("pointermove", onMove);
      }

      // Scroll: the wave swells toward the viewer, the word lifts away.
      gsap.to(".hero-plate", { scale: 1.35, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
      gsap.to(".hero-words", { yPercent: -60, opacity: 0, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "60% top", scrub: true } });
      gsap.to(".hero-copy", { opacity: 0, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "40% top", scrub: true } });
    }, el);
    return () => {
      if (onMove) window.removeEventListener("pointermove", onMove);
      ctx.revert();
    };
  }, [playing]);

  return (
    <section ref={root} aria-labelledby="hero-title" className="relative h-[100svh] min-h-[560px] overflow-hidden bg-sky">
      {/* Plate 1: the photograph */}
      <div className="hero-plate absolute inset-[-2%] origin-[40%_58%]">
        <Image src={bg.file} alt="A surfer deep in a turquoise barrel" fill priority sizes="105vw" className={`hero-photo ${FRAME}`} />
      </div>

      {/* The giant word, between the photo and its cut-out */}
      <div className="hero-words pointer-events-none absolute inset-x-0 top-[50%] text-center sm:top-[55%]" aria-hidden>
        {WORDS.map((w, i) => (
          <p
            key={w}
            className={`hero-word word-${i} chapter-word absolute inset-x-0 top-0 -translate-y-1/2 overflow-hidden px-2 text-[16.5vw] leading-[0.9] text-white/95 [text-shadow:0_10px_60px_rgba(5,48,61,0.25)] sm:text-[15vw] xl:text-[14rem] ${i > 0 ? "invisible" : ""}`}
          >
            {w.split("").map((ch, k) => (
              <span key={k} className="hero-letter inline-block">
                {ch}
              </span>
            ))}
          </p>
        ))}
      </div>

      {/* Plate 2: lip, surfer and foam back in front of the word (same framing) */}
      <div className="hero-plate pointer-events-none absolute inset-[-2%] origin-[40%_58%]" aria-hidden>
        <Image src={fg.file} alt="" fill priority sizes="105vw" className={`hero-photo ${FRAME}`} />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[linear-gradient(180deg,rgba(223,234,241,0.85),transparent)]" aria-hidden />

      <div className="hero-copy absolute inset-x-0 bottom-0 flex flex-col items-center gap-5 pb-8">
        <h1 id="hero-title" className="intro-slogan label-caps bg-white/85 px-3 py-1.5 text-[0.7rem] text-ink backdrop-blur-sm">
          Surf. Connect. Protect.
        </h1>
        <a href="#chapter-swell" className="label-caps flex flex-col items-center gap-2 text-ink hover:text-teal-600">
          Explore
          <ArrowDown className="size-5 motion-safe:animate-bounce" strokeWidth={1.2} aria-hidden />
        </a>
      </div>
      <p className="absolute right-3 bottom-2 hidden font-mono text-[9px] text-ink/70 sm:block">{credit("surf-barrel")}</p>

      {playing && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Ocean Pulse introduction">
          <div className="intro-veil absolute inset-0 bg-white" aria-hidden />
          <button
            type="button"
            autoFocus
            onClick={() => finish.current()}
            className="label-caps absolute right-5 bottom-5 border border-ink/70 bg-white/70 px-5 py-3 text-ink backdrop-blur hover:bg-ink hover:text-white"
          >
            Skip intro
          </button>
        </div>
      )}
    </section>
  );
}
