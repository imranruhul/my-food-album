import { GONE_CACHE, PAGE_CACHE, gonePage, livePage, siteOrigin } from "@/server/public-page";
import { getPublished } from "@/server/published";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public result page. Plain server-made HTML with no JavaScript, so Facebook's crawler and slow phones read it the same way. */
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const origin = siteOrigin(request);
  const langParam = new URL(request.url).searchParams.get("lang");
  const found = await getPublished(id);
  const base = { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" };
  if (found.status !== "live") {
    return new Response(gonePage(langParam === "en" ? "en" : "bn", found.status), { status: found.status === "gone" ? 410 : 404, headers: { ...base, "Cache-Control": GONE_CACHE } });
  }
  const lang = langParam === "en" || langParam === "bn" ? langParam : found.snapshot.lang;
  return new Response(livePage({ id, origin, lang, snapshot: found.snapshot }), { headers: { ...base, "Cache-Control": PAGE_CACHE } });
}
