export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type ImageKind = { ext: "jpg" | "png" | "webp"; mime: "image/jpeg" | "image/png" | "image/webp" };

/** Identify an image by its magic bytes — the declared MIME type and extension prove nothing. */
export function sniffImage(bytes: Uint8Array): ImageKind | null {
  const startsWith = (sig: number[], offset = 0) => sig.every((b, i) => bytes[offset + i] === b);
  if (startsWith([0xff, 0xd8, 0xff])) return { ext: "jpg", mime: "image/jpeg" };
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ext: "png", mime: "image/png" };
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

/** Stored names are random hex + a known extension: nothing user-controlled reaches the filesystem. */
export const STORED_NAME = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

export const MIME_BY_EXT: Record<ImageKind["ext"], ImageKind["mime"]> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};
