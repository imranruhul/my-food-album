"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CATEGORIES, CUISINES, dishesForPlate, getDish, parsePlateKey } from "@/lib/catalog";
import { dishCount, formatDate, outOf, pct1, plateName, ratio } from "@/lib/i18n";
import { buildCard, isScored } from "@/lib/plate/scene";
import { categoryCompletion, cuisineCompletion, explorerTitle, overallCompletion, subcategoryCompletion } from "@/lib/score";
import { Flag } from "./Flag";
import { isIsoDate, storageKey, today, useDisplayName, usePlate, usePublished } from "@/lib/store";
import { ExportPanel } from "./ExportPanel";
import { useLang } from "./Lang";
import { PlateSvg } from "./PlateSvg";
import { SharePanel } from "./SharePanel";
import { CloseButton, Footer, Header, Modal, btnGhost, btnPrimary, btnSecondary } from "./Shell";

function Bar({ percent }: { percent: number }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-green/15" aria-hidden="true">
      <div className="h-full rounded-full bg-terracotta" style={{ width: `${percent}%` }} />
    </div>
  );
}

type CountryRow = { c: (typeof CUISINES)[number]; tasted: number; total: number; percent: number };

/** Under the combined "Foods I have eaten" album: one link per country to its own album.
 *  Countries the person has dishes from come first; the rest link to the picker. */
