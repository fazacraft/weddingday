import { FormEvent, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { useInvitation } from "../shared/InvitationContext";
import { useCountOpen, useGuestNameState, useRsvp } from "../shared/useRsvp";
import { useWishes } from "../shared/useWishes";
import { WishesCarousel } from "../shared/WishesCarousel";
import { UZ_MONTHS } from "../shared/calendar";
import { useSlotFocus } from "../shared/useSlotFocus";
import { useDeferredAudioPreload } from "../shared/useDeferredAudioPreload";
import { PhotoGallery, type GalleryPhoto } from "../shared/PhotoGallery";
import { mediaUrl, PHOTO_WIDTHS } from "../../lib/api";
import { BalconyRail, Festoon, JasmineFlower, JasmineSprig, SunsetScene, Tonearm } from "./ornaments";
import { FlapCountdown, ProgramPlayer, ScrambleText, usePages } from "./scenes";
import { useMusicPulse } from "./beat";
import "./yasmin.css";

/** Plastinka g'ilofdan chiqib, igna tushib, bir oz aylanib turadigan vaqt. */
const OPENING_DURATION_MS = 3200;
/** Plastinka markaziga sho'ng'ib, deraza ochiladigan vaqt. */
const FADE_DURATION_MS = 1400;
const MUSIC_VOLUME = 0.3;

const UZ_WEEKDAY_NAMES = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];

/** Sekin tushayotgan yasmin gullari: chapdan joyi, o'lchami, davomiyligi, kechikishi. */
const FALLING = [
  { left: 6, size: 18, dur: 13, delay: 0 },
  { left: 22, size: 13, dur: 16, delay: 5 },
  { left: 41, size: 16, dur: 14, delay: 9 },
  { left: 63, size: 12, dur: 17, delay: 2 },
  { left: 79, size: 19, dur: 12.5, delay: 7 },
  { left: 92, size: 14, dur: 15, delay: 11 },
];

/** Uch arkali deraza (viewBox 300×375): har bir arka uchli tepali. */
const ARCH_SPANS = [
  [12, 96],
  [108, 192],
  [204, 288],
] as const;
/** Rasm bo'lsa ustunlar yuzni to'smasin: bitta keng, yarim doira tepali arka. */
const SINGLE_SPAN = [[12, 288]] as const;
const SINGLE_ARCH = ["M12 375 V150 A138 138 0 0 1 288 150 V375 Z"];
const ARCHES = ARCH_SPANS.map(([x0, x1]) => {
  const c = (x0 + x1) / 2;
  return `M${x0} 375 V150 C${x0} 98 ${c - 22} 58 ${c} 42 C${c + 22} 58 ${x1} 98 ${x1} 150 V375 Z`;
});

type Phase = "closed" | "opening" | "fading" | "open";

function dateParts(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return null;
  return {
    day: d,
    month: UZ_MONTHS[m - 1],
    year: y,
    weekday: UZ_WEEKDAY_NAMES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()],
    label: `${d}-${UZ_MONTHS[m - 1]}, ${y}`,
    short: `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`,
    code: `${String(m).padStart(2, "0")}${String(d).padStart(2, "0")}`,
  };
}

function initial(name: string) {
  return (name.trim()[0] ?? "").toUpperCase();
}

/**
 * "Yasmin" shabloni — 70-yillar Bayrut yozi. Mehmon g'ilofdagi plastinkani
 * bosadi: plastinka patefonga tushadi, igna tegadi va musiqa boshlanadi.
 * Keyin kamera plastinka markaziga sho'ng'iydi va uch arkali derazaning
 * persiennalari ochiladi. Sana — chipta va aeroport tablosi, dastur —
 * igna sahifa bilan birga yuradigan plastinka, oxiri — kechki ayvon
 * chiroqlari. Chiroqlar va plastinka qo'shiq ritmida yonadi (beat.ts).
 */
