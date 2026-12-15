import { useCallback, useEffect, useRef, useState } from "react";
import { api, API_URL, ApiError } from "../../lib/api";
import type { OwnedInvitation } from "../../types/invitation";
import { Notice, PButton, Spinner } from "../../platform/ui";

interface VideoStatus {
  state: "none" | "queued" | "rendering" | "ready" | "error";
  progress?: number;
  position?: number;
  url?: string;
  poster?: string;
  error?: string;
}

/** Telefon brauzeri video faylni to'g'ridan-to'g'ri Telegram/Instagram'ga ulasha oladimi. */
function canShareVideo(): boolean {
  try {
    const probe = new File([new Blob()], "taklifnoma.mp4", { type: "video/mp4" });
    return typeof navigator.share === "function" && Boolean(navigator.canShare?.({ files: [probe] }));
  } catch {
    return false;
  }
}

/**
 * Video taklifnoma: server ismlar, sana, to'yxona va musiqa bilan 1080×1920
 * MP4 tayyorlaydi (bir necha daqiqa). Tayyor bo'lgach — ko'rish, yuklab olish va
 * telefonda to'g'ridan-to'g'ri ulashish.
 */
export function VideoCard({ inv }: { inv: OwnedInvitation }) {
  const [status, setStatus] = useState<VideoStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [shareFile, setShareFile] = useState<File | null>(null);
  const [shareSupported] = useState(canShareVideo);
  const path = `/invitations/${inv.id}/video`;

  const load = useCallback(() => {
    api<VideoStatus>(path)
      .then((s) => {
        setStatus(s);
        setError(null);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Holatni bilib bo'lmadi"));
  }, [path]);

  // Taklifnoma tahrirlansa (updatedAt), video ham qayta tekshiriladi
  useEffect(load, [load, inv.updatedAt]);

  const busy = status?.state === "queued" || status?.state === "rendering";
  useEffect(() => {
    if (!busy) return;
    const t = window.setInterval(load, 1500);
    return () => window.clearInterval(t);
  }, [busy, load]);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      setStatus(await api<VideoStatus>(path, { method: "POST" }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Videoni boshlab bo'lmadi");
    } finally {
      setStarting(false);
    }
  };

  const fileUrl = status?.url ? `${API_URL}${status.url}` : "";

  // Telefonda "Ulashish" darhol ochilishi uchun fayl oldindan olinadi
  // (brauzer ulashish oynasini faqat bosishdan keyin bir necha soniya ichida ochadi)
  const fetched = useRef("");
  useEffect(() => {
    if (!shareSupported || !fileUrl || fetched.current === fileUrl) return;
    fetched.current = fileUrl;
    setShareFile(null);
    fetch(fileUrl)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => setShareFile(new File([blob], `${inv.slug}-taklifnoma.mp4`, { type: "video/mp4" })))
      .catch(() => {
        fetched.current = "";
      });
  }, [shareSupported, fileUrl, inv.slug]);

  const share = async () => {
    if (!shareFile) return;
    try {
      await navigator.share({ files: [shareFile], title: `${inv.groomName} va ${inv.brideName}` });
    } catch {
      /* foydalanuvchi oynani yopdi */
    }
  };

  return (
    <section className="rounded-3xl border border-ink/10 bg-white p-6">
      <p className="text-sm font-bold text-ink">Video taklifnoma</p>
      <p className="mt-1 text-sm text-ink/55">
        Ismlar, sana, to'yxona va musiqa bilan bir daqiqagacha video. Telegram va Instagram stories'ga, guruhlarga yuborish uchun.
      </p>

      {error && <div className="mt-4"><Notice>{error}</Notice></div>}

      {!status && !error && (
        <div className="mt-5 flex justify-center text-ink/40"><Spinner className="h-5 w-5" /></div>
      )}

      {(status?.state === "none" || status?.state === "error") && (
        <div className="mt-5">
          {status.state === "error" && <p className="mb-3 text-sm font-semibold text-rose">{status.error}</p>}
          <PButton loading={starting} onClick={() => void start()}>
            {status.state === "error" ? "Qayta urinish" : "Videoni tayyorlash"}
          </PButton>
        </div>
      )}

      {busy && status && (
        <div className="mt-5" aria-live="polite">
          <div className="h-2 overflow-hidden rounded-full bg-sand/70">
            <div
              className="h-full rounded-full bg-rose transition-[width] duration-700"
              style={{ width: `${Math.max(4, Math.round((status.progress ?? 0) * 100))}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-ink/60">
            {status.state === "queued"
              ? `Navbatda${status.position && status.position > 1 ? ` (${status.position}-o'rin)` : ""}…`
              : `Tayyorlanmoqda… ${Math.round((status.progress ?? 0) * 100)}%`}
          </p>
          <p className="mt-1 text-xs text-ink/45">Bir necha daqiqa vaqt oladi. Sahifani yopsangiz ham tayyorlanishda davom etadi.</p>
        </div>
      )}

      {status?.state === "ready" && fileUrl && (
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start">
          <video
            src={fileUrl}
            poster={status.poster ? `${API_URL}${status.poster}` : undefined}
            controls
            playsInline
            preload="none"
            className="aspect-[9/16] w-40 shrink-0 self-center rounded-2xl bg-sand object-cover sm:self-start"
          />
          <div className="flex flex-col gap-2">
            <a
              href={`${fileUrl}?dl=${encodeURIComponent(inv.slug)}`}
              download={`${inv.slug}-taklifnoma.mp4`}
              className="inline-flex h-11 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-ivory hover:bg-ink/85"
            >
              Videoni yuklab olish
            </a>
            {shareSupported && (
              <PButton variant="secondary" disabled={!shareFile} onClick={() => void share()}>
                {shareFile ? "Telegram, Instagram'ga ulashish" : "Ulashishga tayyorlanmoqda…"}
              </PButton>
            )}
            <p className="text-xs text-ink/45">MP4, 1080×1920. Taklifnomani o'zgartirsangiz, video ham yangidan tayyorlanadi.</p>
          </div>
        </div>
      )}
    </section>
  );
}
