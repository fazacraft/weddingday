import { useEffect, useMemo, useState } from "react";
import { api, ApiError } from "../../lib/api";
import { inviteUrl } from "../../lib/site";
import type { GuestLink, OwnedInvitation } from "../../types/invitation";
import { Notice, PButton, Spinner } from "../../platform/ui";
import { CopyButton, formatDateTime, linkVisible } from "./shared";
import { inviteMessage } from "./OwnerCards";

/** Bitta taklifnomadagi ismli havolalar chegarasi (backend GUESTS_MAX). */
const GUESTS_MAX = 500;

function guestUrl(inv: OwnedInvitation, guest: GuestLink): string {
  return `${inviteUrl(inv.slug)}?m=${guest.code}`;
}

/** Mehmonga shaxsan yuboriladigan matn: murojaat, taklif va havola. */
function guestMessage(inv: OwnedInvitation, guest: GuestLink): string {
  return `Hurmatli ${guest.name}! ${inviteMessage(inv)}\n${guestUrl(inv, guest)}`;
}

function GuestStatus({ guest }: { guest: GuestLink }) {
  const opened = guest.lastOpenedAt
    ? `Ochdi: ${formatDateTime(guest.lastOpenedAt)}${guest.openCount > 1 ? ` (${guest.openCount} marta)` : ""}`
    : "Hali ochmagan";
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
      <span className={guest.lastOpenedAt ? "text-ink/60" : "text-ink/40"}>{opened}</span>
      {guest.rsvp &&
        (guest.rsvp.attending ? (
          <span className="font-semibold text-emerald-700">Keladi{guest.rsvp.guests > 1 ? `, ${guest.rsvp.guests} kishi` : ""}</span>
        ) : (
          <span className="font-semibold text-ink/50">Kela olmaydi</span>
        ))}
    </span>
  );
}

type Filter = "all" | "unopened" | "opened" | "answered";

/**
 * Har bir mehmonga alohida havola: taklifnoma uni ismi bilan kutib oladi,
 * egasi kim ochgani va kim javob berganini ko'radi.
 */
