import { getCurrentUser } from "@/lib/auth/current-user";
import { RateLimiter } from "@/lib/rate-limit";
import { MAX_IMAGE_BYTES, sniffImage } from "@/services/storage/images";
import { saveImage } from "@/services/storage/local";

const limiter = new RateLimiter(30, 60 * 60_000); // 30 images per user per hour

/** Authenticated image upload: size cap, magic-byte check, random server-side name. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Please sign in to upload images." }, { status: 401 });
  if (!limiter.consume(user.id)) {
    return Response.json({ error: "Upload limit reached. Try again later." }, { status: 429 });
  }
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_IMAGE_BYTES + 64 * 1024) {
    return Response.json({ error: "Images must be 5 MB or smaller." }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file received." }, { status: 400 });
  if (file.size > MAX_IMAGE_BYTES) return Response.json({ error: "Images must be 5 MB or smaller." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return Response.json({ error: "Only JPEG, PNG or WebP images are accepted." }, { status: 415 });

  return Response.json({ url: await saveImage(bytes, kind) }, { status: 201 });
}
