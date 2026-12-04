"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/display";
import { cn } from "@/lib/utils";
import type { MapViewProps } from "./types";

const LeafletMap = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-none" />,
});

/**
 * Lazy, client-only map. Markers are also listed for screen readers and for
 * when tiles cannot load (offline demo).
 */
export function MapView({ className, ...props }: MapViewProps) {
  return (
    <div className={cn("relative isolate overflow-hidden rounded-sm border border-line", className)}>
      <LeafletMap {...props} className="h-full w-full" />
      <ul className="sr-only">
        {props.markers.map((m) => (
          <li key={m.id}>
            {m.label}
            {m.detail ? ` — ${m.detail}` : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}

export type { MapMarker } from "./types";
