"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Magnetic } from "@/components/shared/motion/magnetic";
import { photo } from "@/config/media";
import { getGsap, prefersReducedMotion } from "@/lib/motion/gsap";

const water = photo("surf-barrel");
const STATEMENT =
  "Every wave brings an opportunity to make a difference. Explore the coast, connect with your community and turn every ocean experience into meaningful action.";

function Statement({ tone }: { tone: "white" | "teal" }) {
  return (
    <p className={`max-w-4xl text-center font-display text-[clamp(1.7rem,4.2vw,3.9rem)] leading-[1.08] font-extrabold tracking-tight [font-variation-settings:'wdth'_104] ${tone === "white" ? "text-white" : "text-teal-600"}`}>
      {STATEMENT.split(" ").map((w, i) => (
        <span key={i} className="dive-word inline-block pr-[0.24em]">
          {w}
        </span>
      ))}
    </p>
  );
}

/**
 * The reference's transition: the wave fills the screen with the statement in
 * white, then the photo's own whitewater rises like a foam edge and wipes to a
 * white page where the statement turns teal (a clipped copy rides the edge).
 */
export function SwellDive() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6 } });
      tl.fromTo(".dive-photo", { scale: 2.5 }, { scale: 1.9, duration: 1 }, 0)
        .fromTo(".dive-water .dive-word", { opacity: 0.12 }, { opacity: 1, stagger: 0.02, duration: 0.3 }, 0.05)
        .fromTo(".dive-foam", { yPercent: 0 }, { yPercent: -100, duration: 0.55, ease: "power1.inOut" }, 0.42)
        .fromTo(".dive-counter", { yPercent: 0 }, { yPercent: 160, duration: 0.55, ease: "power1.inOut" }, 0.42)
        .fromTo(".dive-cta", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.06 }, 0.93);
      if (prefersReducedMotion()) {
        tl.scrollTrigger?.kill();
        tl.progress(1);
      }
    }, el);
    return () => ctx.revert();
  }, []);

  // Keyboard users reaching the buttons are brought to the finished state.
  const reveal = () => {
    const el = root.current;
    if (!el) return;
    const end = el.offsetTop + el.offsetHeight - window.innerHeight;
    if (Math.abs(window.scrollY - end) > 4) window.scrollTo({ top: end });
  };

  return (
    <section ref={root} id="chapter-swell" aria-labelledby="swell-title" className="relative h-[330svh] motion-reduce:h-svh">
      <h2 id="swell-title" className="sr-only">
        Every wave counts
      </h2>
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* Under the lip: the wave face fills the frame */}
        <div className="dive-water absolute inset-0 bg-water-600">
          <Image src={water.file} alt="" fill sizes="250vw" className="dive-photo origin-[72%_45%] object-cover object-[72%_45%]" />
          <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_50%,rgba(5,48,61,0.15),rgba(5,48,61,0.45))]" aria-hidden />
          <div className="absolute inset-0 grid place-items-center px-6">
            <Statement tone="white" />
          </div>
        </div>

        {/* Foam edge rising: the photo's whitewater, then white paper */}
        <div className="dive-foam absolute inset-x-0 top-full h-[160svh]">
          {/* Only the photo's whitewater band; its teal top fades into the water above */}
          <div className="relative h-[60svh] overflow-hidden [mask-image:linear-gradient(180deg,transparent_0%,#000_42%)]">
            <div className="absolute inset-x-0 bottom-0 h-[230%]">
              <Image src={water.file} alt="" fill sizes="150vw" className="object-cover object-[50%_100%]" />
            </div>
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,#fff_92%)]" aria-hidden />
          </div>
          <div className="h-[100svh] bg-white" />
          {/* Clip starts where the foam turns opaque; the copy counter-moves to stay put */}
          <div className="absolute inset-x-0 top-[34svh] bottom-0 overflow-hidden" aria-hidden>
            <div className="dive-counter absolute inset-x-0 top-[-134svh] grid h-svh place-items-center px-6">
              <Statement tone="teal" />
            </div>
          </div>
        </div>

        <div className="dive-cta absolute inset-x-0 bottom-[12%] flex flex-wrap justify-center gap-4 px-4 opacity-0 motion-reduce:opacity-100" onFocusCapture={reveal}>
          <Magnetic>
            <Link href="/sign-up" className="label-caps group inline-flex h-14 items-center gap-3 bg-ink px-8 text-white transition-colors hover:bg-teal-600">
              Join the Swell <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </Magnetic>
          <Magnetic>
            <Link href="/explore" className="label-caps inline-flex h-14 items-center border border-ink px-8 text-ink transition-colors hover:bg-ink hover:text-white">
              Explore the Ocean
            </Link>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}
