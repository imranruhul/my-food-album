import { siteOrigin } from "@/server/public-page";
import { PublishError, allowPublish, createPublished } from "@/server/published";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Creates a public plate. Called only after the person has seen the public card and agreed. */
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allowPublish(ip)) return Response.json({ error: "rate_limited" }, { status: 429 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  try {
    const made = await createPublished(body as Parameters<typeof createPublished>[0]);
    return Response.json({ ...made, url: `${siteOrigin(request)}/p/${made.id}` }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof PublishError) return Response.json({ error: e.message }, { status: 400 });
    console.error("publish failed", e);
    return Response.json({ error: "server_error" }, { status: 500 });
  }
}
