import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { loadDraft } from "../lib/draft";
import { DEMO_INVITATION, type InvitationData, type PublicInvitation } from "../types/invitation";
import { InvitationRenderer, FullPageLoader } from "../templates/InvitationRenderer";
import { isPreviewableTemplate, isSelectableTemplate, TEMPLATES } from "../templates/registry";
import { useAuth } from "../context/AuthContext";
import { buttonClass } from "../platform/ui";
import { templateTexts, useTemplateSettings } from "../lib/templateSettings";

declare global {
  interface Window {
    /** Server nashr qilingan taklifnomani HTML'ga oldindan joylaydi (backend services/invitationPage) */
    __INVITATION__?: PublicInvitation;
  }
}

/** HTML'ga joylangan ma'lumot — faqat aynan shu manzil uchun bo'lsa. */
function inlineInvitation(slug: string): PublicInvitation | null {
  const inline = window.__INVITATION__;
  return inline && inline.slug === slug.toLowerCase() ? inline : null;
}

/** Mehmon ochadigan sahifa: /:slug va /:slug/tilaklar */
export function PublicInvitationPage() {
  const { slug = "" } = useParams();
  const [params] = useSearchParams();
  // Saytdagi "Namunalar"dan ochilgan: haqiqiy juftlikning sahifasi, lekin ko'rgazma
  // sifatida — ochilishlar sanalmaydi, tilak/javob saqlanmaydi (demo rejim)
  const showcase = params.has("namuna");
  // Admin bergan imzolangan havola: tasdiqlanmagan taklifnomani ko'rish uchun (/slug?k=...)
  const previewKey = params.get("k");
  const { user, loading: authLoading } = useAuth();
  const [invitation, setInvitation] = useState<PublicInvitation | null>(() => inlineInvitation(slug));
  const [error, setError] = useState<number | null>(null);

  useEffect(() => {
    // Nashr qilingan taklifnoma HTML bilan keldi — API'ni kutmasdan chizamiz
    const inline = inlineInvitation(slug);
    if (inline) {
      setInvitation(inline);
      document.title = `${inline.groomName} va ${inline.brideName} | To'y taklifnomasi`;
      return;
    }
    // Qoralama egasiga ko'rinadi — token tekshirilguncha kutamiz
    if (authLoading) return;
    setError(null);
    const query = previewKey ? `?k=${encodeURIComponent(previewKey)}` : "";
    api<PublicInvitation>(`/public/${slug.toLowerCase()}${query}`)
      .then((inv) => {
        setInvitation(inv);
        document.title = `${inv.groomName} va ${inv.brideName} | To'y taklifnomasi`;
      })
      .catch((err) => setError(err instanceof ApiError ? err.status : 0));
  }, [slug, authLoading, user, previewKey]);

  // Sinov havolasi boshqa qurilmalarda to'lgan: mehmonga to'lov haqida gapirmaymiz
  if (error === 403) return <ClosedInvitationPage />;
  if (error !== null) return <NotFoundPage message={error === 404 ? "Bunday taklifnoma topilmadi" : "Serverga ulanib bo'lmadi"} />;
  if (!invitation) return <FullPageLoader />;
  // Havola orqali ko'rilayotgan qoralama — tilak/javob saqlanmaydi, ochilish sanalmaydi
  const keyPreview = invitation.status === "draft" && Boolean(previewKey);
  // To'lanmagan taklifnomani mehmon ham ochadi (sinov havolasi) — tepadagi yozuv faqat egasi va adminga
  const draftNote =
    invitation.status !== "draft" || invitation.viewer === "guest"
      ? null
      : keyPreview
        ? "Ko'rib chiqish havolasi — taklifnoma hali faollashtirilmagan, mehmonlarga ochilmagan."
        : invitation.trial
          ? `Sinov havolasi: ${invitation.trial.used} / ${invitation.trial.limit} ta qurilmada ochildi. To'lov tasdiqlangach cheklov olinadi. Bu yozuvni faqat siz ko'rasiz.`
          : "Qoralama — faqat siz ko'ryapsiz. Mehmonlar uchun kabinetdan nashr qiling.";

  return (
    <>
      {draftNote && (
        <div className="fixed inset-x-0 top-0 z-[10000] bg-ink px-3 py-1.5 text-center text-xs font-semibold text-ivory">
          {draftNote}
        </div>
      )}
      <InvitationRenderer
        data={invitation}
        id={invitation.id}
        mode={showcase || keyPreview ? "demo" : "live"}
        basePath={`/${slug}`}
      />
      {showcase && (
        <DemoBar
          label={`${invitation.groomName} & ${invitation.brideName}`}
          template={isSelectableTemplate(invitation.template) ? invitation.template : undefined}
        />
      )}
    </>
  );
}

