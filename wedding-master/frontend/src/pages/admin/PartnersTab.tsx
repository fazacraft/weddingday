import { FormEvent, useCallback, useEffect, useState } from "react";
import { ApiError } from "../../lib/api";
import { adminApi } from "../../lib/adminAuth";
import { formatSum, SITE_DOMAIN } from "../../lib/site";
import { Notice, PButton, Spinner } from "../../platform/ui";
import { CopyButton, formatDateTime } from "../dashboard/shared";

interface Payout {
  amount: number;
  at: string;
  note: string;
}

interface Partner {
  id: string;
  code: string;
  name: string;
  contact: string;
  discount: number;
  commission: number;
  active: boolean;
  note: string;
  createdAt: string;
  invitations: number;
  paid: number;
  earned: number;
  paidOut: number;
  balance: number;
  payouts: Payout[];
}

interface PartnerInvitation {
  id: string;
  slug: string;
  groomName: string;
  brideName: string;
  status: string;
  review: string;
  approvedAt?: string;
  commission: number;
  createdAt: string;
}

const input =
  "h-10 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm text-ink outline-none focus:border-ink/40";

/**
 * Admin panel → Hamkorlar. Hamkor kodi bilan kelgan mijoz chegirma oladi,
 * to'lovi tasdiqlansa hamkorga ulush yoziladi. Bu yerda kod ochiladi, hisob
 * ko'rinadi va hamkorga to'lab berilgan summa belgilanadi.
 */
