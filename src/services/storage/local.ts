import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "@/lib/db/client";
import { MIME_BY_EXT, STORED_NAME, type ImageKind } from "./images";

function uploadsDir(): string {
  return path.join(dataDir(), "uploads");
}

/** Saves validated image bytes under a random name; returns the public path. */
export async function saveImage(bytes: Uint8Array, kind: ImageKind): Promise<string> {
  const name = `${randomBytes(16).toString("hex")}.${kind.ext}`;
  await mkdir(uploadsDir(), { recursive: true });
  await writeFile(path.join(uploadsDir(), name), bytes);
  return `/api/uploads/${name}`;
}

export async function readImage(name: string): Promise<{ bytes: Buffer; mime: string } | null> {
  if (!STORED_NAME.test(name)) return null;
  const ext = name.split(".").pop() as keyof typeof MIME_BY_EXT;
  try {
    return { bytes: await readFile(path.join(uploadsDir(), name)), mime: MIME_BY_EXT[ext] };
  } catch {
    return null;
  }
}
