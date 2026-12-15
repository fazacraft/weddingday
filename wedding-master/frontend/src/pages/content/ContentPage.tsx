import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { SiteFooter, SiteHeader } from "../../platform/SiteChrome";
import { PButton, PLink, Spinner } from "../../platform/ui";
import { Blocks, Breadcrumbs, CopyButton, formatUzDate } from "./blocks";
import type { ArticleCard, ContentPageData } from "./types";
import { normalizePath, useContentPage } from "./useContentPage";

/*
 * Ma'lumot sahifalari: /matnlar, /maqolalar, /maqolalar/:slug, /shartlar,
 * /maxfiylik, /hamkorlik. Matn backend/src/content/ dan keladi — bu yerda
 * faqat ko'rinish.
 */

export function ContentPage() {
  const { pathname } = useLocation();
  const path = normalizePath(pathname);
  // Boshqa ma'lumot sahifasiga o'tilganda holat yangidan boshlansin
  return <ContentView key={path} path={path} />;
}

function ContentView({ path }: { path: string }) {
  const { hash } = useLocation();
  const { state, retry } = useContentPage(path);
  const page = state.status === "ready" ? state.page : null;

  useEffect(() => {
    if (!page) return;
    document.title = page.title;
    // Sahifa tayyor bo'lgach: #bo'lim berilgan bo'lsa o'shanga, aks holda tepaga
    const id = decodeURIComponent(hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
    // Faqat sahifa tayyor bo'lganda: keyingi #bo'lim bosishlarini brauzer o'zi aylantiradi
  }, [page]);

  return (
    <div className="min-h-screen bg-ivory">
      <SiteHeader />
      {state.status === "loading" ? (
        <main className="flex justify-center py-32 text-ink/40">
          <Spinner className="h-6 w-6" />
        </main>
      ) : state.status === "notfound" ? (
        <NotFound />
      ) : state.status === "error" ? (
        <main className="mx-auto max-w-[42rem] px-4 py-24 text-center sm:px-6">
          <p className="text-ink/60">{state.message}</p>
          <PButton variant="secondary" className="mt-5" onClick={retry}>
            Qayta urinish
          </PButton>
        </main>
      ) : (
        <PageView page={state.page} />
      )}
      <SiteFooter />
    </div>
  );
}

function PageView({ page }: { page: ContentPageData }) {
  switch (page.kind) {
    case "samples":
      return (
        <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
          <div className="max-w-[42rem]">
            <PageIntro page={page} />
          </div>
          <nav aria-label="Marosimlar" className="mt-8 flex flex-wrap gap-2">
            {page.sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="inline-flex h-9 items-center rounded-full border border-ink/15 bg-white px-4 text-[13px] font-semibold text-ink/70 transition-colors hover:border-ink/40 hover:text-ink"
              >
                {s.title}
              </a>
            ))}
          </nav>

          {page.sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-20 pt-14">
              <h2 className="font-display text-[32px] font-semibold leading-tight text-ink sm:text-4xl">{s.title}</h2>
              <p className="mt-2 max-w-[42rem] text-[15px] leading-relaxed text-ink/60">{s.intro}</p>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {s.samples.map((sample) => (
                  <figure key={sample.tone} className="flex flex-col rounded-3xl border border-ink/10 bg-white p-6">
                    <figcaption className="text-sm font-semibold text-rose">{sample.tone}</figcaption>
                    <blockquote className="mt-3 flex-1 text-base leading-[1.7] text-ink/80">{sample.text}</blockquote>
                    <div className="mt-5">
                      <CopyButton text={sample.text} />
                    </div>
                  </figure>
                ))}
              </div>
            </section>
          ))}

          <div className="mt-6 max-w-[42rem]">
            <Blocks blocks={page.blocks} />
          </div>
        </main>
      );

    case "articles":
      return (
        <main className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
          <PageIntro page={page} />
          <ArticleList items={page.articles} className="mt-10" />
        </main>
      );

    case "article":
      return (
        <main className="mx-auto max-w-[42rem] px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
          <article>
            <PageIntro page={page} meta={`${formatUzDate(page.published)} · ${page.readMinutes} daqiqa o'qish`} />
            <Blocks blocks={page.blocks} />
          </article>
          {page.related.length > 0 && (
            <section className="mt-16">
              <h2 className="font-display text-3xl font-semibold text-ink">Boshqa maqolalar</h2>
              <ArticleList items={page.related} className="mt-4" compact />
            </section>
          )}
        </main>
      );

    case "doc":
      return (
        <main className="mx-auto max-w-[42rem] px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
          <PageIntro page={page} meta={page.updated ? `Oxirgi o'zgarish: ${formatUzDate(page.updated)}` : undefined} />
          <Blocks blocks={page.blocks} />
        </main>
      );
  }
}

function PageIntro({ page, meta }: { page: ContentPageData; meta?: string }) {
  return (
    <header>
      <Breadcrumbs crumbs={page.breadcrumbs} />
      <h1 className="mt-5 font-display text-[40px] font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">
        {page.h1}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink/60">{page.lead}</p>
      {meta && <p className="mt-4 text-sm text-ink/45">{meta}</p>}
    </header>
  );
}

function ArticleList({ items, className = "", compact = false }: { items: ArticleCard[]; className?: string; compact?: boolean }) {
  // Ro'yxat sahifasida h1 ostida — h2; maqola ostidagi "Boshqa maqolalar"da — h3
  const Heading = compact ? "h3" : "h2";
  return (
    <ul className={`divide-y divide-ink/10 border-y border-ink/10 ${className}`}>
      {items.map((a) => (
        <li key={a.slug}>
          <Link to={a.path} className={`group block ${compact ? "py-5" : "py-7"}`}>
            <Heading
              className={`font-display font-semibold leading-tight text-ink transition-colors group-hover:text-rose ${
                compact ? "text-2xl" : "text-[28px] sm:text-[32px]"
              }`}
            >
              {a.title}
            </Heading>
            {!compact && <p className="mt-2 text-[15px] leading-relaxed text-ink/60">{a.description}</p>}
            <p className={`text-sm text-ink/40 ${compact ? "mt-1" : "mt-3"}`}>{a.readMinutes} daqiqa o'qish</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function NotFound() {
  return (
    <main className="mx-auto max-w-[42rem] px-4 py-24 text-center sm:px-6">
      <h1 className="font-display text-4xl font-semibold text-ink">Sahifa topilmadi</h1>
      <p className="mt-3 text-ink/60">Havola eskirgan yoki xato yozilgan bo'lishi mumkin.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <PLink to="/maqolalar" variant="secondary">
          Maqolalar
        </PLink>
        <PLink to="/">Bosh sahifa</PLink>
      </div>
    </main>
  );
}