/** Namuna sahifalari pastidagi panel: nima ko'rsatilayotgani va "yaratish" tugmasi. */
function DemoBar({ label, template }: { label: string; template?: string }) {
  return (
    <div className="fixed bottom-5 left-1/2 z-[10000] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-ink/90 p-1.5 pl-5 text-ivory shadow-2xl backdrop-blur">
      <span className="hidden truncate text-xs sm:inline">
        Namuna: <b>{label}</b>
      </span>
      <Link to={template ? `/yaratish?shablon=${template}` : "/yaratish"} className={buttonClass("secondary", "sm", "shrink-0 border-0")}>
        Shu shablon bilan yaratish
      </Link>
    </div>
  );
}

/** Landingdagi shablon namunasi: /shablonlar/:key */
export function TemplateDemoPage() {
  const { key } = useParams();
  const settings = useTemplateSettings();
  if (!isPreviewableTemplate(key)) return <NotFoundPage message="Bunday shablon yo'q" />;
  const data: InvitationData = { ...DEMO_INVITATION, ...templateTexts(key, settings), ...TEMPLATES[key].demo, template: key };
  return (
    <>
      <InvitationRenderer data={data} mode="demo" basePath={`/shablonlar/${key}`} />
      <DemoBar
        label={TEMPLATES[key].wip ? `${TEMPLATES[key].name} (tayyorlanmoqda)` : TEMPLATES[key].name}
        template={isSelectableTemplate(key) ? key : undefined}
      />
    </>
  );
}

/** Wizard ichidagi iframe: /korinish?key=... — qoralamani localStorage'dan o'qib, o'zgarishlarni kuzatadi. */
export function PreviewPage() {
  const [params] = useSearchParams();
  const key = params.get("key") ?? "";
  const [data, setData] = useState<InvitationData | null>(() => loadDraft(key)?.data ?? null);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) setData(loadDraft(key)?.data ?? null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  if (!data) return <NotFoundPage message="Ko'rinish uchun qoralama topilmadi" />;
  const preview: InvitationData = {
    ...DEMO_INVITATION,
    ...data,
    // Bo'sh maydonlar o'rniga namunani ko'rsatamiz — dizayn yarim bo'sh ko'rinmasin
    groomName: data.groomName || DEMO_INVITATION.groomName,
    brideName: data.brideName || DEMO_INVITATION.brideName,
    date: data.date || DEMO_INVITATION.date,
    venueName: data.venueName || DEMO_INVITATION.venueName,
    slug: data.slug || "namuna",
  };
  return <InvitationRenderer data={preview} mode="preview" basePath="/korinish" />;
}

/**
 * To'lanmagan taklifnomaning sinov havolasi to'lgandan keyin yangi mehmon ko'radigan
 * sahifa. Bu taklifnoma egalarining ishi — mehmonga to'lov, limit yoki reklama
 * aytilmaydi.
 */
function ClosedInvitationPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ivory px-6 text-center">
      <p className="font-display text-4xl font-semibold text-ink">Taklifnoma tayyorlanmoqda</p>
      <p className="max-w-sm text-base leading-relaxed text-ink/65">
        Egalari uni hali yakunlashmagan. Birozdan keyin shu havolani qayta oching.
      </p>
    </div>
  );
}

export function NotFoundPage({ message = "Sahifa topilmadi" }: { message?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-ivory px-6 text-center">
      <p className="font-display text-7xl font-semibold text-rose/80">404</p>
      <p className="text-lg text-ink/70">{message}</p>
      <Link to="/" className={buttonClass("secondary")}>Bosh sahifaga</Link>
    </div>
  );
}
