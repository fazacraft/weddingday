import { Fragment, useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useCountdown } from "../shared/calendar";

/*
 * "Yasmin" shablonining jonli qismlari: sahifalarga bo'lingan scroll,
 * aeroport tablosidek varaqlanadigan sanoq va dastur plastinkasi (sahifa
 * aylantirilgan sari igna treklar bo'ylab ichkariga yuradi).
 */

/**
 * Har `.yr-page` — alohida to'liq ekranli sahifa. Scroll sahifa boshiga
 * yopishadi (scroll-snap), ekranga kirgan sahifaga `.is-on` qo'shiladi va
 * uning kirish animatsiyasi boshlanadi. Sahifa ekrandan butunlay chiqsa
 * `.is-on` olinadi — qaytib kelinganda animatsiya qaytadan o'ynaydi.
 *
 * React holati ishlatilmaydi: sahifa almashganda butun shablon qayta
 * chizilmasin (aynan o'tish paytida qotish bo'lardi). Hisoblagich (`hudRef`)
 * DOM orqali to'g'ridan-to'g'ri yangilanadi.
 */
export function usePages(rootRef: RefObject<HTMLElement>, hudRef: RefObject<HTMLElement>, enabled: boolean, deps: unknown[]) {
  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) return;
    const html = document.documentElement;
    html.classList.add("yr-snap");
    const pages = Array.from(root.querySelectorAll<HTMLElement>(".yr-page"));
    const pad = (n: number) => String(n).padStart(2, "0");

    const showPage = (i: number) => {
      const hud = hudRef.current;
      if (!hud) return;
      hud.classList.toggle("is-shown", i > 0 && pages.length > 1);
      const [cur, track, total] = Array.from(hud.children) as HTMLElement[];
      cur.textContent = pad(i + 1);
      total.textContent = pad(pages.length);
      (track.firstElementChild as HTMLElement).style.transform = `scaleX(${(i + 1) / pages.length})`;
    };
    showPage(0);

    const vh = () => window.innerHeight || 1;
    const onOff = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (!e.isIntersecting) el.classList.remove("is-on");
          // Uzun sahifalar uchun ham: ekranning kamida 35% qismini egallasa
          else if (e.intersectionRect.height / vh() >= 0.35 || e.intersectionRatio > 0.6) el.classList.add("is-on");
        }
      },
      { threshold: [0, 0.2, 0.35, 0.5, 0.6, 1] }
    );
    const center = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) showPage(pages.indexOf(e.target as HTMLElement));
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );
    pages.forEach((el) => {
      onOff.observe(el);
      center.observe(el);
    });

    // Keyingi sahifalardagi rasmlar oldindan yuklanib dekod qilinsin — sahifaga
    // yetganda yuklanish/dekod o'tishni qotirmasin
    const idle = window.setTimeout(() => {
      root.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
        img.loading = "eager";
        img.decode?.().catch(() => {});
      });
    }, 1500);

    return () => {
      window.clearTimeout(idle);
      onOff.disconnect();
      center.disconnect();
      html.classList.remove("yr-snap");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
}

