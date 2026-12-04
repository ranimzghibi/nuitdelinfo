import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-sm bg-paper p-5 text-ink sm:p-6",
        className,
      )}
      {...props}
    />
  );
}

export const badgeVariants = cva(
  "inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[0.68rem] font-bold tracking-[0.08em] whitespace-nowrap uppercase [&_svg]:size-3",
  {
    variants: {
      tone: {
        neutral: "bg-ink/[0.06] text-ink",
        aqua: "bg-teal-600/10 text-teal-700",
        sand: "bg-white text-ink",
        coral: "bg-coral-600/10 text-coral-600",
        sun: "bg-gold-300/30 text-gold-600",
        outline: "border border-ink/25 text-ink-soft",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

type ProgressProps = {
  value: number;
  max: number;
  label: string;
  className?: string;
};

export function Progress({ value, max, label, className }: ProgressProps) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={cn("h-1.5 w-full overflow-hidden bg-ink/10", className)}
    >
      <div
        className="h-full bg-gradient-to-r from-teal-600 to-teal-500 transition-[width] duration-700 ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("animate-pulse bg-ink/[0.06]", className)} {...props} />;
}
