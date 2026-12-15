import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "../../lib/api";
import { inviteLabel, inviteUrl, SUPPORT_BOT } from "../../lib/site";
import type { OwnedInvitation } from "../../types/invitation";
import { PButton } from "../../platform/ui";
import { CopyButton } from "./shared";

/** Mehmonlarga yuboriladigan qisqa matn: "Aziz va Malikaning nikoh to'yiga taklif etamiz!" */
export function inviteMessage(inv: OwnedInvitation): string {
  return `${inv.groomName} va ${inv.brideName}ning ${inv.eventTitle.toLowerCase()}ga taklif etamiz!`;
}

function telegramShare(url: string, text: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
}

/**
 * To'lovgacha havola: TRIAL limitigacha qurilmada ochiladi. Limit tugasa —
 * "qulf" faqat shu yerda (egasiga) ko'rinadi; yangi mehmon esa neytral
 * "tayyorlanmoqda" sahifasini ko'radi.
 */
export function TrialCard({ inv }: { inv: OwnedInvitation }) {
  if (!inv.trial) return null;
  const { used, limit } = inv.trial;
  const full = used >= limit;
  const url = inviteUrl(inv.slug);
  return (
    <section className={`rounded-3xl border bg-white p-6 ${full ? "border-amber-300" : "border-ink/10"}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-bold text-ink">Sinov havolasi</p>
        <p className="text-sm tabular-nums text-ink/55">
          {used} / {limit} ta qurilma
        </p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10">
        <div
          className={`h-full rounded-full ${full ? "bg-amber-500" : "bg-ink"}`}
          style={{ width: `${Math.min(100, (used / limit) * 100)}%` }}
        />
      </div>
      {full ? (
        <p className="mt-4 text-sm leading-relaxed text-ink/70">
          Havola {limit} ta qurilmada ochildi. Ularda taklifnoma ochilaveradi, boshqa mehmonlar esa "Taklifnoma
          tayyorlanmoqda" degan sahifani ko'radi: to'lov haqida ularga hech narsa aytilmaydi. Hammaga ochish uchun
          to'lovni yakunlang.
        </p>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-ink/70">
          To'lovdan oldin taklifnomani yaqinlaringizga ko'rsatishingiz mumkin: havola {limit} ta qurilmada ochiladi.
          Siz o'zingiz ochganingiz hisobga kirmaydi. To'lov tasdiqlangach cheklov olinadi, havola o'zgarmaydi.
        </p>
      )}
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-sand/50 py-1.5 pl-4 pr-1.5">
        <span className="min-w-0 flex-1 truncate font-mono text-sm text-ink/80">{inviteLabel(inv.slug)}</span>
        <CopyButton text={url} />
      </div>
      {!full && (
        <a
          className="mt-3 inline-flex h-9 items-center rounded-full bg-[#229ED9] px-4 text-[13px] font-semibold text-white hover:opacity-90"
          href={telegramShare(url, inviteMessage(inv))}
          target="_blank"
          rel="noreferrer"
        >
          Telegram'da yuborish
        </a>
      )}
    </section>
  );
}

/** Ulash tugmasi bosilgach bot javobini shuncha vaqt kutamiz (holatni tekshirib turamiz). */
const CONNECT_WAIT_MS = 120_000;

/** Mehmon javoblari va tilaklari haqida Telegram xabarlari: ulash va o'chirish. */
export function TelegramCard({
  inv,
  onChange,
  onReload,
}: {
  inv: OwnedInvitation;
  onChange: (next: OwnedInvitation) => void;
  onReload: () => void;
}) {
  const [waitingSince, setWaitingSince] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reloadRef = useRef(onReload);
  reloadRef.current = onReload;
  const connected = Boolean(inv.telegram?.connected);

  // Botda "Start" bosilguncha holatni tekshirib turamiz — sahifani yangilash shart emas
  useEffect(() => {
    if (waitingSince === null || connected) return;
    const timer = window.setInterval(() => {
      if (Date.now() - waitingSince > CONNECT_WAIT_MS) setWaitingSince(null);
      else reloadRef.current();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [waitingSince, connected]);

  if (!inv.telegram) return null;

  const disconnect = async () => {
    setBusy(true);
    setError(null);
    try {
      onChange(await api<OwnedInvitation>(`/invitations/${inv.id}/telegram`, { method: "DELETE" }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Xatolik yuz berdi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-ink/10 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-ink">Telegram xabarlari</p>
        {connected && <span className="text-xs font-semibold text-emerald-700">Ulangan</span>}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink/65">
        {connected
          ? `Mehmon javob berganda yoki tilak qoldirganda @${SUPPORT_BOT} orqali xabar keladi. To'y arafasida kim kelishi haqida qisqa xulosa ham yuboriladi.`
          : "Mehmon javob berganda yoki tilak qoldirganda Telegram'ga xabar oling. To'y arafasida kim kelishi haqida qisqa xulosa ham keladi."}
      </p>
      {connected ? (
        <PButton variant="secondary" size="sm" className="mt-4" loading={busy} onClick={() => void disconnect()}>
          O'chirish
        </PButton>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href={inv.telegram.link}
            target="_blank"
            rel="noreferrer"
            onClick={() => setWaitingSince(Date.now())}
            className="inline-flex h-9 items-center rounded-full bg-[#229ED9] px-4 text-[13px] font-semibold text-white hover:opacity-90"
          >
            Telegram'da ulash
          </a>
          {waitingSince !== null && (
            <span className="text-xs text-ink/55">Botda «Start» tugmasini bosing, shu yerda o'zi yangilanadi.</span>
          )}
        </div>
      )}
      {error && <p className="mt-2 text-sm font-semibold text-rose">{error}</p>}
    </section>
  );
}

/** To'lov blokidagi promo-kod (hamkor kodi): qo'llash yoki olib tashlash. */
export function PromoCode({ inv, onChange }: { inv: OwnedInvitation; onChange: (next: OwnedInvitation) => void }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (value: string) => {
    setBusy(true);
    setError(null);
    try {
      onChange(await api<OwnedInvitation>(`/invitations/${inv.id}/promo`, { method: "POST", body: { code: value } }));
      setCode("");
      setOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Xatolik yuz berdi");
    } finally {
      setBusy(false);
    }
  };

  if (inv.partner) {
    return (
      <p className="text-sm text-amber-900/80">
        Promo-kod <b className="font-semibold text-amber-950">{inv.partner.code}</b> qo'llandi.
        {inv.promoEditable && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void submit("")}
            className="ml-2 font-semibold underline underline-offset-2 hover:text-amber-950 disabled:opacity-50"
          >
            Olib tashlash
          </button>
        )}
      </p>
    );
  }
  if (!inv.promoEditable) return null;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm font-semibold text-amber-900/80 underline underline-offset-2 hover:text-amber-950">
        Promo-kodingiz bormi?
      </button>
    );
  }
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim()) void submit(code);
      }}
    >
      <div className="flex max-w-sm gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Promo-kod"
          aria-label="Promo-kod"
          autoFocus
          maxLength={20}
          className="h-10 min-w-0 flex-1 rounded-xl border border-amber-300 bg-white px-3 font-mono text-sm uppercase text-amber-950 outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          disabled={busy || !code.trim()}
          className="h-10 shrink-0 rounded-xl bg-amber-900 px-4 text-sm font-semibold text-white hover:bg-amber-950 disabled:opacity-50"
        >
          Qo'llash
        </button>
      </div>
      {error && <p className="text-sm font-semibold text-rose">{error}</p>}
    </form>
  );
}
