import Image from "next/image";
import type { ReactNode } from "react";
import { credit, photo as media, type MediaSlot } from "@/config/media";
import { cn } from "@/lib/utils";

type PageHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  /** Full-bleed licensed photograph behind the title (credited in the corner). */
  photo?: MediaSlot;
};

/**
 * Page opening in the reference's language: tracked kicker, giant heavy title.
 * With `photo`, the title sits in white on a full-bleed image band.
 */
export function PageHeader({ eyebrow, title, description, actions, className, photo }: PageHeaderProps) {
  if (photo) {
    const m = media(photo);
    return (
      <header className={cn("relative left-1/2 -mt-8 mb-10 w-screen -translate-x-1/2", className)}>
        <div className="relative flex min-h-[44svh] items-end overflow-hidden bg-water-800 text-white sm:min-h-[52svh]">
          <Image src={m.file} alt="" fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,48,61,0.05)_30%,rgba(5,48,61,0.82)_100%)]" aria-hidden />
          <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-24 pb-10 sm:px-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl">
              {eyebrow && <p className="label-caps text-teal-300">{eyebrow}</p>}
              <h1 className="chapter-word mt-3 text-[clamp(2.6rem,7.5vw,6.5rem)]">{title}</h1>
              {description && <p className="mt-4 max-w-xl text-base text-white/90">{description}</p>}
            </div>
            {actions && <div className="on-dark flex flex-wrap gap-3">{actions}</div>}
          </div>
          <p className="absolute right-3 bottom-2 font-mono text-[9px] text-white/75">{credit(photo)}</p>
        </div>
      </header>
    );
  }
  return (
    <header className={cn("mb-10 flex flex-col gap-6 border-b border-ink pb-8 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-3xl">
        {eyebrow && <p className="label-caps text-teal-600">{eyebrow}</p>}
        <h1 className="chapter-word mt-3 text-[clamp(2.4rem,6vw,5rem)] text-ink">{title}</h1>
        {description && <p className="mt-4 max-w-xl text-base text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
};

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 bg-paper px-6 py-14 text-center">
      {icon && <div className="text-teal-600 [&_svg]:size-8">{icon}</div>}
      <h2 className="font-mono text-base font-extrabold text-ink">{title}</h2>
      {description && <p className="max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