function CountryAlbums({ rows }: { rows: CountryRow[] }) {
  const { lang, t } = useLang();
  const withDishes = rows.filter((r) => r.tasted > 0);
  const without = rows.filter((r) => r.tasted === 0);
  const name = (r: CountryRow) => (lang === "bn" ? r.c.sbn : r.c.sen);
  return (
    <section className="mt-4 rounded-3xl border-2 border-green/15 bg-white/70 p-4" aria-labelledby="country-albums">
      <h2 id="country-albums" className="font-display text-xl font-bold">
        {t.countryAlbums}
      </h2>
      <p className="mt-1 text-sm text-green/85">{t.countryAlbumsHelp}</p>
      {withDishes.length ? (
        <ul className="mt-3 grid gap-2">
          {withDishes.map((r) => (
            <li key={r.c.id}>
              <Link
                href={`/result/c-${r.c.id}`}
                className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-green/20 bg-white px-3 py-2 hover:border-terracotta/50 focus-visible:border-terracotta"
              >
                <Flag code={r.c.cc} className="w-9 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{name(r)}</span>
                  <span className="block whitespace-nowrap text-sm text-green/85">
                    {ratio(r.tasted, r.total, lang)} · {pct1(r.tasted, r.total, lang)}
                  </span>
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-terracotta px-3 py-1.5 text-sm font-bold text-cream">
                  {t.makeCountryAlbum} <span aria-hidden="true">›</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {without.length ? (
        <div className="mt-3">
          <h3 className="text-sm font-bold">{t.noCountryDishes}</h3>
          <ul className="mt-1 flex flex-wrap gap-2">
            {without.map((r) => (
              <li key={r.c.id}>
                <Link
                  href={`/make/c-${r.c.id}`}
                  aria-label={`${name(r)}: ${t.pickCountryDishes}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-green/20 bg-white px-3 text-sm font-bold hover:border-green/40"
                >
                  <Flag code={r.c.cc} className="w-6" />
                  {name(r)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

export function ResultView({ plateKey, date: dateIn }: { plateKey: string; date?: string }) {
  const plate = parsePlateKey(plateKey)!;
  const date = plate.kind === "occasion" && isIsoDate(dateIn) ? dateIn : today();
  const occasionDate = plate.kind === "occasion" ? date : undefined;
  const { lang, t } = useLang();
  const { ids: all, clear } = usePlate(plate, date);
  const [name, setName] = useDisplayName();
  const [link, setLink] = usePublished(storageKey(plate, date) + (plate.kind === "lifetime" ? ":" + plate.category.id : ""));
  const [panel, setPanel] = useState<"" | "export" | "share">("");
  const [confirm, setConfirm] = useState(false);

  const pool = useMemo(() => new Set(dishesForPlate(plate).map((d) => d.id)), [plate.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const ids = useMemo(() => (all ?? []).filter((id) => pool.has(id)), [all, pool]);
  const cardInput = useMemo(() => ({ plate, ids, lang, date: occasionDate, displayName: name }), [plate.key, ids, lang, occasionDate, name]); // eslint-disable-line react-hooks/exhaustive-deps
  const scene = useMemo(() => buildCard({ ...cardInput, size: "square" }), [cardInput]);
  const makeHref = `/make/${plate.key}${occasionDate && date !== today() ? `?d=${date}` : ""}`;

  const tasted = useMemo(() => new Set(all ?? []), [all]);
  const life = plate.kind === "lifetime" ? { cat: categoryCompletion(plate.category.id, tasted), subs: subcategoryCompletion(plate.category.id, tasted), overall: overallCompletion(tasted) } : null;
  const pass = plate.kind === "passport" ? { all: cuisineCompletion(tasted), rows: CUISINES.map((c) => ({ c, ...categoryCompletion(c.id, tasted) })) } : null;
  const title = life ? explorerTitle(life.cat.tasted, life.cat.total) : pass ? explorerTitle(pass.all.tasted, pass.all.total) : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <Header back={{ href: makeHref, label: t.back }} title={plateName(plate, lang)} />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-5">
        {all === null ? (
          <p className="py-20 text-center" aria-busy="true">
            …
          </p>
        ) : ids.length === 0 ? (
          <div className="mx-auto max-w-md rounded-3xl bg-white/70 p-6 text-center">
            <div className="mx-auto w-52">
              <PlateSvg scene={buildCard({ plate, ids: [], lang, size: "square" })} className="overflow-hidden rounded-2xl" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold">{t.emptyPlateTitle}</h1>
            <p className="mt-1 text-green/85">{t.emptyPlateBody}</p>
            <Link href={makeHref} className={`${btnPrimary} mt-4`}>
              {t.pickDishes}
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-[minmax(0,420px)_1fr]">
            <div>
              <h1 className="font-display text-2xl font-bold">{t.resultTitle}</h1>
              <label htmlFor="name" className="mt-3 block text-sm font-bold">
                {t.nameLabel2}
              </label>
              <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t.namePlaceholder} autoComplete="given-name" className="mt-1 h-12 w-full rounded-xl border-2 border-green/30 bg-white px-4" />
              <p className="mt-1 text-xs text-green/85">{t.nameHelp}</p>
              <PlateSvg scene={scene} className="mt-3 overflow-hidden rounded-3xl shadow-xl" />
              <div className="mt-4 grid gap-2">
                <button type="button" className={`${btnPrimary} w-full !bg-[#1877F2] hover:!bg-[#0f5fc7]`} onClick={() => setPanel("share")}>
                  {t.shareFb}
                </button>
                <button type="button" className={`${btnPrimary} w-full`} onClick={() => setPanel("export")}>
                  {t.download}
                </button>
                <Link href={makeHref} className={`${btnSecondary} w-full`}>
                  {t.editPlate}
                </Link>
              </div>
              {link ? (
                <button type="button" className={`${btnGhost} mt-1 w-full`} onClick={() => setPanel("share")}>
                  {t.publicLinks}
                </button>
              ) : null}
              {pass && pass.rows.length > 1 ? <CountryAlbums rows={pass.rows} /> : null}
              <p className="mt-3 rounded-xl bg-green/10 p-3 text-sm">{t.privateNote}</p>
            </div>

            <div className="space-y-5">
              <section className="rounded-3xl bg-white/70 p-4">
                <p className="font-display text-xl font-bold">{plateName(plate, lang)}</p>
                <p className="text-lg font-bold text-terracotta-deep">{dishCount(ids.length, lang)}</p>
                {occasionDate ? (
                  <p className="text-green/85">
                    {t.occasionOn}: {formatDate(occasionDate, lang)}
                  </p>
                ) : null}
              </section>

              {pass ? (
                <section className="rounded-3xl bg-white/70 p-4" aria-labelledby="comp">
                  <h2 id="comp" className="font-display text-xl font-bold">
                    {t.totalScore}
                  </h2>
                  <p className="mt-1 text-2xl font-bold">
                    {ratio(pass.all.tasted, pass.all.total, lang)} <span className="text-terracotta-deep">· {pct1(pass.all.tasted, pass.all.total, lang)}</span>
                  </p>
                  <Bar percent={pass.all.percent} />
                  {title ? (
                    <p className="mt-3">
                      <span className="text-sm font-bold text-brass-ink">{t.yourTitle}</span>
                      <br />
                      <span className="font-display text-2xl font-bold text-terracotta-deep">{title[lang]}</span>
                    </p>
                  ) : null}
                  <Link href="/rules" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                    {t.titleRulesLink}
                  </Link>
                  <h3 className="mt-2 text-sm font-bold">{t.byCountry}</h3>
                  <ul className="mt-1 space-y-2">
                    {pass.rows.map((r) => (
                      <li key={r.c.id}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 font-bold">
                            <Flag code={r.c.cc} className="w-8" />
                            {lang === "bn" ? r.c.sbn : r.c.sen}
                          </span>
                          <span className="font-bold">{ratio(r.tasted, r.total, lang)}</span>
                        </div>
                        <Bar percent={r.percent} />
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {life ? (
                <section className="rounded-3xl bg-white/70 p-4" aria-labelledby="comp">
                  <h2 id="comp" className="font-display text-xl font-bold">
                    {t.completion}
                  </h2>
                  <p className="mt-1 text-2xl font-bold">
                    {outOf(life.cat.tasted, life.cat.total, lang)} <span className="text-terracotta-deep">· {pct1(life.cat.tasted, life.cat.total, lang)}</span>
                  </p>
                  <Bar percent={life.cat.percent} />
                  {title ? (
                    <p className="mt-3">
                      <span className="text-sm font-bold text-brass-ink">{t.yourTitle}</span>
                      <br />
                      <span className="font-display text-2xl font-bold text-terracotta-deep">{title[lang]}</span>
                    </p>
                  ) : null}
                  <Link href="/rules" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                    {t.titleRulesLink}
                  </Link>
                  <h3 className="mt-2 text-sm font-bold">{t.bySubcategory}</h3>
                  <ul className="mt-1 space-y-2">
                    {life.subs.map((s) => (
                      <li key={s.sub.id}>
                        <div className="flex justify-between text-sm">
                          <span>{s.sub[lang]}</span>
                          <span>{outOf(s.tasted, s.total, lang)}</span>
                        </div>
                        <Bar percent={s.percent} />
                      </li>
                    ))}
                  </ul>
                  {CATEGORIES.length > 1 ? (
                    <div className="mt-4 border-t border-green/15 pt-3">
                      <h3 className="text-sm font-bold">{t.overall}</h3>
                      <p className="font-bold">
                        {outOf(life.overall.tasted, life.overall.total, lang)} · {pct1(life.overall.tasted, life.overall.total, lang)}
                      </p>
                      <p className="text-xs text-green/85">{t.overallNote}</p>
                    </div>
                  ) : null}
                </section>
              ) : null}

              <section className="rounded-3xl bg-white/70 p-4" aria-labelledby="list">
                <h2 id="list" className="font-display text-xl font-bold">
                  {t.fullList} · {dishCount(ids.length, lang)}
                </h2>
                <ol className="mt-2 grid gap-x-4 sm:grid-cols-2">
                  {ids.map((id) => {
                    const d = getDish(id)!;
                    return (
                      <li key={id} className="flex items-center gap-2 border-b border-green/10 py-1.5">
                        <img src={d.th} alt="" width={32} height={32} loading="lazy" className="h-8 w-8 shrink-0" />
                        <span>{d[lang]}</span>
                      </li>
                    );
                  })}
                </ol>
              </section>

              {confirm ? (
                <div role="alert" className="rounded-2xl border-2 border-terracotta/40 p-3">
                  <p>{t.resetConfirm}</p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      className={btnPrimary}
                      onClick={() => {
                        clear(isScored(plate) ? [...pool] : undefined);
                        setConfirm(false);
                      }}
                    >
                      {t.resetYes}
                    </button>
                    <button type="button" className={btnSecondary} onClick={() => setConfirm(false)}>
                      {t.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" className={btnGhost} onClick={() => setConfirm(true)}>
                  {t.reset}
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      <Modal open={panel === "export"} onClose={() => setPanel("")} label={t.exportTitle}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">{t.exportTitle}</h2>
          <CloseButton onClick={() => setPanel("")} label={t.close} />
        </div>
        <ExportPanel card={cardInput} />
      </Modal>
      <Modal open={panel === "share"} onClose={() => setPanel("")} label={t.shareFb}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">{t.shareFb}</h2>
          <CloseButton onClick={() => setPanel("")} label={t.close} />
        </div>
        <SharePanel plate={plate} ids={ids} date={occasionDate} name={name} link={link} onLink={setLink} />
      </Modal>
      <Footer />
    </div>
  );
}
