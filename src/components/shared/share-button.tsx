"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Web Share API on phones; copies the link elsewhere. */
export function ShareButton({ title, text, path }: { title: string; text: string; path: string }) {
  return (
    <Button
      type="button"
      variant="secondary"
      onClick={async () => {
        const url = `${window.location.origin}${path}`;
        if (navigator.share) {
          try {
            await navigator.share({ title, text, url });
            return;
          } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") return;
          }
        }
        try {
          await navigator.clipboard.writeText(url);
          toast.success("Link copied — share it with your crew.");
        } catch {
          toast.error("Could not copy the link.");
        }
      }}
    >
      <Share2 /> Share campaign
    </Button>
  );
}