/** Element ekranga yaxshi kirganda true, butunlay chiqqanda false. */
function useInView(ref: RefObject<HTMLElement>) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) setInView(false);
        else if (e.intersectionRatio >= 0.6) setInView(true);
      },
      { threshold: [0, 0.6] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * Raqamlar slot-mashinadek aylanib, chapdan o'ngga birin-ketin o'z joyiga
 * tushadi (masalan, to'yona karta raqami). Faqat raqamlar aylanadi.
 */
export function ScrambleText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref);
  const [shown, setShown] = useState(text);
  useEffect(() => {
    setShown(text);
    if (!inView || reducedMotion()) return;
    const start = performance.now();
    const digits = text.replace(/\D/g, "").length || 1;
    const SETTLE_MS = 1100;
    let raf = 0;
    const tick = (now: number) => {
      const t = now - start;
      const settled = Math.floor((t / SETTLE_MS) * digits);
      let k = 0;
      setShown(
        text.replace(/\d/g, (d) => (k++ < settled ? d : String(Math.floor(Math.random() * 10))))
      );
      if (t < SETTLE_MS) raf = requestAnimationFrame(tick);
      else setShown(text);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, text]);
  return (
    <p className={className} ref={ref} aria-label={text}>
      <span aria-hidden="true">{shown}</span>
    </p>
  );
}

/** Bitta tablo katagi: qiymat o'zgarganda yuqori yarmi pastga qulab tushadi. */
function Flap({ value }: { value: string }) {
  const [flip, setFlip] = useState({ cur: value, prev: value, n: 0 });
  // Oldingi qiymatni render paytida eslab qolamiz (React ruxsat beradi)
  if (flip.cur !== value) setFlip({ cur: value, prev: flip.cur, n: flip.n + 1 });
  return (
    <span className="yr-flap" aria-hidden="true">
      <span className="yr-flap-half yr-flap-top">
        <span>{flip.cur}</span>
      </span>
      <span className="yr-flap-half yr-flap-bottom">
        <span>{flip.prev}</span>
      </span>
      {flip.n > 0 && (
        <Fragment key={flip.n}>
          <span className="yr-flap-half yr-flap-top yr-flap-fall">
            <span>{flip.prev}</span>
          </span>
          <span className="yr-flap-half yr-flap-bottom yr-flap-rise">
            <span>{flip.cur}</span>
          </span>
        </Fragment>
      )}
    </span>
  );
}

export function FlapCountdown({ iso }: { iso: string }) {
  const left = useCountdown(iso);
  const boardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(boardRef);
  // Tablo ekranga kirganda raqamlar bir zum tartibsiz varaqlanib, keyin to'g'ri qiymatga tushadi
  const [shuffle, setShuffle] = useState(0);
  useEffect(() => {
    if (!inView || reducedMotion()) return;
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setShuffle(n >= 9 ? 0 : n);
      if (n >= 9) window.clearInterval(id);
    }, 90);
    return () => {
      window.clearInterval(id);
      setShuffle(0);
    };
  }, [inView]);
  const units: [number, string][] = [
    [left.days, "kun"],
    [left.hours, "soat"],
    [left.minutes, "daqiqa"],
    [left.seconds, "soniya"],
  ];
  return (
    <div className="yr-countdown reveal" role="timer">
      <p className="yr-countdown-caption">{left.done ? "Bugun to'y kuni!" : "To'ygacha qoldi"}</p>
      <div className="yr-board" ref={boardRef}>
        {units.map(([value, label], u) => (
          <div className="yr-board-unit" key={label}>
            <Flap
              value={
                shuffle && shuffle < 9 - u * 2
                  ? String((value * 7 + shuffle * 13 + u * 5) % 60).padStart(2, "0")
                  : String(value).padStart(2, "0")
              }
            />
            <small>{label}</small>
            <span className="sr-only">
              {value} {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/*
 * Dastur plastinkasi (viewBox 240×150): plastinka markazi pastki chetda,
 * ya'ni g'ilofdan yarmi chiqib turibdi. Igna o'qi yuqori o'ng burchakda.
 */
const CX = 120;
const CY = 150;
const PIVOT_X = 226;
const PIVOT_Y = 14;
const ARM = 150;
const GROOVE_OUT = 112;
const GROOVE_IN = 50;
const REST_ANGLE = 178;
const PIVOT_DIST = Math.hypot(CX - PIVOT_X, CY - PIVOT_Y);
const PIVOT_TO_CENTER = (Math.atan2(CY - PIVOT_Y, CX - PIVOT_X) * 180) / Math.PI;

/** Igna uchi markazdan `r` masofaga tushishi uchun qo'lning burchagi (gradus). */
function armAngle(r: number) {
  const cos = (PIVOT_DIST ** 2 + ARM ** 2 - r ** 2) / (2 * PIVOT_DIST * ARM);
  return PIVOT_TO_CENTER + (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
}

const GROOVES = Array.from({ length: Math.floor((GROOVE_OUT - GROOVE_IN) / 2) + 1 }, (_, i) => GROOVE_IN + i * 2);

/** Plastinka yuzidagi yorug' akslari (aylanmaydi). */
function sheen(a0: number, a1: number, r = 117) {
  const p = (a: number) => `${CX + r * Math.cos((a * Math.PI) / 180)} ${CY + r * Math.sin((a * Math.PI) / 180)}`;
  return `M${CX} ${CY} L${p(a0)} A${r} ${r} 0 0 1 ${p(a1)} Z`;
}

interface Track {
  time: string;
  title: string;
}

interface ProgramPlayerProps {
  tracks: Track[];
  side: string;
  date: string;
  playing: boolean;
  monogram: string;
}

/**
 * Har bir dastur bandi plastinkadagi alohida trek: treklar orasida haqiqiy
 * plastinkadagidek silliq oraliq bor. Ekran o'rtasidan o'tayotgan band
 * "chalinmoqda" — igna o'sha trekka o'tadi. Yuqoriga qaytilsa igna ko'tariladi.
 */
export function ProgramPlayer({ tracks, side, date, playing, monogram }: ProgramPlayerProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(-1);
  const n = tracks.length;
  const band = (GROOVE_OUT - GROOVE_IN) / n;

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const i = Number((e.target as HTMLElement).dataset.i);
          if (e.isIntersecting) setCurrent(i);
          // Birinchi trekdan yuqoriga qaytildi — igna o'z joyiga qaytadi
          else if (i === 0 && e.rootBounds && e.boundingClientRect.top > e.rootBounds.bottom) setCurrent(-1);
        }
      },
      { rootMargin: "-40% 0px -48% 0px" }
    );
    Array.from(list.children).forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [n]);

  const angle = current < 0 ? REST_ANGLE : armAngle(GROOVE_OUT - (current + 0.35) * band);

  return (
    <div className={`yr-player${playing ? " is-playing" : ""}`}>
      <svg className="yr-player-art" viewBox="0 0 240 150" data-beat aria-hidden="true">
        <circle cx={CX} cy={CY} r="118" fill="#151210" />
        <g fill="none" stroke="#2a221e" strokeWidth="0.7">
          {GROOVES.map((r) => (
            <circle key={r} cx={CX} cy={CY} r={r} />
          ))}
        </g>
        {/* Treklar orasidagi silliq oraliqlar */}
        <g fill="none" stroke="#4a4039" strokeWidth="2.2">
          {Array.from({ length: n - 1 }, (_, i) => (
            <circle key={i} cx={CX} cy={CY} r={GROOVE_OUT - (i + 1) * band} />
          ))}
        </g>
        {current >= 0 && (
          <circle
            className="yr-player-band"
            cx={CX}
            cy={CY}
            r={GROOVE_OUT - (current + 0.5) * band}
            fill="none"
            stroke="#e0a43a"
            strokeWidth={band - 2.4}
          />
        )}
        <path d={sheen(196, 222)} fill="#fff" opacity="0.07" />
        <path d={sheen(292, 314)} fill="#fff" opacity="0.05" />
        <g className="yr-player-label">
          <circle cx={CX} cy={CY} r="42" fill="#c2562b" />
          <circle cx={CX} cy={CY} r="40" fill="none" stroke="#fff3df" strokeOpacity="0.35" strokeWidth="0.8" />
          <text x={CX} y={CY - 19} textAnchor="middle" fill="#fff3df" fontFamily="Yellowtail, cursive" fontSize="15">
            {monogram}
          </text>
          <circle cx={CX} cy={CY - 33} r="2.6" fill="#f2cf76" />
          <circle cx={CX} cy={CY} r="3" fill="#d9ccb4" />
        </g>
        <g transform={`translate(${PIVOT_X} ${PIVOT_Y})`}>
          <g className="yr-player-arm" style={{ transform: `rotate(${angle}deg)` }}>
            <rect x="-27" y="-6" width="15" height="12" rx="2" fill="#4a3c33" />
            <line x1="0" y1="0" x2={ARM - 16} y2="0" stroke="#d8cdb9" strokeWidth="4" strokeLinecap="round" />
            <line x1="0" y1="0" x2={ARM - 16} y2="0" stroke="#a89a85" strokeWidth="1.1" />
            <rect x={ARM - 20} y="-6.5" width="20" height="13" rx="2.5" fill="#2b221d" />
            <rect x={ARM - 3} y="-2.5" width="5" height="5" rx="1" fill="#c2562b" />
          </g>
          <circle r="12" fill="#2b221d" />
          <circle r="7.5" fill="#c9b79a" />
          <circle r="2.8" fill="#2b221d" />
        </g>
      </svg>

      <div className="yr-tracklist">
        <div className="yr-tracklist-head">
          <span>{side}</span>
          <span>{date}</span>
        </div>
        <ol ref={listRef}>
          {tracks.map((item, i) => (
            <li
              key={`${item.time}-${i}`}
              data-i={i}
              className={i === current ? "is-current" : undefined}
              style={{ "--i": i } as CSSProperties}
            >
              <span className="yr-track-no">
                {i === current ? (
                  <span className="yr-eq" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              <span className="yr-track-title">{item.title}</span>
              <span className="yr-track-dots" aria-hidden="true" />
              <span className="yr-track-time">{item.time}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
