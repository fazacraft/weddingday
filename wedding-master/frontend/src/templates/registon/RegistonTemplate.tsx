import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useInvitation } from "../shared/InvitationContext";
import { useCountOpen, useGuestNameState, useRsvp } from "../shared/useRsvp";
import { useWishes } from "../shared/useWishes";
import { WishesCarousel } from "../shared/WishesCarousel";
import { UZ_MONTHS, useCountdown } from "../shared/calendar";
import { useReveal } from "../shared/useReveal";
import { useSlotFocus } from "../shared/useSlotFocus";
import { useDeferredAudioPreload } from "../shared/useDeferredAudioPreload";
import { mapEmbedUrl } from "../shared/mapEmbed";
import { PhotoGallery } from "../shared/PhotoGallery";
import { mediaUrl, PHOTO_WIDTHS } from "../../lib/api";
import { useTemplateSettings } from "../../lib/templateSettings";
import { REGISTON_ART, resolveRegistonPhotos } from "./assets";
import { ARCH_CLIP, Bird, PomegranateSprig, Star8, StarDivider, TileBand } from "./ornaments";
import "./registon.css";

/** Darvoza ochilishi (karta so'nishi + tavaqalar burilishi). */
const OPEN_DURATION_MS = 2700;
const MUSIC_VOLUME = 0.2;
const MAX_GUESTS = 10;

const WEEKDAYS = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];

type Phase = "closed" | "opening" | "open";

function dateParts(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return null;
  return {
    day: d,
    month: UZ_MONTHS[m - 1],
    year: y,
    weekday: WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()],
    label: `${d}-${UZ_MONTHS[m - 1]} ${y}`,
  };
}

