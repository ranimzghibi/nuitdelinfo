import { Anchor, Fish, Sailboat, Shell, Shrimp, Sun, Turtle, Waves, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Avatar } from "../schema";

export const AVATAR_META: Record<Avatar, { icon: LucideIcon; label: string; ring: string }> = {
  turtle: { icon: Turtle, label: "Sea turtle", ring: "border-teal-600" },
  fish: { icon: Fish, label: "Reef fish", ring: "border-gold-600" },
  shell: { icon: Shell, label: "Shell", ring: "border-ink/40" },
  shrimp: { icon: Shrimp, label: "Shrimp", ring: "border-coral-600" },
  anchor: { icon: Anchor, label: "Anchor", ring: "border-teal-500" },
  sailboat: { icon: Sailboat, label: "Sailboat", ring: "border-teal-300" },
  waves: { icon: Waves, label: "Wave", ring: "border-teal-500" },
  sun: { icon: Sun, label: "Sun", ring: "border-gold-300" },
};

const SIZES = { sm: "size-8 [&_svg]:size-4", md: "size-11 [&_svg]:size-5", lg: "size-20 [&_svg]:size-9" };

/** Themed avatar drawn as a casino chip (dashed rim) with a marine emblem. */
export function AvatarChip({
  avatar,
  size = "md",
  className,
  label,
}: {
  avatar: Avatar;
  size?: keyof typeof SIZES;
  className?: string;
  label?: string;
}) {
  const meta = AVATAR_META[avatar] ?? AVATAR_META.turtle;
  const Icon = meta.icon;
  return (
    <span
      {...(label === "" ? { "aria-hidden": true } : { role: "img", "aria-label": label ?? `${meta.label} avatar` })}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border-[3px] border-dashed bg-paper text-ink",
        meta.ring,
        SIZES[size],
        className,
      )}
    >
      <span className="absolute inset-[3px] rounded-full border border-line" aria-hidden />
      <Icon aria-hidden />
    </span>
  );
}
