"use client";
import Link from "next/link";
import { CUISINES } from "@/lib/catalog";
import { num, pct } from "@/lib/i18n";
import { TITLE_RULES } from "@/lib/score";
import { useLang } from "./Lang";
import { Footer, Header, btnPrimary } from "./Shell";

export function RulesView() {
  const { lang, t } = useLang();
  const rows = [...TITLE_RULES].reverse();
  return (
    <div className="flex min-h-dvh flex-col">
      <Header back={{ href: "/", label: t.back }} />
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <h1 className="font-display text-3xl font-bold">{t.rulesTitle}</h1>
        <p className="mt-3">{t.rulesIntro}</p>
        <ul className="ml-5 mt-3 list-disc space-y-2">
          <li>{t.rulesPercent}</li>
          <li>{t.rulesDedupe}</li>
          {CUISINES.length > 1 ? <li>{t.rulesCountries}</li> : null}
          <li>{t.rulesChange}</li>
          <li>{t.rulesFav}</li>
        </ul>
        <h2 className="mt-6 font-display text-xl font-bold">{t.rulesTable}</h2>
        <table className="mt-2 w-full overflow-hidden rounded-2xl bg-white/70 text-left">
          <tbody>
            {rows.map((r, i) => {
              const next = rows[i + 1];
              const from = r.min === 0 ? `${num(1, lang)}${lang === "bn" ? "টি পদ" : " dish"}` : pct(r.min, lang);
              const to = next ? pct(next.min - 1, lang) : pct(100, lang);
              return (
                <tr key={r.id} className="border-b border-green/10 last:border-0">
                  <th scope="row" className="px-4 py-3 font-display text-lg font-bold text-terracotta-deep">
                    {r[lang]}
                  </th>
                  <td className="px-4 py-3">
                    {r.min === 0 ? (lang === "bn" ? `${from} ${t.rulesFrom} ${to}` : `${t.rulesFrom} ${from} to ${to}`) : `${from} – ${to}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-2 text-sm text-green/85">{t.rulesNone}</p>
        <h2 className="mt-6 font-display text-xl font-bold">{t.privacyTitle}</h2>
        <p className="mt-2">{t.privacyBody}</p>
        <Link href="/plates" className={`${btnPrimary} mt-6`}>
          {t.cta}
        </Link>
      </main>
      <Footer />
    </div>
  );
}

export function NotFoundView() {
  const { t } = useLang();
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main id="main" className="mx-auto grid w-full max-w-md flex-1 place-items-center px-4 py-10 text-center">
        <div>
          <h1 className="font-display text-3xl font-bold">{t.notFoundTitle}</h1>
          <p className="mt-2 text-green/85">{t.notFoundBody}</p>
          <Link href="/plates" className={`${btnPrimary} mt-5`}>
            {t.cta}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