export function PartnersTab() {
  const [items, setItems] = useState<Partner[] | null>(null);
  const [defaults, setDefaults] = useState({ discount: 5000, commission: 10000 });
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ code: "", name: "", contact: "", discount: "", commission: "" });
  const [saving, setSaving] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(() => {
    adminApi<{ defaults: { discount: number; commission: number }; items: Partner[] }>("/admin/partners")
      .then((data) => {
        setItems(data.items);
        setDefaults(data.defaults);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Yuklab bo'lmadi"));
  }, []);
  useEffect(load, [load]);

  const replace = (next: Partner) => setItems((prev) => prev?.map((p) => (p.id === next.id ? next : p)) ?? null);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const created = await adminApi<Partner>("/admin/partners", {
        method: "POST",
        body: {
          code: form.code,
          name: form.name,
          contact: form.contact,
          ...(form.discount !== "" ? { discount: Number(form.discount) } : {}),
          ...(form.commission !== "" ? { commission: Number(form.commission) } : {}),
        },
      });
      setItems((prev) => [created, ...(prev ?? [])]);
      setForm({ code: "", name: "", contact: "", discount: "", commission: "" });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Saqlab bo'lmadi");
    } finally {
      setSaving(false);
    }
  };

  const update = async (partner: Partner, body: Record<string, unknown>) => {
    setError(null);
    try {
      replace(await adminApi<Partner>(`/admin/partners/${partner.id}`, { method: "PATCH", body }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Saqlab bo'lmadi");
    }
  };

  const editTerms = (partner: Partner) => {
    const discount = window.prompt("Mijozga chegirma, so'm", String(partner.discount));
    if (discount === null) return;
    const commission = window.prompt("Hamkor ulushi (har bir to'lovdan), so'm", String(partner.commission));
    if (commission === null) return;
    void update(partner, { discount: Number(discount), commission: Number(commission) });
  };

  const payout = async (partner: Partner) => {
    const raw = window.prompt(`${partner.name}ga to'lab berilgan summa, so'm`, String(Math.max(0, partner.balance)));
    if (!raw) return;
    const note = window.prompt("Izoh (ixtiyoriy): masalan, karta yoki oy", "") ?? "";
    setError(null);
    try {
      replace(await adminApi<Partner>(`/admin/partners/${partner.id}/payouts`, { method: "POST", body: { amount: Number(raw.replace(/\D/g, "")), note } }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Saqlab bo'lmadi");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={(e) => void create(e)} className="rounded-3xl border border-ink/10 bg-white p-5">
        <p className="text-sm font-bold text-ink">Yangi hamkor</p>
        <p className="mt-1 text-xs text-ink/50">
          Standart shartlar: mijozga {formatSum(defaults.discount)} chegirma, hamkorga har bir tasdiqlangan to'lovdan{" "}
          {formatSum(defaults.commission)}. Bo'sh qoldirsangiz shular yoziladi.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input className={`${input} font-mono uppercase`} placeholder="Kod: FOTO1" value={form.code} maxLength={20}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required />
          <input className={input} placeholder="Nomi" value={form.name} maxLength={120}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className={input} placeholder="Telegram yoki telefon" value={form.contact} maxLength={120}
            onChange={(e) => setForm({ ...form, contact: e.target.value })} />
          <input className={input} placeholder={`Chegirma (${defaults.discount})`} inputMode="numeric" value={form.discount}
            onChange={(e) => setForm({ ...form, discount: e.target.value.replace(/\D/g, "") })} />
          <input className={input} placeholder={`Ulush (${defaults.commission})`} inputMode="numeric" value={form.commission}
            onChange={(e) => setForm({ ...form, commission: e.target.value.replace(/\D/g, "") })} />
        </div>
        <PButton type="submit" size="sm" className="mt-4" loading={saving}>
          Qo'shish
        </PButton>
      </form>

      {error && <Notice>{error}</Notice>}

      {!items ? (
        <div className="flex justify-center py-10 text-ink/40"><Spinner className="h-6 w-6" /></div>
      ) : items.length === 0 ? (
        <p className="py-10 text-center text-sm text-ink/45">Hali hamkorlar yo'q.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((p) => {
            const link = `https://${SITE_DOMAIN}/?hamkor=${p.code}`;
            return (
              <li key={p.id} className={`rounded-3xl border bg-white p-5 ${p.active ? "border-ink/10" : "border-ink/5 opacity-70"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      <span className="font-mono">{p.code}</span> · {p.name}
                      {!p.active && <span className="ml-2 text-xs font-semibold text-rose">o'chirilgan</span>}
                    </p>
                    <p className="mt-0.5 text-xs text-ink/50">
                      {p.contact || "aloqa ko'rsatilmagan"} · chegirma {formatSum(p.discount)} · ulush {formatSum(p.commission)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <CopyButton text={link} label="Havola" />
                    <button type="button" onClick={() => editTerms(p)} className="h-8 rounded-lg px-3 text-xs font-semibold text-ink/60 ring-1 ring-ink/10 hover:text-ink">
                      Shartlar
                    </button>
                    <button type="button" onClick={() => void update(p, { active: !p.active })} className="h-8 rounded-lg px-3 text-xs font-semibold text-ink/60 ring-1 ring-ink/10 hover:text-ink">
                      {p.active ? "O'chirish" : "Yoqish"}
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
                  <Metric label="Kod bilan" value={String(p.invitations)} />
                  <Metric label="To'lagan" value={String(p.paid)} />
                  <Metric label="Ulush" value={formatSum(p.earned)} />
                  <Metric label="To'lab berildi" value={formatSum(p.paidOut)} />
                  <Metric label="Qarzimiz" value={formatSum(p.balance)} strong={p.balance > 0} />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <PButton size="sm" variant="secondary" onClick={() => void payout(p)}>
                    To'lab berildi
                  </PButton>
                  <PButton size="sm" variant="ghost" onClick={() => setOpenId(openId === p.id ? null : p.id)}>
                    {openId === p.id ? "Yopish" : "Taklifnomalar va to'lovlar"}
                  </PButton>
                </div>
                {openId === p.id && <PartnerDetails partner={p} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Metric({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-2xl bg-sand/40 px-3 py-2">
      <p className="text-[11px] text-ink/50">{label}</p>
      <p className={`font-semibold tabular-nums ${strong ? "text-rose" : "text-ink"}`}>{value}</p>
    </div>
  );
}

function PartnerDetails({ partner }: { partner: Partner }) {
  const [list, setList] = useState<PartnerInvitation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    adminApi<PartnerInvitation[]>(`/admin/partners/${partner.id}/invitations`)
      .then(setList)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Yuklab bo'lmadi"));
  }, [partner.id]);

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <div>
        <p className="text-xs font-bold text-ink/60">Taklifnomalar</p>
        {error && <p className="mt-2 text-sm text-rose">{error}</p>}
        {!list ? (
          <Spinner className="mt-3 h-5 w-5 text-ink/40" />
        ) : list.length === 0 ? (
          <p className="mt-2 text-sm text-ink/45">Hali yo'q.</p>
        ) : (
          <ul className="mt-2 divide-y divide-ink/5 text-sm">
            {list.map((inv) => (
              <li key={inv.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="text-ink">
                  {inv.groomName} & {inv.brideName} <span className="text-ink/40">/{inv.slug}</span>
                </span>
                <span className={inv.approvedAt ? "text-emerald-700" : "text-ink/45"}>
                  {inv.approvedAt ? `to'langan, ${formatSum(inv.commission)}` : inv.review === "pending" ? "to'lov kutilmoqda" : "to'lanmagan"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <p className="text-xs font-bold text-ink/60">Hamkorga to'lovlar</p>
        {partner.payouts.length === 0 ? (
          <p className="mt-2 text-sm text-ink/45">Hali to'lanmagan.</p>
        ) : (
          <ul className="mt-2 divide-y divide-ink/5 text-sm">
            {partner.payouts.map((x, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="tabular-nums text-ink">{formatSum(x.amount)}</span>
                <span className="text-ink/45">
                  {formatDateTime(x.at)}
                  {x.note && ` · ${x.note}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
