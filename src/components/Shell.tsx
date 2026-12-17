"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { catalog } from "@/lib/catalog";
import { DOMAIN } from "@/lib/i18n";
import { useLang } from "./Lang";
import profile from "../../catalog/profile.json";

type Profile = { name: string; role: { bn: string; en: string }; about: { bn: string; en: string }; photo: string; links: { label: string; url: string }[] };
export const PROFILE = profile as unknown as Profile;

/** The maker's short profile: shown in a dialog from the footer, and on /about. */
export function ProfileCard() {
  const { lang } = useLang();
  const p = PROFILE;
  const links = (p.links ?? []).filter((l) => l.label && /^https:\/\//.test(l.url));
  return (
    <div className="text-center">
      {p.photo ? (
        <img src={"/" + p.photo.replace(/^\/+/, "")} alt="" width={112} height={112} className="mx-auto h-28 w-28 rounded-full border-4 border-brass object-cover" />
      ) : (
        <div aria-hidden="true" className="mx-auto grid h-24 w-24 place-items-center rounded-full border-4 border-brass bg-green font-display text-4xl font-bold text-cream">
          {p.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2)}
        </div>
      )}
      <p className="mt-3 font-display text-2xl font-bold" lang="en">
        {p.name}
      </p>
      <p className="font-bold text-terracotta-deep">{p.role[lang]}</p>
      {p.about[lang] ? <p className="mx-auto mt-3 max-w-prose whitespace-pre-line text-left">{p.about[lang]}</p> : null}
      {links.length ? (
        <ul className="mt-3 flex flex-wrap justify-center gap-2">
          {links.map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-4 text-sm font-bold tracking-wide" lang="en">
        {DOMAIN}
      </p>
    </div>
  );
}

export function LangToggle({ className = "" }: { className?: string }) {
  const { lang, t, setLang } = useLang();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "bn" ? "en" : "bn")}
      aria-label={t.langToggleLabel}
      lang={lang === "bn" ? "en" : "bn"}
      className={`min-h-11 min-w-11 rounded-full border border-green/30 px-4 text-sm font-bold ${className}`}
    >
      {t.langToggle}
    </button>
  );
}

export function Header({ back, title }: { back?: { href: string; label: string }; title?: string }) {
  const { t } = useLang();
  return (
    <header className="sticky top-0 z-20 border-b border-green/10 bg-cream/95 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-green focus:px-3 focus:py-2 focus:text-cream">
        {t.skip}
      </a>
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3">
        {back ? (
          <Link href={back.href} aria-label={back.label} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-2xl leading-none hover:bg-green/10">
            <span aria-hidden="true">‹</span>
          </Link>
        ) : null}
        <Link href="/" className="min-w-0 flex-1 truncate font-display text-lg font-bold text-green">
          {title ?? t.brand}
        </Link>
        <LangToggle />
      </div>
      {catalog.draft ? <p className="bg-brass-light/60 px-3 py-1 text-center text-xs text-green">{t.draftBanner}</p> : null}
    </header>
  );
}

export function Footer() {
  const { t } = useLang();
  const [about, setAbout] = useState(false);
  return (
    <footer className="mt-auto border-t border-green/10 bg-cream-deep/60">
      <div className="jamdani text-brass-ink" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-6 gap-y-2 px-4 pb-5 pt-4 text-sm">
        <div className="space-y-1">
          <p className="font-display font-bold">{t.brand}</p>
          <p className="text-green/80">{t.tagline}</p>
          <p>
            <Link href="/rules" className="underline underline-offset-4">
              {t.rulesLink}
            </Link>
          </p>
          {catalog.placeholders ? <p className="text-xs text-green/85">{t.footerNote}</p> : null}
        </div>
        <div className="ml-auto pr-1 text-right text-green" lang="en">
          <p className="font-bold tracking-wide">{DOMAIN}</p>
          <p>
            Made by{" "}
            <button type="button" onClick={() => setAbout(true)} aria-haspopup="dialog" aria-label={t.profileOpen} className="-my-2 inline-flex min-h-11 items-center font-bold underline underline-offset-4">
              {PROFILE.name}
            </button>
          </p>
        </div>
      </div>
      <Modal open={about} onClose={() => setAbout(false)} label={`${t.profileTitle}: ${PROFILE.name}`}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">{t.profileTitle}</h2>
          <CloseButton onClick={() => setAbout(false)} label={t.close} />
        </div>
        <ProfileCard />
      </Modal>
    </footer>
  );
}

/** A native <dialog>: the browser keeps focus inside it and closes it on Esc. */
export function Modal({ open, onClose, label, variant = "modal", children }: { open: boolean; onClose: () => void; label: string; variant?: "modal" | "sheet"; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`${variant} bg-cream p-0 text-green shadow-2xl`}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // tap on the dimmed backdrop
      }}
    >
      {open ? <div className="max-h-[inherit] overflow-y-auto p-4 pb-6">{children}</div> : null}
    </dialog>
  );
}

export function CloseButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-2xl leading-none hover:bg-green/10">
      <span aria-hidden="true">×</span>
    </button>
  );
}

export const btnPrimary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-terracotta px-6 py-2 text-center font-bold text-white shadow-sm transition-colors hover:bg-terracotta-deep disabled:opacity-50";
export const btnSecondary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-green px-5 py-2 text-center font-bold text-green transition-colors hover:bg-green/10 disabled:opacity-50";
export const btnGhost = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2 text-center font-bold text-green underline underline-offset-4 hover:bg-green/10";
