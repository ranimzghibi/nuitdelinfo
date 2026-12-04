import { readImage } from "@/services/storage/local";

/** Serves uploaded images. Names are validated against the generated pattern. */
export async function GET(_request: Request, { params }: RouteContext<"/api/uploads/[file]">) {
  const image = await readImage((await params).file);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
