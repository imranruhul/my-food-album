"use client";
import { useLang } from "./Lang";
import { Footer, Header, ProfileCard } from "./Shell";

/** The maker's profile as a page of its own, for links from pages that carry no JavaScript. */
export function AboutView() {
  const { t } = useLang();
  return (
    <div className="flex min-h-dvh flex-col">
      <Header back={{ href: "/", label: t.back }} />
      <main id="main" className="mx-auto w-full max-w-xl flex-1 px-4 py-8">
        <h1 className="mb-4 text-center font-display text-3xl font-bold">{t.profileTitle}</h1>
        <div className="rounded-3xl bg-white/70 p-6">
          <ProfileCard />
        </div>
      </main>
      <Footer />
    </div>
  );
}
