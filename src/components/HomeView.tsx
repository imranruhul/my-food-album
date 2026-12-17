"use client";
import Link from "next/link";
import { useMemo } from "react";
import { CUISINES, getDish, parsePlateKey } from "@/lib/catalog";
import { DEMO, DEMO_COUNTRY, DEMO_WORLD } from "@/lib/demo";
import { plateName } from "@/lib/i18n";
import { buildCard } from "@/lib/plate/scene";
import { useLang } from "./Lang";
import { PlateOptions } from "./PlateOptions";
import { PlateSvg } from "./PlateSvg";
import { Footer, Header, btnPrimary } from "./Shell";

const DEMO_KEYS = ["tasted", "favorites", "special", "party", "treat"] as const;

export function HomeView() {
  const { lang, t } = useLang();
  const hero = useMemo(() => buildCard({ plate: parsePlateKey("tasted")!, ids: DEMO.tasted, lang, size: "square", sample: true }), [lang]);
  const demos = useMemo(() => {
    const card = (key: string, plateKey: string, ids: string[], caption: string) => {
      const plate = parsePlateKey(plateKey)!;
      return { key, caption, scene: buildCard({ plate, ids, lang, size: "portrait", sample: true }) };
    };
    const list = DEMO_KEYS.map((k) => card(k, k, DEMO[k], k === "tasted" && CUISINES.length > 1 ? t.demoOneCountry : plateName(parsePlateKey(k)!, lang)));
    // foreign samples appear only when those countries are switched on
    const live = new Set(CUISINES.map((c) => c.id));
    if (CUISINES.length > 1) {
      const world = DEMO_WORLD.filter((id) => getDish(id)?.cats.some((c) => live.has(c)));
      list.splice(1, 0, card("world", "tasted", world, t.demoSeveralCountries));
      const countries = DEMO_COUNTRY.filter((d) => live.has(d.plate.slice(2))).map((d) => card(d.plate, d.plate, d.ids, plateName(parsePlateKey(d.plate)!, lang)));
      list.splice(2, 0, ...countries);
    }
    return list;
  }, [lang, t]);
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main id="main" className="mx-auto w-full max-w-6xl px-4">
        <section className="grid items-center gap-6 py-6 md:grid-cols-2 md:py-12">
          <div>
            <p className="font-bold text-brass-ink">{t.tagline}</p>
            <h1 className="mt-2 font-display text-4xl font-bold leading-tight sm:text-5xl">{t.headline}</h1>
            <p className="mt-4 max-w-prose text-lg text-green/90">{t.homeIntro}</p>
            <Link href="/plates" className={`${btnPrimary} mt-6 w-full text-lg sm:w-auto`}>
              {t.cta}
            </Link>
          </div>
          <figure className="mx-auto w-full max-w-md">
            <PlateSvg scene={hero} className="overflow-hidden rounded-3xl shadow-xl" />
            <figcaption className="mt-2 text-center text-sm text-green/80">{t.sampleNote}</figcaption>
          </figure>
        </section>

        <section aria-labelledby="choose" className="py-6">
          <h2 id="choose" className="font-display text-3xl font-bold">
            {t.chooseTitle}
          </h2>
          <p className="mb-4 mt-1 text-green/85">{t.chooseSub}</p>
          <PlateOptions />
        </section>

        <section aria-labelledby="how" className="py-6">
          <h2 id="how" className="font-display text-2xl font-bold">
            {t.howTitle}
          </h2>
          <ol className="mt-3 grid gap-3 sm:grid-cols-3">
            {[t.how1, t.how2, t.how3].map((s, i) => (
              <li key={s} className="flex items-center gap-3 rounded-2xl bg-white/60 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-green font-display text-lg font-bold text-cream">{lang === "bn" ? "১২৩"[i] : i + 1}</span>
                <span className="font-bold">{s}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="demos" className="py-6">
          <h2 id="demos" className="font-display text-2xl font-bold">
            {t.demoTitle}
          </h2>
          <ul className="no-scrollbar -mx-4 mt-3 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
            {demos.map((d) => (
              <li key={d.key} className="w-64 shrink-0 snap-start sm:w-72">
                <figure>
                  <PlateSvg scene={d.scene} className="overflow-hidden rounded-2xl shadow-lg" />
                  <figcaption className="mt-2 text-center text-sm font-bold text-green/85">{d.caption}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export function PlatesView() {
  const { t } = useLang();
  return (
    <div className="flex min-h-dvh flex-col">
      <Header back={{ href: "/", label: t.back }} />
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6">
        <h1 className="font-display text-3xl font-bold">{t.chooseTitle}</h1>
        <p className="mb-4 mt-1 text-green/85">{t.chooseSub}</p>
        <PlateOptions />
      </main>
      <Footer />
    </div>
  );
}
