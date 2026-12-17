import { revokePublished } from "@/server/published";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Closes a public plate. Needs the secret token that was given to the browser that created it. */
export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const token = request.headers.get("x-revoke-token") ?? "";
  const result = await revokePublished(id, token);
  const status = result === "ok" ? 200 : result === "forbidden" ? 403 : 404;
  return Response.json({ result }, { status, headers: { "Cache-Control": "no-store" } });
}
