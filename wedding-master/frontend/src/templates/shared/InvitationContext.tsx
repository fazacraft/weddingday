import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import {
  InvitationData,
  greetingParagraphs,
  weddingIso,
} from "../../types/invitation";
import { api, mediaUrl, PHOTO_WIDTHS } from "../../lib/api";

/**
 * live    — haqiqiy mehmon sahifasi (API, socket, ochilish hisobi)
 * preview — wizard/kabinetdagi jonli ko'rinish (hech narsa saqlanmaydi)
 * demo    — landingdagi shablon namunasi
 */
export type TemplateMode = "live" | "preview" | "demo";

export interface InvitationView {
  data: InvitationData;
  id?: string;
  mode: TemplateMode;
  /** Shablon ichki havolalari uchun (masalan, barcha tilaklar sahifasi). */
  basePath: string;
  weddingAt: string;
  paragraphs: string[];
  couplePhoto: string;
  musicUrl: string;
  guestName: string;
  /** Ismli havola kodi (?m=...) — server tasdiqlagandan keyin; javob shu mehmonga yoziladi */
  guestCode?: string;
}

const GUEST_CODE_RE = /^[a-z0-9]{6}$/;

interface GuestLink {
  name: string;
  code: string;
}

/**
 * Ismli havola: /<slug>?m=<kod>. Ism serverdan olinadi (shu payt "ochdi" deb
 * yoziladi). Sessiya ichida qayta so'ralmaydi — tilaklar sahifasiga o'tib
 * qaytganda ochilish ikki marta sanalmasin.
 */
function useGuestLink(slug: string, enabled: boolean): GuestLink | null {
  const code = enabled ? new URLSearchParams(window.location.search).get("m")?.trim().toLowerCase() ?? "" : "";
  const valid = GUEST_CODE_RE.test(code);
  const storageKey = `fz-guest:${slug}:${code}`;
  const [guest, setGuest] = useState<GuestLink | null>(() => {
    if (!valid) return null;
    try {
      return JSON.parse(window.sessionStorage.getItem(storageKey) ?? "null") as GuestLink | null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (!valid || guest) return;
    let active = true;
    api<GuestLink>(`/public/${slug}/guests/${code}`)
      .then((found) => {
        if (!active) return;
        setGuest(found);
        try {
          window.sessionStorage.setItem(storageKey, JSON.stringify(found));
        } catch {
          /* sessionStorage yo'q — keyingi safar yana so'raladi */
        }
      })
      // Havola o'chirilgan bo'lsa taklifnoma oddiy ko'rinishda ochilaveradi
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [valid, guest, slug, code, storageKey]);
  return valid ? guest : null;
}

const InvitationContext = createContext<InvitationView | null>(null);

interface ProviderProps {
  data: InvitationData;
  id?: string;
  mode: TemplateMode;
  basePath: string;
  defaultMusic: string;
  children: ReactNode;
}

export function InvitationProvider({
  data,
  id,
  mode,
  basePath,
  defaultMusic,
  children,
}: ProviderProps) {
  const guest = useGuestLink(data.slug, mode === "live");
  const value = useMemo<InvitationView>(() => {
    const guestName =
      guest?.name || (new URLSearchParams(window.location.search).get("name")?.trim() ?? "");
    return {
      data,
      id,
      mode,
      basePath,
      weddingAt: weddingIso(data),
      paragraphs: greetingParagraphs(data.greetingMessage),
      // Barcha shablonlarda surat ko'pi bilan ~500 px kenglikda chiqadi — 1000 px yetarli
      couplePhoto: mediaUrl(data.couplePhoto, PHOTO_WIDTHS.card),
      musicUrl: mediaUrl(data.musicUrl) || defaultMusic,
      guestName,
      guestCode: guest?.code,
    };
  }, [data, id, mode, basePath, defaultMusic, guest]);

  return (
    <InvitationContext.Provider value={value}>
      {children}
    </InvitationContext.Provider>
  );
}

export function useInvitation(): InvitationView {
  const ctx = useContext(InvitationContext);
  if (!ctx) throw new Error("useInvitation must be used within InvitationProvider");
  return ctx;
}
