import { IMAGE_CACHE, GONE_CACHE } from "@/server/public-page";
import { getPublished } from "@/server/published";
import { getStore } from "@/server/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The 1200×630 Facebook preview image (JPEG) of a public plate. Gone as soon as the plate is closed or expires. */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const found = await getPublished(id);
  if (found.status !== "live") {
    return new Response(null, { status: found.status === "gone" ? 410 : 404, headers: { "Cache-Control": GONE_CACHE, "X-Robots-Tag": "noindex" } });
  }
  const bytes = await (await getStore()).get(found.imageKey);
  if (!bytes) return new Response(null, { status: 404, headers: { "Cache-Control": GONE_CACHE } });
  return new Response(Buffer.from(bytes), {
    headers: { "Content-Type": "image/jpeg", "Content-Length": String(bytes.byteLength), "Cache-Control": IMAGE_CACHE, "X-Robots-Tag": "noindex" },
  });
}
