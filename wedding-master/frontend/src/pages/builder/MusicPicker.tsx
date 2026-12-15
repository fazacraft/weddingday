import { useEffect, useRef, useState } from "react";
import { api, mediaUrl } from "../../lib/api";
import { MUSIC_LIBRARY } from "../../lib/music";
import { templateMusic, useTemplateSettings } from "../../lib/templateSettings";
import { TEMPLATES } from "../../templates/registry";
import type { InvitationData } from "../../types/invitation";
import { PButton } from "../../platform/ui";
import { AUDIO_ACCEPT, useUpload } from "./UploadField";

/** Admin tasdiqlagan, foydalanuvchilar yuklagan musiqa (GET /api/music). */
interface SharedTrack {
  id: string;
  url: string;
  title: string;
  artist: string;
  durationSec: number;
  builtIn?: boolean;
}

function formatDuration(seconds: number): string | undefined {
  if (!seconds) return undefined;
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;
}

/** "Mening_qoshigim.mp3" → "Mening qoshigim" */
export function titleFromFile(name: string): string {
  return name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim().slice(0, 120);
}

interface Option {
  /** musicUrl'ga yoziladigan qiymat ("" — shablonning o'z musiqasi) */
  value: string;
  src: string;
  title: string;
  note: string;
  duration?: string;
}

/** Bir vaqtda bitta musiqani chaladi; qadamdan chiqilganda to'xtaydi. */
function usePlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => () => audioRef.current?.pause(), []);

  /** id — qator kaliti: bir xil fayl ikki qatorda bo'lsa ham faqat bosilgani "chalinmoqda" bo'ladi */
  const toggle = (id: string, src: string) => {
    let audio = audioRef.current;
    if (!audio) {
      const created = new Audio();
      created.addEventListener("timeupdate", () =>
        setProgress(created.duration ? created.currentTime / created.duration : 0)
      );
      created.addEventListener("ended", () => setCurrent(null));
      audioRef.current = created;
      audio = created;
    }
    if (current === id && !audio.paused) {
      audio.pause();
      setCurrent(null);
      return;
    }
    audio.src = src;
    setProgress(0);
    setCurrent(id);
    audio.play().catch(() => setCurrent(null));
  };

  return { current, progress, toggle };
}

