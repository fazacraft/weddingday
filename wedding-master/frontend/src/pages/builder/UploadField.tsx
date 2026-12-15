import { ChangeEvent, ReactNode, useRef, useState } from "react";
import { ApiError, mediaUrl, PHOTO_WIDTHS, uploadFile } from "../../lib/api";
import { PButton } from "../../platform/ui";
import { GalleryGrid } from "./GalleryGrid";
import { shrinkImage } from "../../lib/imageResize";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
export const AUDIO_ACCEPT = "audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a";

/** Server qabul qiladigan eng katta fayl (backend routes/uploads.ts) */
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

interface UploadOptions {
  /** Har bir fayl yuklanishi bilan chaqirish (galereyada rasm darhol chiqadi) */
  eachFile?: boolean;
}

/**
 * Tanlangan fayllarni ketma-ket yuklaydi; yuklash holati, foizi va xatoni boshqaradi.
 * Rasmlar yuborishdan oldin brauzerda kichraytiriladi (lib/imageResize).
 * onUploaded'ga yuklangan manzillar va ularga mos fayllar (muvaffaqiyatlilari) beriladi:
 * odatda oxirida bir marta, eachFile bilan — har fayldan keyin.
 */
export function useUpload(onUploaded: (urls: string[], files: File[]) => void, options: UploadOptions = {}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setError(null);
    setBusy(true);
    const urls: string[] = [];
    const uploaded: File[] = [];
    const prefix = (i: number) => (files.length > 1 ? `${i + 1}/${files.length} · ` : "");
    try {
      for (const [i, original] of files.entries()) {
        setStatus(`${prefix(i)}Tayyorlanmoqda...`);
        const file = original.type.startsWith("image/") ? await shrinkImage(original) : original;
        if (file.size > MAX_UPLOAD_BYTES) {
          throw new ApiError(`"${original.name}" juda katta (12 MB gacha bo'lishi kerak)`, 413);
        }
        setStatus(`${prefix(i)}Yuklanmoqda 0%`);
        const url = await uploadFile(file, (fraction) =>
          setStatus(fraction < 1 ? `${prefix(i)}Yuklanmoqda ${Math.round(fraction * 100)}%` : `${prefix(i)}Saqlanmoqda...`)
        );
        if (options.eachFile) onUploaded([url], [original]);
        else {
          urls.push(url);
          uploaded.push(original);
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Faylni yuklab bo'lmadi");
    } finally {
      // Xato bo'lsa ham, muvaffaqiyatli yuklanganlari saqlanadi
      if (urls.length) onUploaded(urls, uploaded);
      setBusy(false);
      setStatus(null);
    }
  };

  return { inputRef, busy, error, status, onFiles, pick: () => inputRef.current?.click() };
}

interface Props {
  kind: "image" | "audio";
  label: string;
  hint: string;
  value: string;
  onChange: (url: string) => void;
  /** Rasm taklifnomada qayerda chiqishini ko'rsatuvchi blok (oddiy rasm ko'rinishi o'rniga) */
  placement?: ReactNode;
  /** Maydon ustiga kelinganda yoki fokuslanganda */
  onActivate?: () => void;
}

export function UploadField({ kind, label, hint, value, onChange, placement, onActivate }: Props) {
  const { inputRef, busy, error, status, onFiles, pick } = useUpload(([url]) => onChange(url));

  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-4" onMouseEnter={onActivate} onFocusCapture={onActivate}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink">{label}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink/50">{hint}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          {value && (
            <PButton type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
              O'chirish
            </PButton>
          )}
          <PButton type="button" variant="secondary" size="sm" loading={busy} onClick={pick}>
            {value ? "Almashtirish" : "Yuklash"}
          </PButton>
        </div>
      </div>

      {placement}
      {!placement && value && kind === "image" && (
        <img src={mediaUrl(value, PHOTO_WIDTHS.card)} alt="" className="mt-4 max-h-56 w-full rounded-xl object-cover" />
      )}
      {value && kind === "audio" && <audio src={mediaUrl(value)} controls className="mt-4 w-full" />}
      {status && <p className="mt-3 text-xs text-ink/55">{status}</p>}
      {error && <p className="mt-3 text-xs text-rose">{error}</p>}

      <input
        ref={inputRef}
        type="file"
        hidden
        accept={kind === "image" ? IMAGE_ACCEPT : AUDIO_ACCEPT}
        onChange={(e) => void onFiles(e)}
      />
    </div>
  );
}

interface GalleryProps {
  label: string;
  hint: string;
  value: string[];
  max: number;
  onChange: (urls: string[]) => void;
  placement?: ReactNode;
  onActivate?: () => void;
}

/** Bir nechta rasmli galereya: bir yo'la bir nechta fayl tanlash mumkin. */
export function GalleryField({ label, hint, value, max, onChange, placement, onActivate }: GalleryProps) {
  // Yuklash davomida boshqa o'zgarish bo'lsa ham, eng so'nggi ro'yxatga qo'shamiz
  const latest = useRef(value);
  latest.current = value;
  const { inputRef, busy, error, status, onFiles, pick } = useUpload(
    (urls) => {
      // Ota komponent qayta chizilguncha ham keyingi rasm to'g'ri ro'yxatga qo'shilsin
      latest.current = [...latest.current, ...urls].slice(0, max);
      onChange(latest.current);
    },
    { eachFile: true }
  );
  const full = value.length >= max;

  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-4" onMouseEnter={onActivate} onFocusCapture={onActivate}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink">
            {label} <span className="font-normal text-ink/40">· {value.length}/{max}</span>
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink/50">{hint}</p>
        </div>
        {!full && (
          <PButton type="button" variant="secondary" size="sm" loading={busy} onClick={pick} className="shrink-0">
            Qo'shish
          </PButton>
        )}
      </div>

      {value.length > 0 && <GalleryGrid value={value} onChange={onChange} />}
      {value.length > 1 && (
        <p className="mt-2 text-xs leading-relaxed text-ink/50">Tartibni o'zgartirish: ⠿ belgisidan ushlab suring yoki ‹ › ni bosing.</p>
      )}
      {status && <p className="mt-3 text-xs text-ink/55">{status}</p>}
      {error && <p className="mt-3 text-xs text-rose">{error}</p>}
      {placement}

      <input
        ref={inputRef}
        type="file"
        hidden
        multiple
        accept={IMAGE_ACCEPT}
        onChange={(e) => void onFiles(e)}
      />
    </div>
  );
}
