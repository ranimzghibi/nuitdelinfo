import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ActionButton } from "@/components/shared/action-button";
import { PageHeader } from "@/components/shared/page-header";
import { Card, Skeleton } from "@/components/ui/display";
import { SessionForm } from "@/features/surf-sessions/components/session-form";
import { deleteSessionAction, updateSessionAction } from "@/features/surf-sessions/server/actions";
import { getSession } from "@/features/surf-sessions/server/service";
import { listSpots } from "@/features/spots/server/queries";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";
import type { ActionResult } from "@/lib/errors/action";
import { formDataToObject } from "@/lib/errors/action";

export const metadata = { title: "Edit session" };

export default function EditSessionPage({ params }: PageProps<"/surf/[id]">) {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="Surf Session Tracker" title="Edit session" />
      <Suspense fallback={<Skeleton className="h-[30rem]" />}>
        <EditSession id={params.then((p) => p.id)} />
      </Suspense>
    </div>
  );
}

async function EditSession({ id }: { id: Promise<string> }) {
  const sessionId = await id;
  if (!z.uuid().safeParse(sessionId).success) notFound();
  const user = await requireUser(`/surf/${sessionId}`);
  const db = await getDb();
  const [s, spots] = await Promise.all([getSession(db, user.id, sessionId), listSpots(db)]);
  if (!s) notFound();
  const pad = (n: number) => String(n).padStart(2, "0");
  const d = s.startedAt;
  const hm = (t: Date) => `${pad(t.getHours())}:${pad(t.getMinutes())}`;

  async function save(fd: FormData): Promise<ActionResult<unknown>> {
    "use server";
    return updateSessionAction({ sessionId, session: formDataToObject(fd) });
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <SessionForm
          spots={spots}
          submit={save}
          submitLabel="Save changes"
          defaults={{
            spotId: s.spotId,
            date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
            start: hm(s.startedAt),
            end: hm(s.endedAt),
            waveSize: s.waveSize,
            wind: s.wind,
            waterClarity: s.waterClarity,
            conditionsNote: s.conditionsNote,
            peopleEstimate: s.peopleEstimate,
            activities: s.activities,
            swimmers: s.swimmers,
            practitioners: s.practitioners,
            boatsFishing: s.boatsFishing,
            boatsLeisure: s.boatsLeisure,
            boatsSailing: s.boatsSailing,
            productsUsed: s.productsUsed,
          }}
        />
      </Card>
      <div>
        <ActionButton variant="ghost" className="text-coral-600" action={deleteSessionAction.bind(null, { sessionId })} confirmMessage="Delete this session?">
          Delete session
        </ActionButton>
      </div>
    </div>
  );
}
