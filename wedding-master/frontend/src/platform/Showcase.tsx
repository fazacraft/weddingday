import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { api, mediaUrl, PHOTO_WIDTHS } from "../lib/api";
import { TEMPLATES, TEMPLATE_LIST, isTemplateKey } from "../templates/registry";
import { TemplateThumb } from "./TemplateThumb";

/** Admin "namuna" qilib belgilagan, nashrdagi taklifnoma (GET /api/showcase). */
export interface ShowcaseItem {
  slug: string;
  template: string;
  groomName: string;
  brideName: string;
  eventTitle: string;
  date: string;
  venueName: string;
  photo: string;
}

interface ShowcasePage {
  total: number;
  page: number;
  pageSize: number;
  items: ShowcaseItem[];
}

/** "Yana ko'rsatish" bilan sahifalab yuklash. loaded=false — birinchi sahifa hali kelmagan. */
export function useShowcase(pageSize: number) {
  const [items, setItems] = useState<ShowcaseItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (nextPage: number) => {
      setLoading(true);
      try {
        const data = await api<ShowcasePage>(`/showcase?page=${nextPage}&limit=${pageSize}`, { token: "" });
        setItems((prev) => (nextPage === 1 ? data.items : [...prev, ...data.items]));
        setTotal(data.total);
        setPage(nextPage);
      } catch {
        /* Ko'rgazma ixtiyoriy — xato bo'lsa bo'lim ko'rsatilmaydi */
      } finally {
        setLoading(false);
        setLoaded(true);
      }
    },
    [pageSize]
  );

  useEffect(() => {
    void load(1);
  }, [load]);

  return { items, total, loaded, loading, hasMore: items.length < total, loadMore: () => void load(page + 1) };
}

const THUMB_WIDTH = 300;
const THUMB_HEIGHT = 400;

/**
 * Shablon miniatyurasi kattaroq kartochka uchun chizilgan (shrift va o'lchamlar
 * px'da). Tor kartochkada (telefonda 2 ustun) siqilib, matnlar ustma-ust tushadi —
 * shuning uchun doim 300×400 da chizib, kartochka kengligiga proporsional kichraytiramiz.
 */
