import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Tiny tracked label above a heading ("01 — Campaigns"). */
export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("label-caps text-teal-600", className)}>{children}</p>;
}

/** The reference's giant rotated word running up the side of a section. */
export function VerticalWord({ children, side = "left", className }: { children: string; side?: "left" | "right"; className?: string }) {
  return (
    <p
      aria-hidden
      className={cn(
        "chapter-word pointer-events-none absolute top-0 hidden text-[clamp(4rem,6.4vw,7rem)] leading-none text-ink select-none [writing-mode:vertical-rl] lg:block",
        side === "left" ? "left-0 -translate-x-[12%] rotate-180" : "right-0 translate-x-[12%]",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** Coral rule + "More": the reference's card call to action. */
export function MoreRule({ label = "More", className }: { label?: string; className?: string }) {
  return (
    <span className={cn("label-caps inline-flex items-center gap-3 text-coral-600", className)}>
      <span className="h-px w-8 bg-coral-500 transition-[width] duration-300 group-hover:w-14" aria-hidden />
      {label}
    </span>
  );
}

type StoryCardProps = {
  href: string;
  kicker: string;
  title: string;
  image: ReactNode;
  excerpt?: ReactNode;
  meta?: ReactNode;
  cta?: string;
  className?: string;
  /** Photo hangs off the right (default) or left edge of the grey panel. */
  align?: "right" | "left";
};

/**
 * Editorial story card: a photo with a long soft shadow overlapping a light-grey
 * panel, a rotated category label, a bold mono title and the coral "More" rule.
 * The whole card is one link (stretched title link).
 */
export function StoryCard({ href, kicker, title, image, excerpt, meta, cta = "More", className, align = "right" }: StoryCardProps) {
  return (
    <article className={cn("group relative pt-10", className)}>
      <div className="relative bg-paper pt-[58%] pr-6 pb-6 pl-12 transition-colors group-hover:bg-[#eceeed]">
        <div
          className={cn(
            "absolute -top-10 aspect-[4/3] w-[82%] overflow-hidden bg-sky shadow-card transition-[transform,box-shadow] duration-500 group-hover:-translate-y-1.5 group-hover:shadow-lift",
            align === "right" ? "-right-3 sm:-right-5" : "-left-3 sm:-left-5",
          )}
        >
          <div className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]">{image}</div>
        </div>
        <p className="label-caps label-vertical absolute bottom-6 left-4 text-[0.6rem] text-muted">{kicker}</p>
        <h3 className="pt-6 font-mono text-[0.95rem] leading-snug font-extrabold text-ink">
          <Link href={href as "/"} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {title}
          </Link>
        </h3>
        {excerpt && <div className="mt-2 text-xs leading-relaxed text-muted">{excerpt}</div>}
        {meta && <div className="mt-3 text-xs text-ink-soft">{meta}</div>}
        <MoreRule label={cta} className="mt-5" />
      </div>
      <span className="pointer-events-none absolute inset-0 top-10 outline-offset-4 outline-teal-600 group-has-[:focus-visible]:outline-2" aria-hidden />
    </article>
  );
}