/** Google Kalendarga qo'shish havolasi (to'y ~5 soat davom etadi deb olinadi). */
function calendarUrl(title: string, startIso: string, location: string): string | null {
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start.getTime() + 5 * 3600_000);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${stamp(start)}/${stamp(end)}`,
    location,
    details: window.location.href.split("?")[0],
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Hero ustidan uchib o'tadigan qushlar. */
const BIRDS = [
  { top: 14, size: 34, dur: 16, delay: 0.4 },
  { top: 19, size: 24, dur: 19, delay: 2.2 },
  { top: 9, size: 28, dur: 22, delay: 6 },
  { top: 24, size: 20, dur: 18, delay: 9 },
];

/** Tushayotgan anor gulbarglari. */
const PETALS = [
  { left: 8, dur: 13, delay: 0.5, size: 10 },
  { left: 26, dur: 16, delay: 4, size: 8 },
  { left: 47, dur: 14, delay: 8, size: 11 },
  { left: 68, dur: 17, delay: 2, size: 9 },
  { left: 86, dur: 15, delay: 6, size: 10 },
];

/**
 * "Registon" shabloni — mehmon o'yma naqshli yog'och darvozani ochadi, ortidan
 * Registon manzarasi chiqadi. Firuza-lojuvard koshinlar, oltin chiziqlar va anor bog'i.
 */
export default function RegistonTemplate() {
  const { data, weddingAt, paragraphs, musicUrl, guestName } = useInvitation();
  const countOpen = useCountOpen();
  const settings = useTemplateSettings();
  const [phase, setPhase] = useState<Phase>("closed");
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const parts = useMemo(() => dateParts(data.date), [data.date]);
  const photos = useMemo(() => {
    const raw = resolveRegistonPhotos(data.couplePhoto, data.coverPhoto ?? "", data.venuePhoto ?? "", data.gallery ?? [], settings);
    return {
      arch: mediaUrl(raw.arch, PHOTO_WIDTHS.card),
      venue: mediaUrl(raw.venue, PHOTO_WIDTHS.card),
      gallery: raw.gallery.map((src) => ({ thumb: mediaUrl(src, PHOTO_WIDTHS.thumb), full: mediaUrl(src, PHOTO_WIDTHS.hero) })),
    };
  }, [data.couplePhoto, data.coverPhoto, data.venuePhoto, data.gallery, settings]);
  useDeferredAudioPreload(audioRef);

  // Darvoza yopiq yoki ochilayotganda sahifa aylantirilmaydi
  useEffect(() => {
    if (phase === "open") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  useReveal(rootRef, phase !== "closed", [phase, data]);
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

  /** skip — animatsiyasiz darhol ochish ("O'tkazib yuborish"). */
  const openGate = (skip: boolean) => {
    if (phase !== "closed") return;
    playMusic();
    countOpen();
    window.scrollTo(0, 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (skip || reduced) {
      setPhase("open");
      return;
    }
    setPhase("opening");
    window.setTimeout(() => setPhase("open"), OPEN_DURATION_MS);
  };

  const groom = data.groomName || "Kuyov";
  const bride = data.brideName || "Kelin";
  const names = `${groom} va ${bride}`;
  const coupleNames = (
    <>
      <span>{groom}</span>
      <span className="amp">&amp;</span>
      <span>{bride}</span>
    </>
  );
  const map = mapEmbedUrl(data.yandexMapUrl, data.googleMapUrl);
  const calendar = calendarUrl(`${names} — ${data.eventTitle || "to'y"}`, weddingAt, [data.venueName, data.venueAddress].filter(Boolean).join(", "));

  return (
    <div className={`tpl-registon is-${phase}`} ref={rootRef} style={{ ["--scene" as string]: `url(${REGISTON_ART.scene})` }}>
      {phase === "open" && (
        <button
          className={`music-toggle${playing ? " is-playing" : ""}`}
          type="button"
          onClick={toggleMusic}
          aria-pressed={playing}
          aria-label={playing ? "Musiqani to'xtatish" : "Musiqani yoqish"}
          title={playing ? "Musiqani to'xtatish" : "Musiqani yoqish"}
        >
          {playing ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v10.55A4 4 0 1 0 11 17V7h4V3H9z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          )}
        </button>
      )}
      <audio ref={audioRef} src={musicUrl} preload="none" loop />

      {phase !== "open" && (
        <section className="gate" aria-label="Taklifnoma darvozasi">
          <div className="gate-light" aria-hidden="true" />
          <div className="door door--left" aria-hidden="true">
            <span className="door-art" style={{ backgroundImage: `url(${REGISTON_ART.doors})` }} />
          </div>
          <div className="door door--right" aria-hidden="true">
            <span className="door-art" style={{ backgroundImage: `url(${REGISTON_ART.doors})` }} />
          </div>

          <div className="gate-card">
            <TileBand />
            <p className="gate-eyebrow">{data.eventTitle || "To'y taklifnomasi"}</p>
            <p className="gate-names">{coupleNames}</p>
            {parts && (
              <p className="gate-date">
                {parts.label} · {data.time}
              </p>
            )}
            <button className="gate-open" type="button" onClick={() => openGate(false)} aria-expanded={phase !== "closed"}>
              Taklifnomani ochish
            </button>
          </div>
          <button className="gate-skip" type="button" onClick={() => openGate(true)}>
            O'tkazib yuborish
          </button>
        </section>
      )}

      <main className="invitation" aria-hidden={phase !== "open"}>
        <section className="hero" aria-label="Taklif">
          <div className="hero-scene" style={{ backgroundImage: `url(${REGISTON_ART.scene})` }} aria-hidden="true" />
          <div className="hero-birds" aria-hidden="true">
            {BIRDS.map((b, i) => (
              <Bird
                key={i}
                className="hero-bird"
                style={{ top: `${b.top}%`, width: b.size, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }}
              />
            ))}
          </div>
          <div className="hero-petals" aria-hidden="true">
            {PETALS.map((p, i) => (
              <span
                key={i}
                className="hero-petal"
                style={{ left: `${p.left}%`, width: p.size, height: p.size * 0.7, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }}
              />
            ))}
          </div>
          <div className="hero-veil" aria-hidden="true" />

          <div className="hero-content">
            {guestName && (
              <p className="guest-greeting">
                Hurmatli <strong>{guestName}</strong>!
              </p>
            )}
            <p className="hero-eyebrow">{data.inviteText || "Sizni to'yimizga taklif qilamiz"}</p>
            <h1 className="hero-names">{coupleNames}</h1>
            {parts && (
              <p className="hero-date">
                {parts.label} · {data.time}
              </p>
            )}
            <a className="scroll-cue" href="#registon-letter">
              <span>Pastga suring</span>
              <span className="scroll-mouse" aria-hidden="true" />
            </a>
          </div>
        </section>

        <section className="letter-wrap" id="registon-letter">
          {photos.arch && (
            <figure className="arch reveal" data-slot="couple" style={{ clipPath: ARCH_CLIP }}>
              <span className="arch-gold" style={{ clipPath: ARCH_CLIP }} />
              <img src={photos.arch} alt={names} loading="lazy" style={{ clipPath: ARCH_CLIP }} />
            </figure>
          )}
          <article
            className={`letter reveal${REGISTON_ART.paper ? " letter--art" : ""}`}
            style={REGISTON_ART.paper ? { backgroundImage: `url(${REGISTON_ART.paper})` } : undefined}
          >
            {!REGISTON_ART.paper && (
              <>
                <TileBand className="letter-band letter-band--top" />
                <TileBand className="letter-band letter-band--bottom" />
                <PomegranateSprig className="letter-sprig letter-sprig--tl" />
                <PomegranateSprig className="letter-sprig letter-sprig--br" />
              </>
            )}
            {data.greetingHeading && <h2 className="letter-title">{data.greetingHeading}</h2>}
            <div className="letter-text">
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <Star8 className="letter-star" />
          </article>
        </section>

        <section className="date" aria-label="To'y sanasi">
          <StarDivider className="reveal" />
          <h2 className="section-title reveal">To'y sanasi</h2>
          {parts && (
            <div className="date-card reveal">
              <p className="date-weekday">{parts.weekday}</p>
              <p className="date-day">{parts.day}</p>
              <p className="date-month">{parts.month}</p>
              <p className="date-year">
                {parts.year} · {data.time}
              </p>
            </div>
          )}
          <p className="date-caption reveal">To'ygacha qoldi</p>
          <Countdown iso={weddingAt} />
          {calendar && (
            <a className="outline-button reveal" href={calendar} target="_blank" rel="noopener noreferrer">
              Kalendarga qo'shish
            </a>
          )}
        </section>

        {data.schedule.length > 0 && (
          <section className="schedule" aria-label="To'y dasturi">
            <StarDivider className="reveal" />
            <h2 className="section-title reveal">To'y dasturi</h2>
            <ol className="timeline reveal">
              {data.schedule.map((item, i) => (
                <li key={`${item.time}-${i}`}>
                  <span className="timeline-time">{item.time}</span>
                  <Star8 className="timeline-star" />
                  <span className="timeline-title">{item.title}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {photos.gallery.length > 0 && (
          <section className="gallery" aria-label="Fotogalereya">
            <StarDivider className="reveal" />
            <h2 className="section-title reveal">Lahzalarimiz</h2>
            <PhotoGallery photos={photos.gallery} itemClassName="reveal" />
          </section>
        )}

        <section className="venue" aria-label="To'y manzili">
          <StarDivider className="reveal" />
          <h2 className="section-title reveal">Manzil</h2>
          {photos.venue && (
            <figure className="venue-photo reveal" data-slot="venue">
              <img src={photos.venue} alt={data.venueName || "To'yxona"} loading="lazy" />
            </figure>
          )}
          <p className="venue-name reveal">{data.venueName || "To'yxona nomi"}</p>
          {data.venueAddress && <p className="venue-line reveal">{data.venueAddress}</p>}
          {data.venueLandmark && <p className="venue-line reveal">Mo'ljal: {data.venueLandmark}</p>}
          {data.dressCode && <p className="venue-line reveal">Dress-kod: {data.dressCode}</p>}
          {map && (
            <div className="map reveal">
              <iframe src={map} title={`Xarita: ${data.venueName || "to'y manzili"}`} loading="lazy" allowFullScreen />
            </div>
          )}
          {(data.yandexMapUrl || data.googleMapUrl) && (
            <div className="button-row reveal">
              {data.yandexMapUrl && (
                <a className="solid-button" href={data.yandexMapUrl} target="_blank" rel="noopener noreferrer">
                  {data.googleMapUrl ? "Yandex xarita" : "Xaritada ochish"}
                </a>
              )}
              {data.googleMapUrl && (
                <a className={data.yandexMapUrl ? "outline-button" : "solid-button"} href={data.googleMapUrl} target="_blank" rel="noopener noreferrer">
                  {data.yandexMapUrl ? "Google xarita" : "Xaritada ochish"}
                </a>
              )}
            </div>
          )}
        </section>

        {data.features.rsvp && <Rsvp />}
        {data.features.gift && data.cardNumber && <Gift />}
        {data.features.wishes && <Wishes />}

        <footer className="footer">
          <img className="footer-garland reveal" src={REGISTON_ART.garland} alt="" aria-hidden="true" />
          <p className="footer-note reveal">Sizni intiqlik bilan kutamiz!</p>
          <p className="footer-names reveal">{coupleNames}</p>
          {parts && <p className="footer-date reveal">{parts.label}</p>}
        </footer>
      </main>
    </div>
  );
}

function Countdown({ iso }: { iso: string }) {
  const left = useCountdown(iso);
  return (
    <div className="countdown reveal" role="timer">
      {[
        [left.days, "Kun"],
        [left.hours, "Soat"],
        [left.minutes, "Daqiqa"],
        [left.seconds, "Soniya"],
      ].map(([value, label]) => (
        <div className="tile" key={label}>
          <Star8 className="tile-star" />
          <span className="tile-value">{String(value).padStart(2, "0")}</span>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}

function Rsvp() {
  const { guestName } = useInvitation();
  const { submit, submitting, error, sent, reset } = useRsvp();
  const [name, setName] = useGuestNameState(guestName);
  const [attending, setAttending] = useState<boolean | null>(null);
  const [guests, setGuests] = useState(1);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (attending === null) return;
    void submit({ name: name.trim(), attending, guests: attending ? guests : 1 });
  };

  return (
    <section className="rsvp" aria-label="Taklifga javob">
      <StarDivider className="reveal" />
      <h2 className="section-title reveal">Taklifga javob</h2>
      {sent ? (
        <div className="rsvp-thanks reveal visible">
          <p className="thanks">Rahmat!</p>
          <p className="muted">{sent.attending ? "Sizni intiqlik bilan kutamiz." : "Afsus! Duolaringiz biz bilan bo'lsin."}</p>
          <button type="button" className="text-link" onClick={reset}>
            Javobni o'zgartirish
          </button>
        </div>
      ) : (
        <>
          <p className="muted reveal">Iltimos, to'yga kelishingizni bildiring</p>
          <form className="form reveal" onSubmit={onSubmit}>
            <label className="field">
              <span>Ismingiz</span>
              <input className="input" placeholder="Masalan: Aziza opa" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
            </label>
            <div className="field" role="radiogroup" aria-label="Kelasizmi?">
              <span>Kelasizmi?</span>
              {[
                [true, "Ha, albatta kelaman"],
                [false, "Afsuski, kela olmayman"],
              ].map(([value, label]) => (
                <button
                  key={String(value)}
                  type="button"
                  role="radio"
                  aria-checked={attending === value}
                  className={`choice${attending === value ? " is-active" : ""}`}
                  onClick={() => setAttending(value as boolean)}
                >
                  <span className="choice-dot" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            {attending && (
              <div className="field field--row">
                <span>Necha kishi bo'lasiz?</span>
                <div className="stepper">
                  <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} disabled={guests <= 1} aria-label="Kamaytirish">
                    −
                  </button>
                  <output aria-live="polite">{guests}</output>
                  <button type="button" onClick={() => setGuests((g) => Math.min(MAX_GUESTS, g + 1))} disabled={guests >= MAX_GUESTS} aria-label="Ko'paytirish">
                    +
                  </button>
                </div>
              </div>
            )}
            {error && <p className="form-error">{error}</p>}
            <button className="solid-button solid-button--wide" type="submit" disabled={submitting || attending === null || !name.trim()}>
              {submitting ? "Yuborilmoqda..." : "Javobni yuborish"}
            </button>
          </form>
        </>
      )}
    </section>
  );
}

function Gift() {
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
    <section className="gift" aria-label="To'yona">
      <StarDivider className="reveal" />
      <h2 className="section-title reveal">To'yona</h2>
      <div className="gift-card reveal">
        <TileBand />
        <p className="muted">Tabrigingizni karta orqali ham yuborishingiz mumkin</p>
        <p className="gift-number">{formatted}</p>
        {data.cardHolder && <p className="gift-holder">{data.cardHolder}</p>}
        <button type="button" className="outline-button" onClick={copy}>
          {copied ? "Nusxalandi ✓" : "Nusxa olish"}
        </button>
      </div>
    </section>
  );
}

function Wishes() {
  const { wishes, loading, submitting, error, submitWish } = useWishes();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (await submitWish(name.trim(), message.trim())) {
      setName("");
      setMessage("");
    }
  };

  return (
    <section className="wishes" aria-label="Tilaklar">
      <StarDivider className="reveal" />
      <h2 className="section-title reveal">Tilak va tabriklar</h2>
      <p className="muted reveal">Yangi oilaga eng samimiy tilaklaringizni qoldiring</p>
      <form className="form reveal" onSubmit={(e) => void onSubmit(e)}>
        <input className="input" placeholder="Ismingiz" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        <textarea className="input" placeholder="Yosh oilaga tilaklaringiz..." value={message} onChange={(e) => setMessage(e.target.value)} required maxLength={1000} />
        {error && <p className="form-error">{error}</p>}
        <button className="solid-button solid-button--wide" type="submit" disabled={submitting}>
          {submitting ? "Yuborilmoqda..." : "Tilak qoldirish"}
        </button>
      </form>
      {loading ? (
        <p className="wish-empty">Yuklanmoqda...</p>
      ) : wishes.length === 0 ? (
        <p className="wish-empty">Hali tilaklar yo'q. Birinchi bo'ling!</p>
      ) : (
        <WishesCarousel wishes={wishes}>
          {(w) => (
            <>
              <p className="wish-name">{w.name}</p>
              <p className="wish-text">{w.message}</p>
            </>
          )}
        </WishesCarousel>
      )}
    </section>
  );
}