export function GuestLinksTab({ inv }: { inv: OwnedInvitation }) {
  const [items, setItems] = useState<GuestLink[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [names, setNames] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    let active = true;
    api<GuestLink[]>(`/invitations/${inv.id}/guests`)
      .then((list) => active && setItems(list))
      .catch((err) => active && setLoadError(err instanceof ApiError ? err.message : "Yuklab bo'lmadi"));
    return () => {
      active = false;
    };
  }, [inv.id]);

  const counts = useMemo(() => {
    const list = items ?? [];
    return {
      all: list.length,
      unopened: list.filter((g) => !g.lastOpenedAt).length,
      opened: list.filter((g) => g.lastOpenedAt).length,
      answered: list.filter((g) => g.rsvp).length,
    };
  }, [items]);

  const shown = (items ?? []).filter((g) =>
    filter === "all" ? true : filter === "unopened" ? !g.lastOpenedAt : filter === "opened" ? Boolean(g.lastOpenedAt) : Boolean(g.rsvp)
  );

  const add = async () => {
    const list = names
      .split("\n")
      .map((n) => n.trim())
      .filter(Boolean);
    if (list.length === 0) return;
    setAdding(true);
    setError(null);
    try {
      const created = await api<GuestLink[]>(`/invitations/${inv.id}/guests`, { method: "POST", body: { names: list } });
      setItems((prev) => [...(prev ?? []), ...created]);
      setNames("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Qo'shib bo'lmadi");
    } finally {
      setAdding(false);
    }
  };

  const rename = async (guest: GuestLink) => {
    const name = window.prompt("Mehmon ismi", guest.name)?.trim();
    if (!name || name === guest.name) return;
    setError(null);
    try {
      const updated = await api<GuestLink>(`/invitations/${inv.id}/guests/${guest._id}`, { method: "PATCH", body: { name } });
      setItems((prev) => prev?.map((g) => (g._id === guest._id ? updated : g)) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Saqlab bo'lmadi");
    }
  };

  const remove = async (guest: GuestLink) => {
    if (!window.confirm(`${guest.name} uchun havola o'chirilsinmi? Yuborilgan havola oddiy taklifnoma bo'lib ochiladi.`)) return;
    setError(null);
    try {
      await api(`/invitations/${inv.id}/guests/${guest._id}`, { method: "DELETE" });
      setItems((prev) => prev?.filter((g) => g._id !== guest._id) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "O'chirib bo'lmadi");
    }
  };

  if (loadError) return <Notice>{loadError}</Notice>;
  if (!items) return <div className="flex justify-center text-ink/40"><Spinner className="h-6 w-6" /></div>;

  const live = linkVisible(inv);
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-2xl text-sm leading-relaxed text-ink/65">
        Har bir mehmonga alohida havola yuboring. Taklifnoma uni ismi bilan kutib oladi, javob formasida ismi tayyor
        turadi. Siz esa kim ochganini va kim javob berganini shu yerda ko'rasiz.
      </p>
      {!live && (
        <Notice tone="info">
          {inv.trial
            ? `To'lov tasdiqlanguncha bu havolalar ham sinov havolasi kabi ishlaydi: hammasi bo'lib ${inv.trial.limit} ta qurilmada ochiladi.`
            : "Havolalar taklifnoma faollashtirilgandan keyin ishlaydi. Ro'yxatni hozirdan tayyorlab qo'yishingiz mumkin."}
        </Notice>
      )}

      <section className="rounded-3xl border border-ink/10 bg-white p-6">
        <label htmlFor="guest-names" className="text-sm font-bold text-ink">
          Mehmonlarni qo'shish
        </label>
        <p className="mt-1 text-xs text-ink/50">Har bir qatorga bitta ism. Taklifnomada "Hurmatli ..." deb shunday chiqadi.</p>
        <textarea
          id="guest-names"
          value={names}
          onChange={(e) => setNames(e.target.value)}
          rows={4}
          placeholder={"Aziz aka\nMalika opa\nSardor va oilasi"}
          className="mt-3 w-full rounded-2xl border border-ink/15 bg-ivory/40 px-4 py-3 text-sm text-ink outline-none focus:border-ink/40"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-ink/45">
            {counts.all} / {GUESTS_MAX}
          </span>
          <PButton size="sm" loading={adding} disabled={!names.trim()} onClick={() => void add()}>
            Qo'shish
          </PButton>
        </div>
        {error && <p className="mt-2 text-sm font-semibold text-rose">{error}</p>}
      </section>

      {items.length > 0 && (
        <section>
          <div className="flex flex-wrap gap-1.5">
            {([
              ["all", `Hammasi · ${counts.all}`],
              ["unopened", `Ochmagan · ${counts.unopened}`],
              ["opened", `Ochgan · ${counts.opened}`],
              ["answered", `Javob bergan · ${counts.answered}`],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`h-9 rounded-full px-4 text-[13px] font-semibold ${filter === key ? "bg-ink text-ivory" : "bg-white text-ink/60 ring-1 ring-ink/10"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <ul className="mt-4 divide-y divide-ink/5 overflow-hidden rounded-3xl border border-ink/10 bg-white">
            {shown.map((guest) => (
              <li key={guest._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => void rename(guest)}
                    className="block max-w-full truncate text-left font-semibold text-ink hover:underline"
                    title="Ismni o'zgartirish"
                  >
                    {guest.name}
                  </button>
                  <GuestStatus guest={guest} />
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <CopyButton text={guestUrl(inv, guest)} label="Havola" />
                  <CopyButton text={guestMessage(inv, guest)} label="Xabar matni" />
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(guestUrl(inv, guest))}&text=${encodeURIComponent(`Hurmatli ${guest.name}! ${inviteMessage(inv)}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center rounded-lg bg-[#229ED9] px-3 text-xs font-semibold text-white hover:opacity-90"
                  >
                    Telegram
                  </a>
                  <button
                    type="button"
                    onClick={() => void remove(guest)}
                    className="h-8 rounded-lg px-2 text-xs font-semibold text-ink/40 hover:text-rose"
                  >
                    O'chirish
                  </button>
                </div>
              </li>
            ))}
            {shown.length === 0 && <li className="px-5 py-8 text-center text-sm text-ink/45">Bu bo'limda hech kim yo'q.</li>}
          </ul>
        </section>
      )}
    </div>
  );
}
