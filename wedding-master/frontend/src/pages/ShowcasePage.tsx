import { SiteFooter, SiteHeader } from "../platform/SiteChrome";
import { ShowcaseGrid, useShowcase } from "../platform/Showcase";
import { PButton, PLink, Spinner } from "../platform/ui";

/** /namunalar — admin tanlagan barcha tayyor taklifnomalar. */
export function ShowcasePage() {
  const { items, loaded, loading, hasMore, loadMore } = useShowcase(24);

  return (
    <div className="min-h-screen bg-ivory">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">Beluga arts</h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink/65">
          Juftliklar biz bilan yaratgan haqiqiy taklifnomalar. Istalganini oching: mehmonlar uni aynan shunday ko'radi.
        </p>

        <div className="mt-10">
          {!loaded ? (
            <div className="flex justify-center py-16 text-ink/40"><Spinner className="h-6 w-6" /></div>
          ) : items.length === 0 ? (
            <div className="rounded-3xl border border-ink/10 bg-white px-6 py-16 text-center">
              <p className="text-sm text-ink/55">Hozircha namunalar yo'q. Shablonlarni ko'rib chiqing.</p>
              <PLink to="/#shablonlar" className="mt-5" size="sm">Shablonlar →</PLink>
            </div>
          ) : (
            <ShowcaseGrid items={items} />
          )}
        </div>

        {hasMore && (
          <div className="mt-10 flex justify-center">
            <PButton variant="secondary" loading={loading} onClick={loadMore}>
              Yana ko'rsatish
            </PButton>
          </div>
        )}

        <div className="mt-16 flex flex-col justify-between gap-6 border-t border-ink/15 pt-10 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">O'zingiznikini yarating</h2>
            <p className="mt-2 max-w-md text-[15px] text-ink/65">Shablonni tanlang, ma'lumotlarni kiriting va havolani mehmonlarga yuboring.</p>
          </div>
          <PLink to="/yaratish" size="lg" className="shrink-0">Taklifnoma yaratish</PLink>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
