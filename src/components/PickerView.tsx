"use client";
import Link from "next/link";
import { memo, useCallback, useMemo, useState } from "react";
import { CUISINES, FAMILIAR_COUNT, SUBCATEGORIES, getDish, parsePlateKey, pickerOrder, type Dish, type PlateSpec } from "@/lib/catalog";
import { dishCount, formatDate, num, plateName } from "@/lib/i18n";
import { buildPlateOnly, isScored } from "@/lib/plate/scene";
import { Flag } from "./Flag";
import { searchDishes } from "@/lib/search";
import { isIsoDate, today, usePlate } from "@/lib/store";
import { useLang } from "./Lang";
import { PlateSvg } from "./PlateSvg";
import { CloseButton, Footer, Header, Modal, btnGhost, btnPrimary, btnSecondary } from "./Shell";

export function PickerView({ plateKey, date: dateIn }: { plateKey: string; date?: string }) {
  const plate = parsePlateKey(plateKey)!;
  const date = plate.kind === "occasion" && isIsoDate(dateIn) ? dateIn : today();
  const { lang, t } = useLang();
  const { ids, toggle, clear } = usePlate(plate, date);
  const [query, setQuery] = useState("");
  const [sub, setSub] = useState<string>("");
  const [cuisine, setCuisine] = useState<string>("");
  const [sheet, setSheet] = useState(false);
  const [announce, setAnnounce] = useState("");

  const ordered = useMemo(() => pickerOrder(plate), [plate.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const poolIds = useMemo(() => new Set(ordered.map((d) => d.id)), [ordered]);
  // For lifetime plates the saved set covers every category; this plate shows only its own dishes.
  const mine = useMemo(() => (ids ?? []).filter((id) => poolIds.has(id)), [ids, poolIds]);
  const selected = useMemo(() => new Set(mine), [mine]);
  // the "Foods I have eaten" plate can be narrowed to one country once there is more than one
  const cuisines = plate.kind === "passport" && CUISINES.length > 1 ? CUISINES : [];
  const inCuisine = useMemo(() => (cuisine ? ordered.filter((d) => d.cats.includes(cuisine)) : ordered), [ordered, cuisine]);
  const subs = useMemo(() => SUBCATEGORIES.filter((s) => inCuisine.some((d) => d.sub === s.id)), [inCuisine]);

  const filtered = useMemo(() => {
    const bySub = sub ? inCuisine.filter((d) => d.sub === sub) : inCuisine;
    return searchDishes(bySub, query);
  }, [inCuisine, sub, query]);
  const browsing = !query.trim() && !sub && !cuisine;
  const familiar = browsing ? filtered.slice(0, FAMILIAR_COUNT) : [];
  const rest = browsing ? filtered.slice(FAMILIAR_COUNT) : filtered;

  const onToggle = useCallback(
    (d: Dish) => {
      const was = selected.has(d.id);
      toggle(d.id);
      const n = mine.length + (was ? -1 : 1);
      setAnnounce(`${d[lang]} ${was ? t.removed : t.added}. ${t.total} ${dishCount(n, lang)}.`);
    },
    [selected, toggle, mine.length, lang, t]
  );

  const resultHref = `/result/${plate.key}${plate.kind === "occasion" && date !== today() ? `?d=${date}` : ""}`;
  const scene = useMemo(() => buildPlateOnly(plate, mine, lang), [plate.key, mine, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const panel = (
    <PlatePanel plate={plate} ids={mine} scene={scene} resultHref={resultHref} onRemove={(id) => onToggle(getDish(id)!)} onReset={() => clear(isScored(plate) ? [...poolIds] : undefined)} />
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <Header back={{ href: "/plates", label: t.back }} title={plateName(plate, lang)} />
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-6 px-3 lg:px-4">
        <main id="main" className="min-w-0 flex-1 pb-28 lg:pb-8">
          <div className="sticky top-14 z-10 -mx-3 bg-cream/95 px-3 pb-2 pt-3 backdrop-blur">
            {isScored(plate) ? <p className="mb-2 text-sm text-green/85">{t.tastedHint}</p> : null}
            {plate.kind === "occasion" ? <p className="mb-2 text-sm text-green/85">{formatDate(date, lang)}</p> : null}
            <div className="relative">
              <label htmlFor="q" className="sr-only">
                {t.searchLabel}
              </label>
              <input
                id="q"
                type="search"
                inputMode="search"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="h-12 w-full rounded-full border-2 border-green/30 bg-white px-5 pr-12 text-base placeholder:text-green/80 focus:border-green"
              />
              {query ? (
                <button type="button" onClick={() => setQuery("")} aria-label={t.clearSearch} className="absolute right-1 top-0.5 grid h-11 w-11 place-items-center rounded-full text-xl">
                  <span aria-hidden="true">×</span>
                </button>
              ) : null}
            </div>
            {cuisines.length ? (
              <div role="group" aria-label={t.cuisineFilter} className="no-scrollbar -mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-1">
                {[{ id: "", cc: "", sbn: t.all, sen: t.all }, ...cuisines].map((c) => (
                  <button
                    key={c.id || "all"}
                    type="button"
                    aria-pressed={cuisine === c.id}
                    onClick={() => {
                      setCuisine(c.id);
                      setSub("");
                    }}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-sm font-bold ${cuisine === c.id ? "border-terracotta bg-terracotta text-white" : "border-terracotta/30 bg-white text-green"}`}
                  >
                    <Flag code={c.cc} className="w-6" />
                    {lang === "bn" ? c.sbn : c.sen}
                  </button>
                ))}
              </div>
            ) : null}
            <div role="group" aria-label={t.allDishes} className="no-scrollbar -mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-1">
              {[{ id: "", bn: t.all, en: t.all }, ...subs].map((s) => (
                <button
                  key={s.id || "all"}
                  type="button"
                  aria-pressed={sub === s.id}
                  onClick={() => setSub(s.id)}
                  className={`min-h-11 shrink-0 rounded-full border-2 px-4 text-sm font-bold ${sub === s.id ? "border-green bg-green text-cream" : "border-green/25 bg-white text-green"}`}
                >
                  {s[lang]}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="mx-auto mt-10 max-w-sm rounded-3xl bg-white/70 p-6 text-center">
              <EmptyBowl />
              <h2 className="mt-3 font-display text-xl font-bold">{t.noResultsTitle}</h2>
              {query ? <p className="mt-1 break-words font-bold text-terracotta-deep">“{query}”</p> : null}
              <p className="mt-2 text-green/85">{t.noResultsBody}</p>
              <button
                type="button"
                className={`${btnPrimary} mt-4`}
                onClick={() => {
                  setQuery("");
                  setSub("");
                  setCuisine("");
                }}
              >
                {t.noResultsBack}
              </button>
            </div>
          ) : (
            <>
              {familiar.length ? <DishGrid title={t.familiar} dishes={familiar} selected={selected} onToggle={onToggle} eager /> : null}
              <DishGrid title={browsing ? t.allDishes : `${t.results} · ${num(filtered.length, lang)}`} dishes={rest} selected={selected} onToggle={onToggle} />
            </>
          )}
        </main>

        {/* Desktop: the live plate stays pinned beside the grid */}
        <aside aria-label={t.yourPlate} className="sticky top-20 hidden h-[calc(100dvh-6rem)] w-[340px] shrink-0 overflow-y-auto rounded-3xl bg-white/70 p-4 shadow-md lg:block">
          {panel}
        </aside>
      </div>

      {/* Mobile: persistent bar with a tiny live plate; opens the bottom sheet */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-green/15 bg-cream/95 px-3 py-2 backdrop-blur lg:hidden" style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}>
        <button type="button" onClick={() => setSheet(true)} className={`${btnPrimary} w-full justify-between !px-3`}>
          <span className="flex items-center gap-2">
            <span className="block h-10 w-10 rounded-full bg-cream/20">
              <PlateSvg scene={scene} label="" />
            </span>
            <span>{t.viewPlate}</span>
          </span>
          <span className="rounded-full bg-white px-3 py-1 text-sm text-terracotta-deep">{dishCount(mine.length, lang)}</span>
        </button>
      </div>
      <Modal open={sheet} onClose={() => setSheet(false)} label={t.yourPlate} variant="sheet">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">{t.yourPlate}</h2>
          <CloseButton onClick={() => setSheet(false)} label={t.close} />
        </div>
        {panel}
      </Modal>
      <div className="hidden lg:block">
        <Footer />
      </div>
    </div>
  );
}

function EmptyBowl() {
  return (
    <svg viewBox="0 0 120 120" className="mx-auto h-24 w-24" aria-hidden="true">
      <circle cx="60" cy="60" r="54" fill="#C69C5D" />
      <circle cx="60" cy="60" r="46" fill="#E2C285" />
      <circle cx="60" cy="60" r="38" fill="none" stroke="#8A6426" strokeWidth="2" strokeDasharray="4 5" />
      <text x="60" y="72" textAnchor="middle" fontSize="36" fontWeight="700" fill="#8A6426">
        ?
      </text>
    </svg>
  );
}

const DishGrid = memo(function DishGrid({ title, dishes, selected, onToggle, eager }: { title: string; dishes: Dish[]; selected: Set<string>; onToggle: (d: Dish) => void; eager?: boolean }) {
  if (!dishes.length) return null;
  return (
    <section className="mt-4">
      <h2 className="mb-2 font-display text-lg font-bold">{title}</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {dishes.map((d, i) => (
          <li key={d.id}>
            <DishCard dish={d} on={selected.has(d.id)} onToggle={onToggle} eager={eager && i < 4} />
          </li>
        ))}
      </ul>
    </section>
  );
});

const DishCard = memo(function DishCard({ dish, on, onToggle, eager }: { dish: Dish; on: boolean; onToggle: (d: Dish) => void; eager?: boolean }) {
  const { lang, t } = useLang();
  const other = lang === "bn" ? dish.en : dish.bn;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onToggle(dish)}
      className={`relative flex w-full flex-col items-center rounded-2xl border-2 p-2 text-center transition-colors ${on ? "border-terracotta bg-terracotta/10" : "border-transparent bg-white/70 hover:border-green/30"}`}
    >
      {/* The name is plain text, so it is readable before the picture arrives */}
      <span className="aspect-square w-full max-w-36 rounded-full bg-cream-deep">
        <img src={dish.th} alt="" width={200} height={200} loading={eager ? "eager" : "lazy"} decoding="async" className="h-full w-full rounded-full object-cover" />
      </span>
      <span className="mt-1 block min-h-[2.6em] font-bold leading-tight">{dish[lang]}</span>
      <span className="sr-only">, {on ? t.selected : t.notSelected}, </span>
      <span className="block text-xs text-green/85" lang={lang === "bn" ? "en" : "bn"}>
        {other}
      </span>
      <span aria-hidden="true" className={`absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border-2 text-lg font-bold ${on ? "border-terracotta bg-terracotta text-white" : "border-green/30 bg-white/90 text-transparent"}`}>
        ✓
      </span>
    </button>
  );
});

function PlatePanel({ plate, ids, scene, resultHref, onRemove, onReset }: { plate: PlateSpec; ids: string[]; scene: ReturnType<typeof buildPlateOnly>; resultHref: string; onRemove: (id: string) => void; onReset: () => void }) {
  const { lang, t } = useLang();
  const [confirm, setConfirm] = useState(false);
  return (
    <div>
      <div className="mx-auto w-56 max-w-full">
        <PlateSvg scene={scene} />
      </div>
      <p className="mt-2 text-center font-bold" aria-live="off">
        {plateName(plate, lang)} · {dishCount(ids.length, lang)}
      </p>
      {ids.length === 0 ? (
        <div className="mt-3 rounded-2xl bg-cream-deep/70 p-4 text-center">
          <p className="font-display text-lg font-bold">{t.emptyPlateTitle}</p>
          <p className="mt-1 text-green/85">{t.emptyPlateBody}</p>
        </div>
      ) : (
        <>
          <Link href={resultHref} className={`${btnPrimary} mt-3 w-full`}>
            {t.seeResult}
          </Link>
          <ul className="mt-3 divide-y divide-green/10">
            {ids.map((id) => {
              const d = getDish(id)!;
              return (
                <li key={id} className="flex items-center gap-2 py-1">
                  <img src={d.th} alt="" width={36} height={36} loading="lazy" className="h-9 w-9 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{d[lang]}</span>
                  <button type="button" onClick={() => onRemove(id)} aria-label={`${d[lang]}: ${t.remove}`} className="grid h-11 min-w-11 place-items-center rounded-full px-2 text-sm font-bold text-terracotta-deep hover:bg-terracotta/10">
                    {t.remove}
                  </button>
                </li>
              );
            })}
          </ul>
          {confirm ? (
            <div role="alert" className="mt-3 rounded-2xl border-2 border-terracotta/40 p-3">
              <p>{t.resetConfirm}</p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  className={btnPrimary}
                  onClick={() => {
                    onReset();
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
            <button type="button" className={`${btnGhost} mt-2 w-full`} onClick={() => setConfirm(true)}>
              {t.reset}
            </button>
          )}
        </>
      )}
    </div>
  );
}
