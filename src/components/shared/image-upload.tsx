"use client";

import { ImagePlus, Loader2, X } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

type ImageUploadProps = {
  name: string;
  label: string;
  defaultValue?: string;
  onChange?: (url: string | undefined) => void;
  className?: string;
};

/** Uploads immediately to /api/uploads and keeps the returned path in a hidden input. */
export function ImageUpload({ name, label, defaultValue, onChange, className }: ImageUploadProps) {
  const id = useId();
  const [url, setUrl] = useState<string | undefined>(defaultValue);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const update = (next: string | undefined) => {
    setUrl(next);
    onChange?.(next);
  };

  async function upload(file: File) {
    setError(null);
    if (file.size > 5 * 1024 * 1024) return setError("Images must be 5 MB or smaller.");
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) throw new Error(json.error ?? "Upload failed.");
      update(json.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      <input type="hidden" name={name} value={url ?? ""} />
      {url ? (
        <div className="relative overflow-hidden rounded-sm border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element -- user upload served by our own route */}
          <img src={url} alt={`${label} preview`} className="h-40 w-full object-cover" />
          <button
            type="button"
            onClick={() => update(undefined)}
            className="absolute top-2 right-2 rounded-full bg-paper p-1.5 hover:bg-paper"
            aria-label={`Remove ${label.toLowerCase()}`}
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className="flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-sm border border-dashed border-line text-sm text-muted hover:border-teal-600/60 focus-within:ring-2 focus-within:ring-teal-600"
        >
          {busy ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <ImagePlus className="size-6" aria-hidden />}
          {busy ? "Uploading…" : "Add a photo (JPEG, PNG, WebP · 5 MB)"}
          <input
            id={id}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="text-xs text-coral-600">
          {error}
        </p>
      )}
    </div>
  );
}
