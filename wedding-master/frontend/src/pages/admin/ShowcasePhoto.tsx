import { useEffect, useState } from "react";
import { ApiError, mediaUrl, PHOTO_WIDTHS } from "../../lib/api";
import { adminApi } from "../../lib/adminAuth";
import { TEMPLATES } from "../../templates/registry";
import { Notice, PButton } from "../../platform/ui";
import { useUpload } from "../builder/UploadField";
import type { TemplateKey } from "../../types/invitation";

export interface ShowcasePhotoTarget {
  id: string;
  template: TemplateKey;
  groomName: string;
  brideName: string;
  /** Admin tanlagan kartochka rasmi; bo'sh bo'lsa — taklifnomaning o'z rasmi */
  showcasePhoto?: string;
  /** Taklifnomaning o'z rasmlari (birinchisi kartochkada standart chiqadi) */
  photos?: string[];
}

/** Saytdagi "Namunalar" kartochkasida hozir ko'rinayotgan rasm (bo'sh — shablon rasmi). */
function cardPhoto(inv: ShowcasePhotoTarget): string {
  return inv.showcasePhoto || inv.photos?.[0] || "";
}

function Thumb({ inv, photo, className }: { inv: ShowcasePhotoTarget; photo: string; className: string }) {
  if (photo) {
    return <img src={mediaUrl(photo, PHOTO_WIDTHS.thumb)} alt="" loading="lazy" className={`object-cover ${className}`} />;
  }
  // Rasm yo'q — kartochkada shablonning standart rasmi chiqadi
  return (
    <div className={`flex items-center justify-center bg-sand p-1 text-center text-[10px] leading-tight text-ink/50 ${className}`}>
      {TEMPLATES[inv.template]?.name ?? inv.template}
    </div>
  );
}

/**
 * Admin jadvalidagi kichik rasm: bosilsa kartochka rasmini almashtirish oynasi ochiladi.
 * O'z rasmi yo'q taklifnomalar Namunalarda shablon rasmi bilan bir xil ko'rinadi —
 * admin ularga alohida rasm qo'yadi.
 */
export function ShowcasePhotoButton({ inv, onSaved }: { inv: ShowcasePhotoTarget; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const photo = cardPhoto(inv);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Namunalardagi kartochka rasmi"
        className="group relative mt-2 block h-16 w-12 shrink-0 overflow-hidden rounded-lg ring-1 ring-ink/10 hover:ring-ink/40"
      >
        <Thumb inv={inv} photo={photo} className="h-full w-full" />
      </button>
      {open && (
        <ShowcasePhotoDialog
          inv={inv}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            onSaved();
          }}
        />
      )}
    </>
  );
}

function ShowcasePhotoDialog({ inv, onClose, onSaved }: { inv: ShowcasePhotoTarget; onClose: () => void; onSaved: () => void }) {
  const [selected, setSelected] = useState(cardPhoto(inv));
  const [uploaded, setUploaded] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const upload = useUpload((urls) => {
    setUploaded((prev) => [...urls, ...prev]);
    if (urls[0]) setSelected(urls[0]);
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const own = inv.photos ?? [];
  const choices = [...new Set([...uploaded, ...(inv.showcasePhoto ? [inv.showcasePhoto] : []), ...own])];
  // Taklifnomaning o'z birinchi rasmi tanlansa — admin tanlovi kerak emas, standart qoladi
  const value = selected === (own[0] ?? "") ? "" : selected;
  const unchanged = value === (inv.showcasePhoto ?? "");

  const save = async (photo: string) => {
    setSaving(true);
    setError(null);
    try {
      await adminApi(`/admin/invitations/${inv.id}/showcase-photo`, { method: "PATCH", body: { photo } });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Saqlab bo'lmadi");
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label="Kartochka rasmi" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-semibold text-ink">
              {inv.groomName} & {inv.brideName}
            </h3>
            <p className="mt-1 text-xs text-ink/50">Saytdagi «Namunalar» kartochkasida ko'rinadigan rasm.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Yopish" className="h-8 w-8 shrink-0 rounded-full text-ink/50 hover:bg-ink/5 hover:text-ink">
            ✕
          </button>
        </div>

        <div className="mt-4 flex gap-4">
          <Thumb inv={inv} photo={selected} className="h-40 w-[7.5rem] shrink-0 rounded-2xl ring-1 ring-ink/10" />
          <div className="text-xs leading-relaxed text-ink/60">
            {selected
              ? value
                ? "Admin tanlagan rasm."
                : "Taklifnomaning o'z rasmi (standart)."
              : "Taklifnomada rasm yo'q, shuning uchun shablon rasmi ko'rinadi. Shu shablondagi boshqa taklifnomalar bilan bir xil bo'lib qoladi — yangi rasm yuklang."}
          </div>
        </div>

        {choices.length > 0 && (
          <div className="mt-5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink/40">Tanlash</p>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5">
              {choices.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setSelected(url)}
                  className={`aspect-[3/4] overflow-hidden rounded-xl ring-2 ${selected === url ? "ring-ink" : "ring-transparent hover:ring-ink/20"}`}
                >
                  <img src={mediaUrl(url, PHOTO_WIDTHS.thumb)} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4">
          <input ref={upload.inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={upload.onFiles} />
          <PButton type="button" variant="secondary" size="sm" loading={upload.busy} onClick={upload.pick}>
            Yangi rasm yuklash
          </PButton>
          {upload.status && <p className="mt-2 text-xs text-ink/55">{upload.status}</p>}
          {upload.error && <p className="mt-2 text-xs text-rose">{upload.error}</p>}
        </div>

        {error && (
          <div className="mt-4">
            <Notice>{error}</Notice>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          {inv.showcasePhoto && (
            <PButton type="button" variant="ghost" size="sm" disabled={saving} onClick={() => void save("")} className="mr-auto">
              Standartga qaytarish
            </PButton>
          )}
          <PButton type="button" variant="ghost" size="sm" onClick={onClose}>
            Bekor qilish
          </PButton>
          <PButton type="button" size="sm" loading={saving} disabled={unchanged || upload.busy} onClick={() => void save(value)}>
            Saqlash
          </PButton>
        </div>
      </div>
    </div>
  );
}
