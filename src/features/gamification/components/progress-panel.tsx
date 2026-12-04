import { Award, Bell, Eye, HeartHandshake, Recycle, Shield, Waves, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Card, Progress } from "@/components/ui/display";
import { cn, formatDateTime } from "@/lib/utils";
import { BADGES } from "../domain/badges";
import type { UserProgress } from "../server/queries";

const ICONS: Record<string, LucideIcon> = { waves: Waves, shield: Shield, eye: Eye, "heart-handshake": HeartHandshake, recycle: Recycle };

type Notification = { id: string; title: string; body: string | null; href: string | null; createdAt: Date; readAt: Date | null };

export function ProgressPanel({ progress, notifications }: { progress: UserProgress; notifications: Notification[] }) {
  const { level } = progress;
  const owned = new Set(progress.badges.map((b) => b.code));
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="flex flex-col gap-6">
        <Card>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs tracking-[0.2em] text-teal-600 uppercase">Level {level.level}</p>
              <p className="font-display text-3xl">{level.name}</p>
            </div>
            <p className="font-display text-3xl tabular-nums">
              {level.points} <span className="text-sm text-muted">validated pts</span>
            </p>
          </div>
          <Progress className="mt-4" value={level.points} max={level.nextAt ?? level.points} label="Progress to next level" />
          <p className="mt-2 text-xs text-muted">
            {level.nextAt ? `${level.nextAt - level.points} pts to the next level.` : "Top level reached."}
            {progress.pendingPoints > 0 && ` ${progress.pendingPoints} pts pending verification by another member.`} Points have no monetary value.
          </p>
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 font-display text-xl">
            <Award className="size-5 text-gold-600" aria-hidden /> Badges
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {BADGES.map((b) => {
              const Icon = ICONS[b.icon] ?? Award;
              const has = owned.has(b.code);
              return (
                <li key={b.code} className={cn("flex flex-col items-center gap-2 rounded-sm border p-3 text-center", has ? "border-gold-600/40 bg-gold-300/10" : "border-line opacity-60")}>
                  <Icon className={cn("size-7", has ? "text-gold-600" : "text-muted")} aria-hidden />
                  <span className="text-xs font-medium">{b.name}</span>
                  <span className="text-[11px] text-muted">{has ? "Earned" : b.description}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <Card className="self-start">
        <h2 className="flex items-center gap-2 font-display text-xl">
          <Bell className="size-5 text-teal-600" aria-hidden /> Notifications
        </h2>
        {notifications.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nothing yet — join a campaign or spin the Mission Wheel.</p>
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-line">
            {notifications.map((n) => (
              <li key={n.id} className="py-2.5 text-sm">
                {n.href ? (
                  <Link href={n.href as "/"} className="hover:text-teal-600">
                    {n.title}
                  </Link>
                ) : (
                  n.title
                )}
                {n.body && <p className="text-xs text-muted">{n.body}</p>}
                <p className="text-[11px] text-muted">{formatDateTime(n.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
