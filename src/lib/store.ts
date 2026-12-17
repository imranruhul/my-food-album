"use client";
// Private progress lives only in this browser (localStorage). Three independent stores:
//   favourites            → mfp:v1:favorites
//   occasion drafts       → mfp:v1:occasion:<variant>:<date>   (one per variant per day)
//   lifetime-tasted dishes→ mfp:v1:tasted                      (one set shared by all lifetime categories,
//                                                               so a dish in two categories is one tick)
import { useCallback, useEffect, useState } from "react";
import { canonicalIds, type OccasionVariant, type PlateSpec } from "./catalog";

const P = "mfp:v1:";
const DRAFT_KEEP_DAYS = 60;

export function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export const isIsoDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

export function storageKey(plate: PlateSpec, date: string): string {
  if (plate.kind === "favorites") return P + "favorites";
  if (plate.kind === "occasion") return `${P}occasion:${plate.variant}:${date}`;
  return P + "tasted";
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the page still works for this visit */
  }
}
function remove(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {}
}

export function loadIds(key: string): string[] {
  const v = read<unknown>(key, []);
  return Array.isArray(v) ? canonicalIds(v.filter((x): x is string => typeof x === "string")) : [];
}

/** Selection for one plate. `ids` is null until the saved state has been read. */
export function usePlate(plate: PlateSpec, date: string) {
  const key = storageKey(plate, date);
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => {
    setIds(loadIds(key));
  }, [key]);

  const update = useCallback(
    (fn: (prev: string[]) => string[]) => {
      setIds((prev) => {
        const next = canonicalIds(fn(prev ?? loadIds(key)));
        if (next.length) write(key, next);
        else remove(key);
        return next;
      });
    },
    [key]
  );
  const toggle = useCallback((id: string) => update((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])), [update]);
  /** Clears this plate only. For a lifetime plate, only that category's dishes are removed. */
  const clear = useCallback((onlyThese?: string[]) => update((prev) => (onlyThese ? prev.filter((x) => !onlyThese.includes(x)) : [])), [update]);
  return { ids, toggle, clear };
}

export type DraftInfo = { variant: OccasionVariant; date: string; count: number };

/** Saved occasion drafts, newest first. Also forgets drafts older than DRAFT_KEEP_DAYS. */
export function listOccasionDrafts(): DraftInfo[] {
  const out: DraftInfo[] = [];
  try {
    const cutoff = Date.now() - DRAFT_KEEP_DAYS * 86400000;
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const k = window.localStorage.key(i);
      const m = k?.match(/^mfp:v1:occasion:(special|party|treat):(\d{4}-\d{2}-\d{2})$/);
      if (!k || !m) continue;
      if (new Date(m[2]).getTime() < cutoff) {
        window.localStorage.removeItem(k);
        continue;
      }
      const count = loadIds(k).length;
      if (count) out.push({ variant: m[1] as OccasionVariant, date: m[2], count });
    }
  } catch {}
  return out.sort((a, b) => b.date.localeCompare(a.date) || a.variant.localeCompare(b.variant));
}

// ---------- display name

export function useDisplayName() {
  const [name, setName] = useState("");
  useEffect(() => setName(read<string>(P + "name", "")), []);
  const save = useCallback((v: string) => {
    const clean = v.slice(0, 40);
    setName(clean);
    if (clean.trim()) write(P + "name", clean);
    else remove(P + "name");
  }, []);
  return [name, save] as const;
}

// ---------- published links (so the owner can close them from this browser)

export type PublishedLink = { id: string; url: string; revokeToken: string; expiresAt: string; ids: string[]; showName: boolean };

export function usePublished(plateStorageKey: string) {
  const key = P + "published";
  const [link, setLink] = useState<PublishedLink | null>(null);
  useEffect(() => {
    const all = read<Record<string, PublishedLink>>(key, {});
    const mine = all[plateStorageKey];
    if (mine && new Date(mine.expiresAt).getTime() > Date.now()) setLink(mine);
    else setLink(null);
  }, [key, plateStorageKey]);
  const save = useCallback(
    (v: PublishedLink | null) => {
      const all = read<Record<string, PublishedLink>>(key, {});
      if (v) all[plateStorageKey] = v;
      else delete all[plateStorageKey];
      write(key, all);
      setLink(v);
    },
    [key, plateStorageKey]
  );
  return [link, save] as const;
}
