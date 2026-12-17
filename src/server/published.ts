// Published plates: the only user data that ever reaches the server, and only after consent.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { canonicalIds, getDish, parsePlateKey, type Lang } from "@/lib/catalog";
import { MAX_NAME_LENGTH, MAX_PUBLISH_DISHES, PUBLIC_RESULT_DAYS } from "@/lib/config";
import { buildCard, plateFacts } from "@/lib/plate/scene";
import { getDb } from "./db";
import sharp from "sharp";
import { sceneToPng } from "./render";
import { getStore } from "./storage";

export type Snapshot = {
  v: 1;
  plate: string;
  lang: Lang;
  date?: string;
  displayName?: string;
  /** Dish ids with the names as they were when published, so the page stays stable if the catalog changes. */
  dishes: { id: string; bn: string; en: string }[];
  facts: Record<Lang, { title: string; countLine: string; detailLine: string; badge: string }>;
  shown: number;
  more: number;
};

export type PublishInput = { plate: unknown; ids: unknown; lang: unknown; date?: unknown; displayName?: unknown };

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export class PublishError extends Error {}

export async function createPublished(input: PublishInput) {
  const plate = typeof input.plate === "string" ? parsePlateKey(input.plate) : null;
  if (!plate) throw new PublishError("unknown plate");
  if (!Array.isArray(input.ids) || input.ids.length > MAX_PUBLISH_DISHES) throw new PublishError("bad ids");
  let ids = canonicalIds(input.ids.filter((x): x is string => typeof x === "string"));
  if (plate.kind === "lifetime") ids = ids.filter((id) => getDish(id)!.cats.includes(plate.category.id));
  if (ids.length === 0) throw new PublishError("empty plate");
  const lang: Lang = input.lang === "en" ? "en" : "bn";
  const date = plate.kind === "occasion" && typeof input.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : undefined;
  // control characters and angle brackets never belong in a name
  const displayName = typeof input.displayName === "string" ? input.displayName.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, MAX_NAME_LENGTH) : "";

  const scene = buildCard({ plate, ids, lang, size: "og", date, displayName: displayName || undefined });
  // drawn as PNG, stored as JPEG: with food photos a JPEG is about a quarter of the size
  const jpeg = await sharp(Buffer.from(sceneToPng(scene))).jpeg({ quality: 86, mozjpeg: true }).toBuffer();

  const id = randomBytes(16).toString("base64url"); // 128 random bits: cannot be guessed or enumerated
  const revokeToken = randomBytes(24).toString("base64url");
  const imageKey = `previews/${id}.jpg`;
  const expiresAt = new Date(Date.now() + PUBLIC_RESULT_DAYS * 86400000);
  const snapshot: Snapshot = {
    v: 1,
    plate: plate.key,
    lang,
    date,
    displayName: displayName || undefined,
    dishes: ids.map((d) => ({ id: d, bn: getDish(d)!.bn, en: getDish(d)!.en })),
    facts: { bn: plateFacts(plate, ids, "bn", date), en: plateFacts(plate, ids, "en", date) },
    shown: scene.shown.length,
    more: scene.more,
  };

  const store = await getStore();
  await store.put(imageKey, jpeg, "image/jpeg");
  const db = await getDb();
  await db.query("insert into published_plates (id, revoke_hash, snapshot, image_key, expires_at) values ($1, $2, $3, $4, $5)", [id, sha(revokeToken), JSON.stringify(snapshot), imageKey, expiresAt.toISOString()]);
  void cleanupExpired().catch(() => {});
  return { id, revokeToken, expiresAt: expiresAt.toISOString() };
}

type Row = { id: string; revoke_hash: string; snapshot: Snapshot | string; image_key: string; expires_at: string | Date; revoked_at: string | Date | null };

/** Removes the public card and its image, leaving only an empty marker so the URL answers "gone". */
async function retire(row: Row) {
  const store = await getStore();
  await store.delete(row.image_key);
  const db = await getDb();
  await db.query("update published_plates set revoked_at = coalesce(revoked_at, now()), snapshot = '{}'::jsonb where id = $1", [row.id]);
}

export type Lookup = { status: "live"; snapshot: Snapshot; imageKey: string; expiresAt: Date } | { status: "gone" } | { status: "missing" };

export async function getPublished(id: string): Promise<Lookup> {
  if (!/^[A-Za-z0-9_-]{22}$/.test(id)) return { status: "missing" };
  const db = await getDb();
  const [row] = await db.query<Row>("select * from published_plates where id = $1", [id]);
  if (!row) return { status: "missing" };
  if (row.revoked_at) return { status: "gone" };
  const expiresAt = new Date(row.expires_at);
  if (expiresAt.getTime() <= Date.now()) {
    await retire(row);
    return { status: "gone" };
  }
  const snapshot = typeof row.snapshot === "string" ? (JSON.parse(row.snapshot) as Snapshot) : row.snapshot;
  return { status: "live", snapshot, imageKey: row.image_key, expiresAt };
}

export async function revokePublished(id: string, token: string): Promise<"ok" | "forbidden" | "missing"> {
  if (!/^[A-Za-z0-9_-]{22}$/.test(id)) return "missing";
  const db = await getDb();
  const [row] = await db.query<Row>("select * from published_plates where id = $1", [id]);
  if (!row) return "missing";
  const a = Buffer.from(sha(token)), b = Buffer.from(row.revoke_hash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "forbidden";
  await retire(row);
  return "ok";
}

export async function cleanupExpired() {
  const db = await getDb();
  const rows = await db.query<Row>("select * from published_plates where revoked_at is null and expires_at <= now() limit 100");
  for (const row of rows) await retire(row);
  // markers of retired plates are dropped a year later
  await db.query("delete from published_plates where revoked_at is not null and revoked_at < now() - interval '365 days'");
}

/** Test helper: force a plate to be past its expiry. Only used by the automated tests. */
export async function expireNowForTest(id: string) {
  const db = await getDb();
  await db.query("update published_plates set expires_at = now() - interval '1 minute' where id = $1", [id]);
}

export async function countPublished(): Promise<number> {
  const db = await getDb();
  const [r] = await db.query<{ n: number | string }>("select count(*) as n from published_plates");
  return Number(r.n);
}

// ---------- very small rate limit for the publish endpoint (per server process)
const hits = new Map<string, number[]>();
export function allowPublish(ip: string, max = 12, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) return false;
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return true;
}
