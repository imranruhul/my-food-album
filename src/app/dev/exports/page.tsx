"use client";
// Development-only check sheet: every download size at 5, 20, 50 and 100 dishes,
// drawn by the real download painter. Not reachable on the live site.
import { notFound } from "next/navigation";
import { useEffect, useState } from "react";
import { DISHES, parsePlateKey } from "@/lib/catalog";
import { canvasToBlob, sceneToCanvas } from "@/lib/plate/canvas";
import { buildCard, SIZES, type SizeId } from "@/lib/plate/scene";

const COUNTS = [5, 20, 50, 100];
const PLATE: Record<number, string> = { 5: "treat", 20: "c-bangladeshi", 50: "party", 100: "favorites" };
const pick = (n: number) => [...new Set(Array.from({ length: n }, (_, i) => DISHES[(i * 37) % DISHES.length].id))];

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    (async () => {
      for (const size of Object.keys(SIZES) as SizeId[]) {
        for (const n of COUNTS) {
          const scene = buildCard({ plate: parsePlateKey(PLATE[n])!, ids: pick(n), lang: "bn", size, displayName: "ইমরান", date: "2026-11-13" });
          const blob = await canvasToBlob(await sceneToCanvas(scene), "png");
          setUrls((u) => ({ ...u, [`${size}-${n}`]: URL.createObjectURL(blob) }));
        }
      }
    })();
  }, []);
  const only = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("only") : null;
  return (
    <main style={{ padding: 8, display: "grid", gridTemplateColumns: only ? "1fr" : "repeat(4, 1fr)", gap: 8, alignItems: "start" }}>
      {(Object.keys(SIZES) as SizeId[]).flatMap((size) =>
        COUNTS.map((n) => {
          const key = `${size}-${n}`;
          if (only && only !== key) return null;
          return (
            <figure key={key} style={{ margin: 0 }}>
              {urls[key] ? <img src={urls[key]} alt={key} style={{ width: "100%", maxHeight: only ? "98vh" : undefined, objectFit: "contain" }} /> : <p>…</p>}
              <figcaption style={{ fontSize: 12 }}>{key}</figcaption>
            </figure>
          );
        })
      )}
    </main>
  );
}