export default function YasminTemplate() {
  const { data, weddingAt, paragraphs, musicUrl, guestName } = useInvitation();
  const countOpen = useCountOpen();
  const [phase, setPhase] = useState<Phase>("closed");
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLElement>(null);
  const timers = useRef<number[]>([]);
  const parts = useMemo(() => dateParts(data.date), [data.date]);

  const photos = useMemo(() => {
    const hero = data.couplePhoto || data.coverPhoto || data.gallery?.[0] || "";
    return {
      hero: mediaUrl(hero, PHOTO_WIDTHS.card),
      venue: mediaUrl(data.venuePhoto ?? "", PHOTO_WIDTHS.card),
      gallery: (data.gallery ?? []).map((src) => ({
        thumb: mediaUrl(src, PHOTO_WIDTHS.thumb),
        full: mediaUrl(src, PHOTO_WIDTHS.hero),
      })),
    };
  }, [data.couplePhoto, data.coverPhoto, data.venuePhoto, data.gallery]);

  useDeferredAudioPreload(audioRef);
  useMusicPulse(audioRef, rootRef, playing);

  // Plastinka qo'yilmaguncha sahifa aylantirilmaydi
  useEffect(() => {
    if (phase === "open" || phase === "fading") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const hudRef = useRef<HTMLParagraphElement>(null);
  usePages(rootRef, hudRef, phase === "fading" || phase === "open", [data]);
  useSlotFocus(() => setPhase("open"));

  const playMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = MUSIC_VOLUME;
    audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) playMusic();
    else {
      audio.pause();
      setPlaying(false);
    }
  };

  const openInvitation = () => {
    if (phase !== "closed") return;
    // Brauzer musiqani faqat bosish paytida yoqishga ruxsat beradi
    playMusic();
    countOpen();
    setPhase("opening");
    timers.current.push(
      window.setTimeout(() => {
        window.scrollTo(0, 0);
        // Sahna plastinka yorlig'ining markazi atrofida kattalashadi
        const intro = introRef.current;
        const stage = intro?.querySelector(".yr-stage")?.getBoundingClientRect();
        const label = intro?.querySelector(".yr-record-label")?.getBoundingClientRect();
        if (intro && stage && label) {
          intro.style.setProperty("--ox", `${label.left + label.width / 2 - stage.left}px`);
          intro.style.setProperty("--oy", `${label.top + label.height / 2 - stage.top}px`);
        }
        setPhase("fading");
        timers.current.push(window.setTimeout(() => setPhase("open"), FADE_DURATION_MS));
      }, OPENING_DURATION_MS)
    );
  };

  const groom = data.groomName || "Kuyov";
  const bride = data.brideName || "Kelin";
  const names = `${groom} va ${bride}`;
  const eventTitle = data.eventTitle || "To'y kuni";
  const monogram = (
    <>
      {initial(groom)}
      <span className="yr-mono-amp">&amp;</span>
      {initial(bride)}
    </>
  );

  return (
    <div className="tpl-yasmin" ref={rootRef}>
      {phase !== "closed" && (
        <button
          className={`yr-music${playing ? " is-playing" : ""}`}
          type="button"
          onClick={toggleMusic}
          data-beat
          aria-pressed={playing}
          aria-label={playing ? "Musiqani to'xtatish" : "Musiqani yoqish"}
          title={playing ? "Musiqani to'xtatish" : "Musiqani yoqish"}
        >
          <span className="yr-music-disc" aria-hidden="true">
            <span className="yr-music-label" />
          </span>
          {!playing && (
            <svg className="yr-music-play" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
      )}
      {/* Sahifa hisoblagichi: matni usePages'da DOM orqali yoziladi */}
      <p className="yr-hud" ref={hudRef} aria-hidden="true">
        <span />
        <span className="yr-hud-track">
          <span />
        </span>
        <span />
      </p>
      {/* Rasmlar yuklangach fonda yuklanadi (useDeferredAudioPreload) */}
      <audio ref={audioRef} src={musicUrl} preload="none" loop />

      {phase !== "open" && (
        <section className={`yr-intro is-${phase}`} ref={introRef} aria-label="Taklifnoma plastinkasi">
          <JasmineSprig className="yr-intro-sprig yr-intro-sprig--top" />
          <JasmineSprig className="yr-intro-sprig yr-intro-sprig--bottom" flip />
          <FallingJasmine />

          <div className="yr-stage">
            <div className="yr-deck" aria-hidden="true">
              <span className="yr-platter" />
              <span className="yr-speed">33⅓</span>
              <span className="yr-knob" />
            </div>

            <div className="yr-record" aria-hidden="true">
              <div className="yr-record-disc">
                <div className="yr-record-label">
                  <span className="yr-record-mono">{monogram}</span>
                  <span className="yr-record-side">A tomoni</span>
                  {parts && <span className="yr-record-date">{parts.short}</span>}
                </div>
              </div>
              <span className="yr-record-sheen" />
            </div>

            <Tonearm className="yr-arm" />

            <button className="yr-sleeve" type="button" onClick={openInvitation} aria-expanded={phase !== "closed"}>
              <SleeveArt />
              <span className="yr-sleeve-event">{eventTitle}</span>
              <span className="yr-sleeve-names">
                {groom}
                <br />
                <span className="yr-sleeve-amp">&amp;</span> {bride}
              </span>
              {parts && <span className="yr-sleeve-date">{parts.short}</span>}
              {guestName && (
                <span className="yr-sleeve-sticker">
                  <span>{guestName}</span>
                  <small>uchun</small>
                </span>
              )}
              <span className="sr-only">Taklifnomani ochish</span>
            </button>
          </div>

          <p className="yr-intro-hint" aria-hidden="true">
            <span className="yr-intro-dot" />
            Plastinkani qo'yish uchun bosing
          </p>
        </section>
      )}

      <main className={`yr-main${phase === "fading" || phase === "open" ? " is-live" : ""}`} aria-hidden={phase === "closed" || phase === "opening"}>
        <section className="yr-page yr-hero">
          <FallingJasmine />
          {guestName && (
            <p className="yr-guest">
              Assalomu alaykum, hurmatli
              <strong>{guestName}</strong>
            </p>
          )}
          <p className="yr-hero-event">{eventTitle}</p>
          <h1 className="yr-names" style={{ "--len": Math.max(groom.length, bride.length, 1) } as CSSProperties}>
            <span>{groom}</span>
            <span className="yr-names-amp">&amp;</span>
            <span>{bride}</span>
          </h1>
          <p className="yr-hero-invite">{data.inviteText || "Sizni to'yimizga taklif etamiz"}</p>

          <ArchWindow photo={photos.hero} alt={names} />

          {parts && (
            <p className="yr-hero-date">
              {parts.weekday}, {parts.label}
              {data.time && <> · {data.time}</>}
            </p>
          )}
          <a className="yr-scroll" href="#yasmin-greeting">
            Pastga suring
            <span className="yr-scroll-line" aria-hidden="true" />
          </a>
        </section>

        {(data.greetingHeading || paragraphs.length > 0) && (
          <section className="yr-page yr-greeting" id="yasmin-greeting">
            <JasmineFlower className="yr-flower-mark" />
            {data.greetingHeading && <h2 className="yr-title reveal">{data.greetingHeading}</h2>}
            {/* Xat: sahifa ochilganda buklangan qog'oz yoziladi */}
            <div className="yr-letter">
              <div className="yr-lead">
                {paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="yr-page yr-band yr-when" aria-label="To'y sanasi">
          <h2 className="yr-title reveal">Taklif chiptasi</h2>
          {parts && (
            <Ticket
              eventTitle={eventTitle}
              parts={parts}
              time={data.time}
              venue={data.venueName}
              guestName={guestName}
            />
          )}
          <FlapCountdown iso={weddingAt} />
        </section>

        {data.schedule.length > 0 && (
          <section className="yr-page yr-program" aria-label="To'y dasturi">
            <h2 className="yr-title reveal">To'y dasturi</h2>
            <div className="yr-program-body">
              <ProgramPlayer
                tracks={data.schedule}
                side="A tomoni"
                date={parts ? parts.short : ""}
                playing={playing}
                monogram={`${initial(groom)}&${initial(bride)}`}
              />
            </div>
          </section>
        )}

        <section className="yr-page yr-venue" aria-label="To'y manzili">
          {photos.venue && (
            <figure className="yr-venue-photo" data-slot="venue">
              <img src={photos.venue} alt={data.venueName || "To'yxona"} loading="lazy" />
            </figure>
          )}
          <h2 className="yr-title reveal">To'y maskani</h2>
          <div className="reveal">
            <p className="yr-venue-name">{data.venueName || "To'yxona nomi"}</p>
            {data.venueAddress && (
              <p className="yr-venue-line">
                <b>Manzil:</b> {data.venueAddress}
              </p>
            )}
            {data.venueLandmark && (
              <p className="yr-venue-line">
                <b>Mo'ljal:</b> {data.venueLandmark}
              </p>
            )}
            {data.dressCode && (
              <p className="yr-venue-line">
                <b>Dress-kod:</b> {data.dressCode}
              </p>
            )}
            {(data.googleMapUrl || data.yandexMapUrl) && (
              <div className="yr-buttons">
                {data.googleMapUrl && (
                  <a className="yr-outline" href={data.googleMapUrl} target="_blank" rel="noopener noreferrer">
                    {data.yandexMapUrl ? "Google xarita" : "Xaritada ko'rish"}
                  </a>
                )}
                {data.yandexMapUrl && (
                  <a className="yr-outline" href={data.yandexMapUrl} target="_blank" rel="noopener noreferrer">
                    {data.googleMapUrl ? "Yandex xarita" : "Xaritada ko'rish"}
                  </a>
                )}
              </div>
            )}
          </div>
        </section>

        {photos.gallery.length > 0 && <YasminGallery photos={photos.gallery} />}
        {data.features.gift && data.cardNumber && <YasminGift />}
        {data.features.rsvp && <YasminRsvp />}
        {data.features.wishes && <YasminWishes />}

        {/* Kech tushdi: ayvonda chiroqlar yonadi */}
        <footer className="yr-page yr-footer">
          <Festoon className="yr-festoon" />
          <p className="yr-footer-names reveal">
            {groom} <span className="yr-names-amp">&amp;</span> {bride}
          </p>
          <p className="yr-footer-note reveal">Sizni kutib qolamiz!</p>
          {parts && (
            <p className="yr-footer-date reveal">
              {parts.label}
              {data.time && <> · {data.time}</>}
            </p>
          )}
          <BalconyRail className="yr-footer-rail" />
        </footer>
      </main>
    </div>
  );
}

/** Plastinka g'ilofining rasmi: dengizdan ko'tarilgan yo'l-yo'l quyosh. */
function SleeveArt() {
  return (
    <svg className="yr-sleeve-art" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
      <rect width="300" height="300" fill="#24646b" />
      <g>
        <circle cx="150" cy="176" r="112" fill="#c2562b" />
        <circle cx="150" cy="176" r="88" fill="#d9772f" />
        <circle cx="150" cy="176" r="64" fill="#e0a43a" />
        <circle cx="150" cy="176" r="40" fill="#f2cf76" />
      </g>
      <g fill="#24646b">
        <rect x="0" y="140" width="300" height="4" />
        <rect x="0" y="152" width="300" height="6" />
        <rect x="0" y="165" width="300" height="8" />
        <rect x="0" y="176" width="300" height="124" />
      </g>
      <g fill="#2f747a">
        <rect x="40" y="196" width="220" height="3" />
        <rect x="70" y="210" width="160" height="3" />
      </g>
      {/* Plastinkadan qolgan doira izi */}
      <circle cx="150" cy="150" r="126" fill="none" stroke="#fff6e4" strokeOpacity="0.08" strokeWidth="3" />
    </svg>
  );
}

/**
 * Ismlar ostidagi Bayrut derazasi. Rasm bo'lsa — bitta keng arka (juftlik
 * butunligicha ko'rinadi, rasm tepasidan kesiladi, boshlar qolsin); rasm
 * bo'lmasa — uch arka ortida dengiz manzarasi.
 */
function ArchWindow({ photo, alt }: { photo: string; alt: string }) {
  const clipId = `yr-arches-${useId().replace(/:/g, "")}`;
  const arches = photo ? SINGLE_ARCH : ARCHES;
  return (
    <div className="yr-window" data-slot="couple cover">
      <svg className="yr-window-art" viewBox="0 0 300 375" role={photo ? "img" : undefined} aria-label={photo ? alt : undefined} aria-hidden={photo ? undefined : true}>
        <defs>
          <clipPath id={clipId}>
            {arches.map((d) => (
              <path key={d} d={d} />
            ))}
          </clipPath>
        </defs>
        <rect width="300" height="375" fill="#efe0c4" />
        <g clipPath={`url(#${clipId})`}>
          {photo ? (
            <image className="yr-window-photo" href={photo} width="300" height="375" preserveAspectRatio="xMidYMin slice" />
          ) : (
            <SunsetScene />
          )}
          <Shutters spans={photo ? SINGLE_SPAN : ARCH_SPANS} />
        </g>
        {/* Arkalar hoshiyasi */}
        <g fill="none">
          {arches.map((d) => (
            <path key={d} d={d} stroke="#fff8ea" strokeWidth="5" />
          ))}
          {arches.map((d) => (
            <path key={`o-${d}`} d={d} stroke="#c2562b" strokeWidth="1.6" />
          ))}
        </g>
        {photo ? (
          /* Arka toshi */
          <path d="M143 6 H157 L154 20 H146 Z" fill="#c2562b" />
        ) : (
          <>
            {/* Ustun boshlari */}
            <g fill="#c2562b">
              <rect x="93" y="146" width="18" height="7" rx="1.5" />
              <rect x="189" y="146" width="18" height="7" rx="1.5" />
            </g>
            <g fill="#e0a43a">
              <circle cx="54" cy="70" r="3" />
              <circle cx="150" cy="70" r="3" />
              <circle cx="246" cy="70" r="3" />
            </g>
          </>
        )}
        {/* Temir panjarali balkon */}
        <g className="yr-rail" fill="none" stroke="#3a2418" strokeWidth="2">
          <path d="M0 334 H300" strokeWidth="3" />
          <path d="M0 371 H300" strokeWidth="3" />
          {Array.from({ length: 13 }, (_, i) => {
            const x = 12 + i * 23;
            return (
              <g key={x}>
                <path d={`M${x} 334 V371`} />
                <circle cx={x + 11.5} cy="352.5" r="6.5" />
              </g>
            );
          })}
        </g>
      </svg>
      <JasmineSprig className="yr-window-sprig yr-window-sprig--left" />
      <JasmineSprig className="yr-window-sprig yr-window-sprig--right" flip />
    </div>
  );
}

/** Har arkada ikki tavaqali yog'och persienna: sahifa ochilganda birin-ketin ochiladi. */
function Shutters({ spans }: { spans: readonly (readonly [number, number])[] }) {
  return (
    <g className="yr-shutters">
      {spans.map(([x0, x1], i) =>
        [
          [x0, (x0 + x1) / 2, "l"],
          [(x0 + x1) / 2, x1, "r"],
        ].map(([a, b, side]) => (
          <g key={`${i}${side}`} className={`yr-shutter yr-shutter--${side}`} style={{ "--i": i } as CSSProperties}>
            <rect x={a} y="0" width={Number(b) - Number(a)} height="375" fill="#2f6f73" />
            <path
              d={Array.from({ length: 38 }, (_, k) => `M${a} ${10 + k * 9.6}H${b}`).join("")}
              stroke="#1d5459"
              strokeWidth="2.6"
            />
            <path d={`M${a} 0V375M${b} 0V375M${a} 236H${b}`} stroke="#1b4a4f" strokeWidth="3" />
          </g>
        ))
      )}
    </g>
  );
}

function FallingJasmine() {
  return (
    <div className="yr-falling" aria-hidden="true">
      {FALLING.map((f, i) => (
        <span
          key={i}
          className="yr-fall"
          style={{ left: `${f.left}%`, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}
        >
          <JasmineFlower style={{ width: f.size, height: f.size }} />
        </span>
      ))}
    </div>
  );
}

interface TicketProps {
  eventTitle: string;
  parts: NonNullable<ReturnType<typeof dateParts>>;
  time: string;
  venue: string;
  guestName: string;
}

/** Konsert chiptasidek sana kartasi: asosiy qism va yirtiladigan qism. */
function Ticket({ eventTitle, parts, time, venue, guestName }: TicketProps) {
  return (
    <div className="yr-ticket reveal">
      <div className="yr-ticket-main">
        <p className="yr-ticket-event">{eventTitle}</p>
        <p className="yr-ticket-day">{parts.day}</p>
        <p className="yr-ticket-month">
          {parts.month} {parts.year}
        </p>
        <p className="yr-ticket-weekday">{parts.weekday}</p>
        <dl className="yr-ticket-info">
          {time && (
            <div>
              <dt>Boshlanishi</dt>
              <dd>{time}</dd>
            </div>
          )}
          {venue && (
            <div>
              <dt>Joy</dt>
              <dd>{venue}</dd>
            </div>
          )}
        </dl>
      </div>
      <div className="yr-ticket-stub">
        <p className="yr-ticket-stub-label">Mehmon</p>
        <p className="yr-ticket-guest">{guestName || "Aziz mehmonimiz"}</p>
        <span className="yr-ticket-stamp" aria-hidden="true">
          Kutamiz
        </span>
        <p className="yr-ticket-no">№ {parts.code}</p>
      </div>
    </div>
  );
}

function YasminGallery({ photos }: { photos: GalleryPhoto[] }) {
  return (
    <section className="yr-page yr-gallery" aria-label="Fotogalereya" data-slot="gallery">
      <h2 className="yr-title reveal">Fotogalereya</h2>
      <PhotoGallery photos={photos} itemClassName="yr-deal" />
    </section>
  );
}

function YasminGift() {
  const { data } = useInvitation();
  const [copied, setCopied] = useState(false);
  const raw = data.cardNumber.replace(/\s/g, "");
  const formatted = raw.replace(/(.{4})/g, "$1 ").trim();

  const copy = () => {
    void navigator.clipboard?.writeText(raw).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <section className="yr-page yr-gift" aria-label="To'yona">
      <h2 className="yr-title reveal">To'yona</h2>
      <p className="reveal">
        Agar istasangiz, to'yonani karta orqali yuborishingiz mumkin.
        {data.cardHolder && (
          <>
            <br />
            Qabul qiluvchi: {data.cardHolder}
          </>
        )}
      </p>
      <ScrambleText className="yr-gift-number reveal" text={formatted} />
      <button type="button" className="yr-outline reveal" onClick={copy}>
        {copied ? "Nusxalandi ✓" : "Kartani nusxalash"}
      </button>
    </section>
  );
}

function YasminRsvp() {
  const { guestName } = useInvitation();
  const { submit, submitting, error, sent, reset } = useRsvp();
  const [name, setName] = useGuestNameState(guestName);
  const [attending, setAttending] = useState<boolean | null>(null);
  const [guests, setGuests] = useState(1);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (attending === null) return;
    void submit({ name: name.trim(), attending, guests });
  };

  return (
    <section className="yr-page yr-band yr-rsvp" aria-label="Javobingiz">
      <h2 className="yr-title reveal">Kelasizmi?</h2>
      {sent ? (
        <div>
          <p className="yr-thanks">Rahmat!</p>
          {sent.attending && (
            <div className="yr-pass">
              <p className="yr-pass-label">Mehmon</p>
              <p className="yr-pass-name">{sent.name}</p>
              <p className="yr-pass-count">{sent.guests} kishi</p>
              <span className="yr-pass-stamp" aria-hidden="true">
                Ro'yxatga
                <br />
                olindi
              </span>
            </div>
          )}
          <p className="yr-muted">
            {sent.attending ? "Sizni intiqlik bilan kutamiz." : "Afsus! Duolaringiz biz bilan bo'lsin."}
          </p>
          <button type="button" className="yr-text-link" onClick={reset}>
            Javobni o'zgartirish
          </button>
        </div>
      ) : (
        <>
          <p className="yr-muted reveal">Tayyorgarlik ko'rishimiz uchun javobingizni bildiring.</p>
          <form className="yr-form reveal" onSubmit={onSubmit}>
            <input
              className="yr-input"
              placeholder="Ismingiz"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={80}
            />
            <div className="yr-choice">
              <button type="button" className={attending === true ? "is-active" : ""} onClick={() => setAttending(true)} aria-pressed={attending === true}>
                Albatta kelaman
              </button>
              <button type="button" className={attending === false ? "is-active" : ""} onClick={() => setAttending(false)} aria-pressed={attending === false}>
                Kela olmayman
              </button>
            </div>
            {attending && (
              <label className="yr-form-row">
                Necha kishi bo'lasiz?
                <select className="yr-input" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {error && <p className="yr-form-error">{error}</p>}
            <button className="yr-solid" type="submit" disabled={submitting || attending === null || !name.trim()}>
              {submitting ? "Yuborilmoqda..." : "Javob yuborish"}
            </button>
          </form>
        </>
      )}
    </section>
  );
}

/**
 * Pochta markasi va ustidan urilgan muhr (muhrda to'y sanasi). Karta ipga
 * tushgach muhr "urib qo'yiladi".
 */
function WishStamp({ mark }: { mark: string }) {
  return (
    <span className="yr-stamp" aria-hidden="true">
      <svg className="yr-stamp-paper" viewBox="0 0 44 52">
        <rect x="1" y="1" width="42" height="50" fill="#fffaf0" stroke="#d9c8a6" strokeWidth="2" strokeDasharray="2.2 2.2" />
        <rect x="5" y="5" width="34" height="42" fill="#f4d5aa" />
        <circle cx="22" cy="30" r="11" fill="#e0a43a" />
        <rect x="5" y="23" width="34" height="1.6" fill="#f4d5aa" />
        <rect x="5" y="27" width="34" height="2" fill="#f4d5aa" />
        <rect x="5" y="31" width="34" height="16" fill="#24646b" />
        <path d="M26 30 L30 30 L29 32 L27 32 Z M28 30 V23 L31 29.5 Z" fill="#3a2418" />
      </svg>
      <svg className="yr-postmark" viewBox="0 0 92 40">
        <g fill="none" stroke="#a3431f" strokeWidth="1.5">
          <circle cx="70" cy="20" r="16" />
          <path d="M2 13 q5 -4 10 0 t10 0 t10 0 t10 0 M2 20 q5 -4 10 0 t10 0 t10 0 t10 0 M2 27 q5 -4 10 0 t10 0 t10 0 t10 0" />
        </g>
        <text x="70" y="23" textAnchor="middle" fontSize="9" fontWeight="700" fill="#a3431f" fontFamily="Fraunces, serif">
          {mark}
        </text>
      </svg>
    </span>
  );
}

function YasminWishes() {
  const { data } = useInvitation();
  const { wishes, loading, submitting, error, submitWish } = useWishes();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  // Har yuborilgan tilakda kichik otkritka tugmadan ipga qarab uchib ketadi
  const [flights, setFlights] = useState(0);
  const parts = dateParts(data.date);
  const mark = parts ? parts.short.slice(0, 5) : "";

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (await submitWish(name.trim(), message.trim())) {
      setName("");
      setMessage("");
      setFlights((n) => n + 1);
    }
  };

  return (
    <section className="yr-page yr-wishes" aria-label="Tilaklar">
      <h2 className="yr-title reveal">Tilak va tabriklar</h2>
      <p className="yr-muted reveal">Yangi oilaga eng samimiy tilaklaringizni qoldiring</p>
      <form className="yr-form yr-wish-form reveal" onSubmit={(e) => void onSubmit(e)}>
        {flights > 0 && <span key={flights} className="yr-wish-fly" aria-hidden="true" />}
        <input className="yr-input" placeholder="Ismingiz" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        <textarea className="yr-input" placeholder="Tilagingiz..." value={message} onChange={(e) => setMessage(e.target.value)} required maxLength={1000} />
        {error && <p className="yr-form-error">{error}</p>}
        <button className="yr-solid" type="submit" disabled={submitting}>
          {submitting ? "Yuborilmoqda..." : "Tilak qoldirish"}
        </button>
      </form>

      {loading ? (
        <p className="yr-wish-empty">Yuklanmoqda...</p>
      ) : wishes.length === 0 ? (
        <p className="yr-wish-empty">Hali tilaklar yo'q. Birinchi bo'ling!</p>
      ) : (
        <WishesCarousel wishes={wishes}>
          {(w) => (
            <>
              <WishStamp mark={mark} />
              <p className="wish-name">{w.name}</p>
              <p className="wish-text">{w.message}</p>
            </>
          )}
        </WishesCarousel>
      )}
    </section>
  );
}
