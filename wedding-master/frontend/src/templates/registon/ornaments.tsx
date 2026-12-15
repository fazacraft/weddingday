import type { CSSProperties } from "react";

/* "Registon" bezaklari: girih yulduzi, koshin tasmasi, anor novdasi, qushlar. */

/** Sakkiz qirrali girih yulduzi. */
export function Star8({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg className={className} style={style} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 2 L24.6 13.4 L36 18 L24.6 22.6 L20 34 L15.4 22.6 L4 18 L15.4 13.4 Z" transform="translate(0 2)" fill="currentColor" />
      <rect x="11" y="11" width="18" height="18" transform="rotate(45 20 20)" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** Sarlavha ustidagi ajratgich: ikki chiziq va o'rtada yulduz. */
export function StarDivider({ className = "" }: { className?: string }) {
  return (
    <span className={`star-divider ${className}`} aria-hidden="true">
      <span />
      <Star8 className="star-divider-star" />
      <span />
    </span>
  );
}

/** Firuza-lojuvard koshin tasmasi (maktub va sanoq kartalari chetida). */
export function TileBand({ className = "" }: { className?: string }) {
  return (
    <svg className={`tile-band ${className}`} viewBox="0 0 280 14" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="registon-band" width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="#3f8f97" />
          <path d="M7 1 L13 7 L7 13 L1 7 Z" fill="#2c4f7c" />
          <circle cx="7" cy="7" r="1.8" fill="#f3e3c2" />
        </pattern>
      </defs>
      <rect width="280" height="14" fill="url(#registon-band)" />
    </svg>
  );
}

/** Maktub burchagidagi anor novdasi. */
export function PomegranateSprig({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
      <path d="M6 6 C40 18 62 40 78 76" fill="none" stroke="#6d5338" strokeWidth="2.6" strokeLinecap="round" />
      <g fill="#6d8f57">
        <path d="M22 12 Q34 2 46 12 Q34 20 22 12 Z" />
        <path d="M40 30 Q56 24 64 38 Q50 42 40 30 Z" />
        <path d="M30 34 Q22 46 30 58 Q38 46 30 34 Z" />
        <path d="M60 52 Q74 50 80 62 Q66 66 60 52 Z" />
      </g>
      <circle cx="84" cy="88" r="17" fill="#c2453c" />
      <circle cx="78" cy="82" r="5" fill="#e2705f" opacity="0.7" />
      <path d="M78 72 L81 65 L84 70 L87 65 L90 72 Z" fill="#8f2a24" />
      <g fill="#e0603f">
        <circle cx="52" cy="18" r="4" />
        <circle cx="57" cy="22" r="4" />
        <circle cx="54" cy="27" r="4" />
      </g>
      <circle cx="54" cy="22" r="2.4" fill="#f2c14e" />
    </svg>
  );
}

/** Manzara ustida uchib o'tadigan qushlar. */
export function Bird({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg className={className} style={style} viewBox="0 0 40 14" aria-hidden="true">
      <path d="M1 12 Q10 1 20 10 Q30 1 39 12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Peshtoq (o'tkir uchli arka) shakli — clip-path uchun foizlardagi ko'pburchak,
 * har qanday o'lchamda bir xil ko'rinadi.
 */
export const ARCH_CLIP = (() => {
  const spring = 34; // yon devorlar shu balandlikkacha tik
  const pts: string[] = ["0% 100%", `0% ${spring}%`];
  // Chap yoy: (0, spring) dan (50, 0) gacha — kub Bezier
  const curve = (t: number) => {
    const p = [
      [0, spring],
      [0, spring * 0.42],
      [30, 6],
      [50, 0],
    ];
    const u = 1 - t;
    const x = u ** 3 * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t ** 3 * p[3][0];
    const y = u ** 3 * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t ** 3 * p[3][1];
    return [x, y];
  };
  const steps = 14;
  const left = Array.from({ length: steps }, (_, i) => curve((i + 1) / steps));
  left.forEach(([x, y]) => pts.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`));
  [...left].reverse().slice(1).forEach(([x, y]) => pts.push(`${(100 - x).toFixed(2)}% ${y.toFixed(2)}%`));
  pts.push(`100% ${spring}%`, "100% 100%");
  return `polygon(${pts.join(", ")})`;
})();