/** "Fon musiqasi": kutubxonadan eshitib ko'rib tanlash yoki o'z faylini yuklash. */
export function MusicPicker({ data, update }: { data: InvitationData; update: (patch: Partial<InvitationData>) => void }) {
  const { current, progress, toggle } = usePlayer();
  const { inputRef, busy, error, status, onFiles, pick } = useUpload(([url], [file]) =>
    update({ musicUrl: url, musicTitle: file ? titleFromFile(file.name) : "" })
  );
  const [shared, setShared] = useState<SharedTrack[]>([]);
  const [sharedLoaded, setSharedLoaded] = useState(false);
  useEffect(() => {
    api<SharedTrack[]>("/music")
      .then(setShared)
      .catch(() => {})
      .finally(() => setSharedLoaded(true));
  }, []);

  const template = TEMPLATES[data.template] ?? TEMPLATES.bog;
  const settings = useTemplateSettings();
  const defaultMusic = templateMusic(template.key, template.defaultMusic, settings);
  const libraryTrack = MUSIC_LIBRARY.find((t) => mediaUrl(t.url) === defaultMusic);
  const sharedTrack = shared.find((t) => mediaUrl(t.url) === defaultMusic);
  const templateTrack = libraryTrack
    ? { title: libraryTrack.title, duration: libraryTrack.duration }
    : sharedTrack && { title: sharedTrack.title, duration: formatDuration(sharedTrack.durationSec) };
  // O'zi yuklagan va hali umumiy ro'yxatda bo'lmagan musiqa
  const custom = sharedLoaded && data.musicUrl && !shared.some((t) => t.url === data.musicUrl) ? data.musicUrl : "";

  const options: Option[] = [
    {
      value: "",
      src: defaultMusic,
      title: "Shablon musiqasi",
      note: templateTrack ? `«${template.name}»: ${templateTrack.title}` : `«${template.name}» shablonining o'z kuyi`,
      duration: templateTrack?.duration,
    },
    // Shablonning o'z musiqasi yuqorida bor — ikki marta ko'rsatmaymiz (aynan shu tanlangan bo'lmasa)
    ...shared.filter((t) => mediaUrl(t.url) !== defaultMusic || t.url === data.musicUrl).map((t) => ({
      value: t.url,
      src: mediaUrl(t.url),
      title: t.title,
      note: t.artist || (t.builtIn ? "Beluga musiqasi" : "Foydalanuvchilar qo'shgan"),
      duration: formatDuration(t.durationSec),
    })),
    ...(custom
      ? [{ value: custom, src: mediaUrl(custom), title: data.musicTitle || "Tanlangan musiqa", note: custom.startsWith("/uploads/") ? "Siz yuklagan musiqa" : "Hozir tanlangan" }]
      : []),
  ];

  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-4">
      <p className="text-sm font-semibold text-ink">Fon musiqasi</p>
      <p className="mt-0.5 text-xs leading-relaxed text-ink/50">
        ▶ bilan eshitib ko'ring va tanlang. Mehmon konvertni ochganda chalinadi.
      </p>

      <ul className="mt-4 flex flex-col gap-2" role="radiogroup" aria-label="Fon musiqasi">
        {options.map((opt) => {
          const id = opt.value || "template";
          const selected = data.musicUrl === opt.value;
          const playing = current === id;
          return (
            <li
              key={id}
              className={`flex items-center gap-3 rounded-xl border p-2 pr-3 transition-colors ${
                selected ? "border-rose bg-rose/5" : "border-ink/10 hover:border-ink/25"
              }`}
            >
              <button
                type="button"
                onClick={() => toggle(id, opt.src)}
                aria-label={playing ? `${opt.title} — to'xtatish` : `${opt.title} — eshitish`}
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors ${
                  playing ? "bg-rose text-white" : "bg-sand text-ink hover:bg-sand/70"
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  {playing ? <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /> : <path d="M8 5v14l11-7z" />}
                </svg>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => update({ musicUrl: opt.value })}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{opt.title}</span>
                  <span className="block truncate text-xs text-ink/50">{opt.note}</span>
                  {playing && (
                    <span className="mt-1.5 block h-0.5 overflow-hidden rounded-full bg-ink/10">
                      <span className="block h-full bg-rose transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
                    </span>
                  )}
                </span>
                {opt.duration && <span className="shrink-0 text-xs tabular-nums text-ink/40">{opt.duration}</span>}
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs ${
                    selected ? "border-rose bg-rose text-white" : "border-ink/20"
                  }`}
                  aria-hidden="true"
                >
                  {selected && "✓"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {custom && (
        <label className="mt-3 flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-ink/80">Qo'shiq nomi</span>
          <input
            value={data.musicTitle}
            onChange={(e) => update({ musicTitle: e.target.value.slice(0, 120) })}
            placeholder="Masalan: Yulduz Usmonova — Seni osmonimga olib ketaman"
            maxLength={120}
            className="h-11 rounded-xl border border-ink/15 bg-white px-3.5 text-sm focus:border-rose/60 focus:outline-none"
          />
        </label>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <PButton type="button" variant="secondary" size="sm" loading={busy} onClick={pick}>
          {custom ? "Boshqa fayl yuklash" : "＋ O'z musiqangizni yuklash"}
        </PButton>
        <span className="text-xs text-ink/40">MP3 yoki M4A, 12MB gacha</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-ink/45">
        Yuklagan qo'shig'ingiz admin tasdiqlasa, shu ro'yxatga qo'shiladi va boshqalar ham tanlay oladi.
      </p>
      {status && <p className="mt-2 text-xs text-ink/55">{status}</p>}
      {error && <p className="mt-2 text-xs text-rose">{error}</p>}

      <input ref={inputRef} type="file" hidden accept={AUDIO_ACCEPT} onChange={(e) => void onFiles(e)} />
    </div>
  );
}
