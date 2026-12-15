/*
 * Brauzerning tasodifiy id'si ("X-Visitor" sarlavhasi). To'lanmagan taklifnoma
 * sinov havolasi cheklangan qurilmada ochiladi: server shu id bo'yicha bir marta
 * ochgan mehmonni taniydi va qayta sanamaydi. Shaxsiy ma'lumot emas.
 */
const KEY = "fz-visitor";
let memory: string | null = null;

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID().replace(/-/g, "");
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 36).toString(36)).join("");
}

export function visitorId(): string {
  if (memory) return memory;
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved && /^[A-Za-z0-9_-]{8,64}$/.test(saved)) return (memory = saved);
    memory = randomId();
    window.localStorage.setItem(KEY, memory);
  } catch {
    // localStorage yo'q (yashirin rejim) — sahifa yopilguncha xotirada
    memory ??= randomId();
  }
  return memory;
}