function ScaledThumb({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("ResizeObserver" in window)) return;
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / THUMB_WIDTH));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <div className="origin-top-left" style={{ width: THUMB_WIDTH, height: THUMB_HEIGHT, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}

/** "2026-12-19" → "19.12.2026" */
function shortDate(date: string): string {
  return date ? date.split("-").reverse().join(".") : "";
}

export function ShowcaseCard({
  item,
  eager = false,
  clone = false,
}: {
  item: ShowcaseItem;
  /** Birinchi ekranda — rasm darhol yuklansin */
  eager?: boolean;
  /** Karuseldagi takror nusxa — klaviatura bilan o'tilmaydi */
  clone?: boolean;
}) {
  const template = isTemplateKey(item.template) ? TEMPLATES[item.template] : null;
  return (
    <Link
      // ?namuna — ko'rgazmadan ochilganda ochilishlar sanalmaydi va tilak/javob saqlanmaydi
      to={`/${item.slug}?namuna=1`}
      target="_blank"
      rel="noopener"
      tabIndex={clone ? -1 : undefined}
      className="group block overflow-hidden rounded-2xl border border-ink/10 bg-white transition-shadow hover:shadow-[0_24px_50px_-30px_rgba(31,26,23,0.5)]"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-sand">
        {item.photo ? (
          <img
            src={mediaUrl(item.photo, PHOTO_WIDTHS.thumb)}
            alt={`${item.groomName} va ${item.brideName}`}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : template ? (
          <ScaledThumb>
            <TemplateThumb
              template={template.key}
              groom={item.groomName}
              bride={item.brideName}
              date={shortDate(item.date)}
              className="h-full w-full"
            />
          </ScaledThumb>
        ) : null}
        {template && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink/70 backdrop-blur">
            {template.name}
          </span>
        )}
      </div>
      <div className="p-4 sm:p-5">
        <p className="line-clamp-2 font-display text-lg font-semibold leading-tight text-ink sm:text-2xl">
          {item.groomName} <span className="text-rose">&</span> {item.brideName}
        </p>
        <p className="mt-0.5 truncate text-xs text-ink/50">
          {item.eventTitle}
          {item.date && ` · ${shortDate(item.date)}`}
        </p>
        <p className="mt-3 text-xs font-semibold text-rose">Ochib ko'rish ↗</p>
      </div>
    </Link>
  );
}

export function ShowcaseGrid({ items }: { items: ShowcaseItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
      {items.map((item) => (
        <ShowcaseCard key={item.slug} item={item} />
      ))}
    </div>
  );
}

/** Kartochkalar sekundiga necha piksel suriladi */
const CAROUSEL_SPEED = 36;
/** Barmoq olingach, karusel qancha vaqtdan keyin yana yura boshlaydi */
const TOUCH_RESUME_MS = 2500;
/** Bir to'plamda kamida shuncha kartochka — juda keng ekranda ham oxiri ko'rinmasin */
const MIN_CARDS_IN_SET = 12;

const CAROUSEL_CARD = "w-[270px] shrink-0 sm:w-[300px] lg:w-[320px]";
const CAROUSEL_ROW = "flex gap-4 px-4 pb-8 pt-2 sm:gap-5 sm:px-6";

/**
 * Sahifa ochilishi bilan ko'rinadigan, ekran kengligidagi namunalar karuseli:
 * kartochkalar to'xtovsiz sekin suriladi va cheksiz aylanadi (bir xil to'plam ikki marta chiziladi,
 * birinchisi tugaganda sezdirmay boshiga qaytadi). Sichqoncha ustida yoki barmoq
 * tekkanda to'xtaydi, barmoq yoki trackpad bilan surish ham mumkin.
 */
export function ShowcaseMarquee({ items }: { items: ShowcaseItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const secondSetRef = useRef<HTMLDivElement>(null);
  // Sichqoncha, barmoq va klaviatura fokusi bir-biridan mustaqil to'xtatadi
  const holdsRef = useRef({ hover: false, touch: false, focus: false });
  const resumeTimer = useRef<number>();
  const count = items.length;
  const moving = count > 1;

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !moving) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let position = track.scrollLeft;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const first = track.firstElementChild as HTMLElement | null;
      const setWidth = first && secondSetRef.current ? secondSetRef.current.offsetLeft - first.offsetLeft : 0;
      // Uzilishdan keyin (boshqa tab) sakrab ketmasin
      const elapsed = Math.min(now - last, 100);
      last = now;
      // To'xtaganda foydalanuvchi surgan joyni kuzatib boramiz
      const { hover, touch, focus } = holdsRef.current;
      if (hover || touch || focus || still) position = track.scrollLeft;
      else position += (elapsed / 1000) * CAROUSEL_SPEED;
      if (setWidth > 0 && position >= setWidth) position -= setWidth;
      if (position !== track.scrollLeft) track.scrollLeft = position;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [moving]);

  useEffect(() => () => window.clearTimeout(resumeTimer.current), []);

  const set = moving ? Array.from({ length: Math.ceil(MIN_CARDS_IN_SET / count) }).flatMap(() => items) : items;

  return (
    <div
      ref={trackRef}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") holdsRef.current.hover = true;
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") holdsRef.current.hover = false;
      }}
      onTouchStart={() => {
        window.clearTimeout(resumeTimer.current);
        holdsRef.current.touch = true;
      }}
      onTouchEnd={() => {
        // Barmoq olingach ham kartochka inersiya bilan biroz suriladi
        resumeTimer.current = window.setTimeout(() => {
          holdsRef.current.touch = false;
        }, TOUCH_RESUME_MS);
      }}
      onFocusCapture={(e) => {
        holdsRef.current.focus = e.target.matches(":focus-visible");
      }}
      onBlurCapture={() => {
        holdsRef.current.focus = false;
      }}
      className={`${CAROUSEL_ROW} overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
    >
      {set.map((item, i) => (
        <div key={`${item.slug}-${i}`} className={CAROUSEL_CARD} aria-hidden={i >= count || undefined}>
          <ShowcaseCard item={item} eager clone={i >= count} />
        </div>
      ))}
      {moving &&
        set.map((item, i) => (
          <div key={`${item.slug}-copy-${i}`} ref={i === 0 ? secondSetRef : undefined} className={CAROUSEL_CARD} aria-hidden="true">
            <ShowcaseCard item={item} eager clone />
          </div>
        ))}
    </div>
  );
}

/**
 * Karusel joyini band qilib turadi (matn sakramasin): namunalar kelguncha bo'sh
 * kartochkalar, umuman yo'q bo'lsa — shablon namunalari.
 */
export function ShowcaseMarqueePlaceholder({ loading }: { loading: boolean }) {
  return (
    <div className={`${CAROUSEL_ROW} overflow-hidden lg:justify-center`}>
      {TEMPLATE_LIST.map((tpl) => (
        <div key={tpl.key} className={CAROUSEL_CARD}>
          <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
            <div className={`relative aspect-[3/4] overflow-hidden bg-sand ${loading ? "animate-pulse" : ""}`}>
              {!loading && (
                <ScaledThumb>
                  <TemplateThumb template={tpl.key} className="h-full w-full" />
                </ScaledThumb>
              )}
            </div>
            <div className="p-4 sm:p-5">
              <p className="font-display text-lg font-semibold leading-tight text-ink sm:text-2xl">{loading ? "\u00a0" : tpl.name}</p>
              <p className="mt-0.5 truncate text-xs text-ink/50">{loading ? "\u00a0" : tpl.tagline}</p>
              <p className="mt-3 text-xs font-semibold text-rose">{"\u00a0"}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
