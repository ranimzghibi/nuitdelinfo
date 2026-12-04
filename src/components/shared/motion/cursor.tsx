"use client";

import { useEffect, useRef } from "react";

/**
 * A soft ring that trails the pointer and swells over interactive elements.
 * Only for fine pointers without reduced motion; purely decorative.
 */
export function CursorFollower() {
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ring.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let tx = x;
    let ty = y;
    let frame = 0;
    const move = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      const interactive = (e.target as Element | null)?.closest?.("a, button, [role='radio'], [role='tab'], input, select, textarea, label");
      el.dataset.active = interactive ? "true" : "false";
      el.style.opacity = "1";
    };
    const leave = () => (el.style.opacity = "0");
    const loop = () => {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    window.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      ref={ring}
      aria-hidden
      data-active="false"
      className="pointer-events-none fixed top-0 left-0 z-[70] hidden size-8 rounded-full border border-teal-600/70 opacity-0 mix-blend-difference transition-[width,height,opacity,background-color] duration-300 data-[active=true]:size-14 data-[active=true]:bg-teal-600/15 [@media(pointer:fine)]:block"
    />
  );
}
