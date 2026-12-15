import { useEffect, useState } from "react";
import { api, ApiError } from "../../lib/api";
import type { ContentPageData } from "./types";

declare global {
  interface Window {
    /** Server ma'lumot sahifasini oldindan joylaydi (backend services/seo.ts) */
    __PAGE__?: ContentPageData;
  }
}

/** "/matnlar/" → "/matnlar" */
export function normalizePath(path: string): string {
  return path.replace(/\/+$/, "") || "/";
}

/** Bir marta olingan sahifa qayta so'ralmaydi (orqaga-oldinga o'tishda darhol chiqadi). */
const cache = new Map<string, ContentPageData>();

function cached(path: string): ContentPageData | undefined {
  const inline = window.__PAGE__;
  if (inline && normalizePath(inline.path) === path && !cache.has(path)) cache.set(path, inline);
  return cache.get(path);
}

export type ContentState =
  | { status: "ready"; page: ContentPageData }
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string };

/**
 * Ma'lumot sahifasi: avval server HTML'ga qo'ygan window.__PAGE__, bo'lmasa
 * (sayt ichida boshqa sahifadan o'tilganda) /api/content<yo'l>.
 * Chaqiruvchi komponent `key={path}` bilan chiziladi — yo'l o'zgarsa holat yangidan.
 */
export function useContentPage(path: string): { state: ContentState; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ContentState>(() => {
    const page = cached(path);
    return page ? { status: "ready", page } : { status: "loading" };
  });

  useEffect(() => {
    if (cached(path)) return;
    let alive = true;
    setState({ status: "loading" });
    api<ContentPageData>(`/content${path}`, { token: "" })
      .then((data) => {
        cache.set(path, data);
        if (alive) setState({ status: "ready", page: data });
      })
      .catch((err: unknown) => {
        if (!alive) return;
        if (err instanceof ApiError && err.status === 404) setState({ status: "notfound" });
        else setState({ status: "error", message: err instanceof Error ? err.message : "Xatolik yuz berdi" });
      });
    return () => {
      alive = false;
    };
  }, [path, attempt]);

  return { state, retry: () => setAttempt((n) => n + 1) };
}
