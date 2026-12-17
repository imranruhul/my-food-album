"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/catalog";
import { STRINGS, type Strings } from "@/lib/i18n";

type Ctx = { lang: Lang; t: Strings; setLang: (l: Lang) => void };
const LangContext = createContext<Ctx>({ lang: "bn", t: STRINGS.bn, setLang: () => {} });

/** Bangla is the default. The choice is remembered in the browser; switching it only
 *  re-renders text, so the page and every selection stay exactly as they were. */
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("bn");
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = new URLSearchParams(window.location.search).get("lang") ?? window.localStorage.getItem("mfp:lang");
    } catch {}
    if (saved === "en") setLangState("en");
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem("mfp:lang", l);
    } catch {}
  }, []);
  return <LangContext.Provider value={{ lang, t: STRINGS[lang], setLang }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
