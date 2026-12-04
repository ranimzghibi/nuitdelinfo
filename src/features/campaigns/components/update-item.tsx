import { CalendarClock, Camera, ClipboardList, Flag, Megaphone, Sparkles, type LucideIcon } from "lucide-react";
import { formatDateTime } from "@/lib/utils";
import { UPDATE_KIND_LABEL, type UpdateKind } from "../domain/types";

const KIND_ICON: Record<UpdateKind, LucideIcon> = {
  launch: Megaphone,
  preparation: ClipboardList,
  update: Sparkles,
  result: Flag,
  photos: Camera,
  upcoming: CalendarClock,
};

type UpdateItemProps = {
  kind: UpdateKind;
  body: string;
  image: string | null;
  createdAt: Date;
  author: string | null;
  context?: React.ReactNode;
};

export function UpdateItem({ kind, body, image, createdAt, author, context }: UpdateItemProps) {
  const Icon = KIND_ICON[kind];
  return (
    <article className="relative flex gap-4 pb-6 last:pb-0">
      <span className="z-10 flex size-9 shrink-0 items-center justify-center rounded-full border border-teal-600/40 bg-white text-teal-600">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 rounded-sm border border-line bg-paper p-4">
        <header className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted">
          <span className="font-semibold text-teal-600">{UPDATE_KIND_LABEL[kind]}</span>
          {context}
          <span>
            {author ? `by ${author} · ` : ""}
            <time dateTime={createdAt.toISOString()}>{formatDateTime(createdAt)}</time>
          </span>
        </header>
        <p className="mt-2 text-sm whitespace-pre-line text-ink">{body}</p>
        {image && (
          // eslint-disable-next-line @next/next/no-img-element -- user upload served by our own route
          <img src={image} alt="" loading="lazy" className="mt-3 max-h-72 w-full rounded-sm object-cover" />
        )}
      </div>
    </article>
  );
}

export function Timeline({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative before:absolute before:top-2 before:bottom-2 before:left-[17px] before:w-px before:bg-paper">
      {children}
    </div>
  );
}
