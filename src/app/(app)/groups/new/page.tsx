import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, Skeleton } from "@/components/ui/display";
import { CreateGroupForm } from "@/features/groups/components/group-forms";
import { listSpots } from "@/features/spots/server/queries";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";

export const metadata = { title: "Create a group" };

export default function NewGroupPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="Groups" title="Create a group" description="You become the Group Owner and can name organizers." />
      <Card>
        <Suspense fallback={<Skeleton className="h-96" />}>
          <NewGroupForm />
        </Suspense>
      </Card>
    </div>
  );
}

async function NewGroupForm() {
  await requireUser("/groups/new");
  return <CreateGroupForm spots={await listSpots(await getDb())} />;
}
