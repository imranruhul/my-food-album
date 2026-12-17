"use client";
import { useEffect, useMemo, useState } from "react";
import type { PlateSpec } from "@/lib/catalog";
import { PUBLIC_RESULT_DAYS, facebookShareUrl } from "@/lib/config";
import { formatDate, num, plateName } from "@/lib/i18n";
import { buildCard, isScored, plateFacts } from "@/lib/plate/scene";
import type { PublishedLink } from "@/lib/store";
import { useLang } from "./Lang";
import { PlateSvg } from "./PlateSvg";
import { btnGhost, btnPrimary, btnSecondary } from "./Shell";

type Props = {
  plate: PlateSpec;
  ids: string[];
  date?: string;
  name: string;
  link: PublishedLink | null;
  onLink: (l: PublishedLink | null) => void;
};

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Nothing is sent to the server until the person has seen the public card and pressed "agree". */
export function SharePanel({ plate, ids, date, name, link, onLink }: Props) {
  const { lang, t } = useLang();
  const [showName, setShowName] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [forceNew, setForceNew] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);

  const hasName = name.trim().length > 0;
  const publicName = showName && hasName ? name.trim() : undefined;
  const card = useMemo(() => buildCard({ plate, ids, lang, size: "og", date, displayName: publicName }), [plate.key, ids, lang, date, publicName]); // eslint-disable-line react-hooks/exhaustive-deps
  const facts = plateFacts(plate, ids, lang, date);
  const live = link && !forceNew ? link : null;
  const changed = live ? !same(live.ids, ids) : false;

  async function publish() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plate: plate.key, ids, lang, date, displayName: publicName ?? "" }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { id: string; url: string; revokeToken: string; expiresAt: string };
      // a newer link replaces the older one for this plate: close the old one quietly
      if (link) void fetch(`/api/publish/${link.id}`, { method: "DELETE", headers: { "x-revoke-token": link.revokeToken } }).catch(() => {});
      onLink({ ...data, ids, showName: !!publicName });
      setForceNew(false);
    } catch {
      setError(t.publishFail);
    } finally {
      setBusy(false);
    }
  }

  async function revoke() {
    if (!live) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/publish/${live.id}`, { method: "DELETE", headers: { "x-revoke-token": live.revokeToken } });
      if (!res.ok && res.status !== 404 && res.status !== 410) throw new Error(String(res.status));
      onLink(null);
      setConfirmRevoke(false);
      setNote(t.revoked);
    } catch {
      setError(t.revokeFail);
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNote(t.copied);
    } catch {
      setNote(t.copyFail);
    }
  }

  if (live) {
    const caption = t.caption(plateName(plate, lang), isScored(plate) ? facts.detailLine : facts.countLine, live.url);
    return (
      <div>
        <h3 className="font-display text-xl font-bold">{t.shareReady}</h3>
        <p className="mt-2 select-all break-all rounded-xl bg-white p-3 text-sm" lang="en">
          {live.url}
        </p>
        <p className="mt-1 text-sm text-green/85">
          {t.expiresOn}: {formatDate(live.expiresAt.slice(0, 10), lang)}
        </p>
        {changed ? (
          <div role="status" className="mt-3 rounded-2xl border-2 border-brass p-3">
            <p>{t.changedSince}</p>
            <button type="button" className={`${btnSecondary} mt-2`} onClick={() => setForceNew(true)}>
              {t.newLink}
            </button>
          </div>
        ) : null}
        <a href={facebookShareUrl(live.url)} target="_blank" rel="noopener noreferrer" className={`${btnPrimary} mt-3 w-full !bg-[#1877F2] hover:!bg-[#0f5fc7]`}>
          {t.openFb}
        </a>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" className={btnSecondary} onClick={() => copy(live.url)}>
            {t.copyLink}
          </button>
          <button type="button" className={btnSecondary} onClick={() => copy(caption)}>
            {t.copyCaption}
          </button>
        </div>
        <p className="mt-2 select-all rounded-xl bg-white p-3 text-sm">{caption}</p>
        <p className="mt-1 text-sm text-green/85">{t.captionHelp}</p>
        {canShare ? (
          <button type="button" className={`${btnSecondary} mt-2 w-full`} onClick={() => navigator.share({ title: plateName(plate, lang), text: caption, url: live.url }).catch(() => {})}>
            {t.nativeShare}
          </button>
        ) : (
          <p className="mt-2 rounded-xl bg-green/10 p-3 text-sm">{t.nativeUnsupported}</p>
        )}
        <p role="status" aria-live="polite" className="mt-2 min-h-6 text-sm font-bold text-terracotta-deep">
          {note || error}
        </p>
        {confirmRevoke ? (
          <div role="alert" className="mt-1 rounded-2xl border-2 border-terracotta/40 p-3">
            <p>{t.revokeConfirm}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} disabled={busy} onClick={revoke}>
                {t.revokeYes}
              </button>
              <button type="button" className={btnSecondary} onClick={() => setConfirmRevoke(false)}>
                {t.cancel}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className={`${btnGhost} w-full`} onClick={() => setConfirmRevoke(true)}>
            {t.revoke}
          </button>
        )}
      </div>
    );
  }

  return (
    <div>
      <h3 className="font-display text-xl font-bold">{t.consentTitle}</h3>
      {note ? (
        <p role="status" className="mt-2 rounded-xl bg-green/10 p-3 text-sm font-bold">
          {note}
        </p>
      ) : null}
      <p className="mt-2">{t.consentBody}</p>
      <PlateSvg scene={card} className="mt-3 overflow-hidden rounded-xl shadow-lg" />
      <p className="mt-3 text-sm font-bold">{t.consentWhat}</p>
      <ul className="ml-5 list-disc text-sm">
        <li>{t.consentWhat1}</li>
        <li>{t.consentWhat2}</li>
      </ul>
      <p className="mt-1 text-sm">{t.consentNot}</p>
      <p className="mt-1 text-sm">{t.consentExpiry(num(PUBLIC_RESULT_DAYS, lang))}</p>
      {hasName ? (
        <label className="mt-3 flex min-h-11 items-center gap-3 rounded-xl bg-white p-3">
          <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} className="h-6 w-6 accent-[#A83E2A]" />
          <span>
            {t.showName} <span className="font-bold">({name.trim()})</span>
          </span>
        </label>
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 font-bold text-terracotta-deep">
          {error}
        </p>
      ) : null}
      <button type="button" className={`${btnPrimary} mt-3 w-full`} disabled={busy} onClick={publish}>
        {busy ? t.publishing : t.agree}
      </button>
    </div>
  );
}
