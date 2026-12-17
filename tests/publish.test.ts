// Consent, public links, revocation and expiry, against a real (temporary) Postgres and file store.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mfp-test-"));
process.env.DATA_DIR = dir;
delete process.env.DATABASE_URL;
delete process.env.S3_BUCKET;

type Mod = typeof import("@/server/published");
let pub: Mod;
let page: typeof import("@/server/public-page");
const objects = () => (fs.existsSync(path.join(dir, "objects", "previews")) ? fs.readdirSync(path.join(dir, "objects", "previews")) : []);

beforeAll(async () => {
  pub = await import("@/server/published");
  page = await import("@/server/public-page");
});

describe("public plates", () => {
  it("nothing exists on the server before someone publishes", async () => {
    expect(await pub.countPublished()).toBe(0);
    expect(objects()).toHaveLength(0);
  });

  it("rejects empty plates, unknown plates and oversized requests", async () => {
    await expect(pub.createPublished({ plate: "favorites", ids: [], lang: "bn" })).rejects.toThrow();
    await expect(pub.createPublished({ plate: "nope", ids: ["dal"], lang: "bn" })).rejects.toThrow();
    await expect(pub.createPublished({ plate: "favorites", ids: ["not-a-dish"], lang: "bn" })).rejects.toThrow();
    await expect(pub.createPublished({ plate: "favorites", ids: Array(1000).fill("dal"), lang: "bn" })).rejects.toThrow();
    expect(await pub.countPublished()).toBe(0);
  });

  let made: { id: string; revokeToken: string; expiresAt: string };
  it("publishing creates an unguessable link, a snapshot and a 1200×630 image", async () => {
    made = await pub.createPublished({ plate: "favorites", ids: ["mishti-doi", "kacchi-biryani", "ilish-bhaja", "bogus"], lang: "bn" });
    expect(made.id).toMatch(/^[A-Za-z0-9_-]{22}$/);
    const other = await pub.createPublished({ plate: "party", ids: ["borhani"], lang: "en", date: "2026-11-13", displayName: " <b>Imran</b> " });
    expect(other.id).not.toBe(made.id);
    const days = (new Date(made.expiresAt).getTime() - Date.now()) / 86400000;
    expect(Math.round(days)).toBe(90);

    const found = await pub.getPublished(made.id);
    expect(found.status).toBe("live");
    if (found.status !== "live") return;
    expect(found.snapshot.dishes.map((d) => d.id)).toEqual(["kacchi-biryani", "ilish-bhaja", "mishti-doi"]);
    expect(found.snapshot.displayName).toBeUndefined(); // names stay off unless sent
    expect(found.snapshot.facts.bn.countLine).toBe("৩টি পদ");
    const meta = await sharp(path.join(dir, "objects", found.imageKey)).metadata();
    expect([meta.width, meta.height, meta.format]).toEqual([1200, 630, "jpeg"]);

    const named = await pub.getPublished(other.id);
    expect(named.status === "live" && named.snapshot.displayName).toBe("bImran/b"); // angle brackets stripped
  });

  it("the public page carries Open Graph tags, the full list and no scripts", async () => {
    const found = await pub.getPublished(made.id);
    if (found.status !== "live") throw new Error("not live");
    const html = page.livePage({ id: made.id, origin: "https://myfoodalbum.com", lang: "bn", snapshot: found.snapshot });
    expect(html).toContain(`<meta property="og:image" content="https://myfoodalbum.com/p/${made.id}/preview.jpg">`);
    expect(html).toContain(`<meta property="og:url" content="https://myfoodalbum.com/p/${made.id}">`);
    expect(html).toContain('<meta property="og:image:width" content="1200">');
    expect(html).toContain('<meta property="og:image:height" content="630">');
    expect(html).toContain("og:title");
    expect(html).toContain("og:description");
    for (const name of ["কাচ্চি বিরিয়ানি", "ইলিশ ভাজা", "মিষ্টি দই"]) expect(html).toContain(`<li>${name}</li>`);
    expect(html).not.toContain("<script");
    expect(html).toContain("myfoodalbum.com</span></footer>");
    expect(Buffer.byteLength(html)).toBeLessThan(1024 * 1024); // OG tags must sit in the first 1 MB
  });

  it("a wrong token cannot close someone else's link", async () => {
    expect(await pub.revokePublished(made.id, "wrong-token")).toBe("forbidden");
    expect((await pub.getPublished(made.id)).status).toBe("live");
  });

  it("the owner can close the link: page gone, image deleted, snapshot wiped", async () => {
    const before = objects().length;
    expect(await pub.revokePublished(made.id, made.revokeToken)).toBe("ok");
    expect((await pub.getPublished(made.id)).status).toBe("gone");
    expect(objects()).toHaveLength(before - 1);
    expect(objects()).not.toContain(`${made.id}.jpg`);
  });

  it("an expired link behaves the same way", async () => {
    const temp = await pub.createPublished({ plate: "treat", ids: ["fuchka", "dudh-cha"], lang: "bn" });
    expect(objects()).toContain(`${temp.id}.jpg`);
    await pub.expireNowForTest(temp.id);
    expect((await pub.getPublished(temp.id)).status).toBe("gone");
    expect(objects()).not.toContain(`${temp.id}.jpg`);
  });

  it("unknown or malformed ids are simply not found", async () => {
    expect((await pub.getPublished("aaaaaaaaaaaaaaaaaaaaaa")).status).toBe("missing");
    expect((await pub.getPublished("../../etc/passwd")).status).toBe("missing");
  });

  it("the gone page invites the visitor in Bangla and has the domain mark", () => {
    const html = page.gonePage("bn", "gone");
    expect(html).toContain("এই অ্যালবামটি আর নেই");
    expect(html).toContain("আমার অ্যালবাম তৈরি করুন");
    expect(html).toContain("myfoodalbum.com");
    expect(html).not.toContain("og:image");
  });

  it("limits how fast one address can publish", () => {
    let allowed = 0;
    for (let i = 0; i < 30; i++) if (pub.allowPublish("1.2.3.4")) allowed++;
    expect(allowed).toBe(12);
    expect(pub.allowPublish("5.6.7.8")).toBe(true);
  });
});
