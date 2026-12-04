"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { trackActivityAction } from "../server/actions";

type ClientEvent = "gear.viewed" | "gear.level_changed" | "gear.compared" | "dashboard.viewed";

/** Reports a page-level activity once per mount (only for signed-in users) and celebrates completed missions. */
export function ActivityTracker({ event, signedIn }: { event: ClientEvent; signedIn: boolean }) {
  useEffect(() => {
    if (!signedIn) return;
    void trackActivityAction({ event }).then((res) => {
      if (res.ok && res.data.completed.length) toast.success("Ocean Quest mission complete! 🎲");
    });
  }, [event, signedIn]);
  return null;
}
