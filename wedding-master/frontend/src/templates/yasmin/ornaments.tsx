import { useId, type CSSProperties } from "react";

/*
 * "Yasmin" shablonining chizmalari: yasmin guli va novdasi, 70-yillar
 * uslubidagi dengiz ustida botayotgan quyosh, patefon qo'li. Hammasi qo'lda
 * yozilgan SVG — tashqi rasm yo'q, shuning uchun shablon rasmsiz ham to'liq.
 */

const PETAL = "M20 20 C 15.5 15, 15.2 6.5, 20 2.5 C 24.8 6.5, 24.5 15, 20 20 Z";

/** Besh yaproqli yasmin guli. */
export function JasmineFlower({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} aria-hidden="true">
      <g fill="#fffdf6" stroke="#e6d7b8" strokeWidth="0.7">
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d={PETAL} transform={`rotate(${a + 8} 20 20)`} />
        ))}
      </g>
      <circle cx="20" cy="20" r="2.6" fill="#efc96a" />
      <circle cx="20" cy="20" r="1.1" fill="#d39a3a" />
    </svg>
  );
}

const LEAF = "M0 0 C 6 -5, 16 -5, 22 0 C 16 5, 6 5, 0 0 Z";

/** Egilgan yasmin novdasi: barglar, uchta ochilgan gul va ikkita g'uncha. */
export function JasmineSprig({ className, flip = false }: { className?: string; flip?: boolean }) {
  const leaves: [number, number, number][] = [
    [34, 92, -40],
    [58, 74, 25],
    [80, 66, -35],
    [104, 52, 30],
    [128, 47, -25],
    [150, 36, 20],
  ];
  return (
    <svg viewBox="0 0 200 130" className={className} aria-hidden="true">
      {/* Teskari novda SVG ichida aylantiriladi — CSS transform (burilish) bilan to'qnashmasin */}
      <g transform={flip ? "matrix(-1 0 0 1 200 0)" : undefined}>
        <path d="M2 124 C 40 100, 70 70, 110 54 S 172 30, 196 18" fill="none" stroke="#5d6b3a" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M110 54 C 118 70, 122 84, 120 98" fill="none" stroke="#5d6b3a" strokeWidth="1.6" strokeLinecap="round" />
        <g fill="#6f7f45">
          {leaves.map(([x, y, r]) => (
            <path key={`${x}-${y}`} d={LEAF} transform={`translate(${x} ${y}) rotate(${r})`} />
          ))}
        </g>
        <g fill="#fffaf0" stroke="#e6d7b8" strokeWidth="0.8">
          <ellipse cx="121" cy="104" rx="3.2" ry="6" />
          <ellipse cx="186" cy="14" rx="3" ry="5.6" transform="rotate(50 186 14)" />
        </g>
        <g>
          <svg x="44" y="58" width="34" height="34" viewBox="0 0 40 40">
            <JasmineFlowerShape />
          </svg>
          <svg x="92" y="22" width="40" height="40" viewBox="0 0 40 40">
            <JasmineFlowerShape />
          </svg>
          <svg x="150" y="34" width="30" height="30" viewBox="0 0 40 40">
            <JasmineFlowerShape />
          </svg>
        </g>
      </g>
    </svg>
  );
}

function JasmineFlowerShape() {
  return (
    <>
      <g fill="#fffdf6" stroke="#e6d7b8" strokeWidth="0.8">
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d={PETAL} transform={`rotate(${a + 8} 20 20)`} />
        ))}
      </g>
      <circle cx="20" cy="20" r="2.6" fill="#efc96a" />
    </>
  );
}

/**
 * Dengiz ustida botayotgan quyosh — 70-yillar plastinka g'iloflaridagidek
 * yo'l-yo'l. Uch arkali derazaga rasm yuklanmasa, shu manzara ko'rinadi.
 */
export function SunsetScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 375" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      {/* Osmon — tekis bo'yoq qatlamlari */}
      <rect width="300" height="375" fill="#f7e3c3" />
      <rect y="120" width="300" height="60" fill="#f4d5aa" />
      <rect y="180" width="300" height="52" fill="#f0c792" />
      {/* Quyosh: sahifa ochilganda dengizdan ko'tariladi */}
      <g className="yr-sunrise">
        <g className="yr-sun">
          <circle cx="150" cy="236" r="78" fill="#e0a43a" />
          <circle cx="150" cy="236" r="58" fill="#e8b850" />
          <circle cx="150" cy="236" r="38" fill="#f2cf76" />
          {/* Quyoshni kesib o'tgan chiziqlar */}
          <g fill="#f0c792">
            <rect x="60" y="196" width="180" height="3" />
            <rect x="60" y="208" width="180" height="5" />
            <rect x="60" y="221" width="180" height="7" />
          </g>
        </g>
      </g>
      {/* Livan tog'lari */}
      <path d="M0 236 L 0 214 L 34 200 L 62 210 L 96 192 L 124 206 L 150 198 L 0 236 Z" fill="#c98a5c" />
      <path d="M300 236 L 300 206 L 262 192 L 230 204 L 204 196 L 176 212 L 158 218 L 300 236 Z" fill="#b8744a" />
      {/* Dengiz */}
      <rect y="236" width="300" height="139" fill="#24646b" />
      <rect y="236" width="300" height="5" fill="#1d5459" />
      {/* Quyosh aksi */}
      <g className="yr-glint" fill="#e8b850">
        <rect x="96" y="248" width="108" height="5" rx="2.5" />
        <rect x="112" y="262" width="76" height="4" rx="2" />
        <rect x="124" y="275" width="52" height="4" rx="2" />
        <rect x="134" y="288" width="32" height="3" rx="1.5" />
        <rect x="141" y="300" width="18" height="3" rx="1.5" />
      </g>
      <g fill="#3a7c80">
        <rect x="18" y="320" width="64" height="3" rx="1.5" />
        <rect x="210" y="336" width="72" height="3" rx="1.5" />
        <rect x="70" y="352" width="54" height="3" rx="1.5" />
      </g>
      {/* Uzoqdagi yelkanli qayiq */}
      <g className="yr-boat" fill="#3a2418">
        <path d="M222 232 L 244 232 L 240 238 L 226 238 Z" />
        <path d="M233 230 L 233 204 L 246 229 Z" fill="#fff4dc" />
        <rect x="232.4" y="203" width="1.2" height="29" />
      </g>
      {/* Qushlar */}
      <g fill="none" stroke="#3a2418" strokeWidth="1.3" strokeLinecap="round" className="yr-birds">
        <path d="M70 120 q 5 -5 10 0 q 5 -5 10 0" />
        <path d="M96 104 q 4 -4 8 0 q 4 -4 8 0" />
      </g>
    </svg>
  );
}

/** Patefon qo'li: aylanish o'qi (68,22) atrofida buriladi. */
export function Tonearm({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 90 260" className={className} aria-hidden="true">
      <circle cx="68" cy="22" r="18" fill="#2b221d" />
      <circle cx="68" cy="22" r="11" fill="#c9b79a" />
      <circle cx="68" cy="22" r="4" fill="#2b221d" />
      <rect x="62" y="-2" width="12" height="10" rx="2" fill="#4a3c33" />
      <path d="M68 22 L 66 196 Q 65 214, 48 226" fill="none" stroke="#d8cdb9" strokeWidth="5" strokeLinecap="round" />
      <path d="M68 22 L 66 196 Q 65 214, 48 226" fill="none" stroke="#a89a85" strokeWidth="1.4" strokeLinecap="round" />
      <g transform="translate(46 226) rotate(28)">
        <rect x="-10" y="-6" width="22" height="30" rx="3" fill="#2b221d" />
        <rect x="-4" y="20" width="9" height="8" rx="1.5" fill="#c2562b" />
      </g>
    </svg>
  );
}

/** Ikki osma yoyli chiroqlar girlyandasi: 14 ta lampochka (viewBox 400×120), uchlari yuqori chetga ilingan. */
const SWAGS = [
  [-4, 0, 98, 124, 200, 0],
  [200, 0, 302, 124, 404, 0],
] as const;
const BULBS = SWAGS.flatMap(([x0, y0, cx, cy, x1, y1]) =>
  [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92].map((t) => {
    const u = 1 - t;
    return { x: u * u * x0 + 2 * u * t * cx + t * t * x1, y: u * u * y0 + 2 * u * t * cy + t * t * y1 };
  })
);

/**
 * Kechki ayvondagi chiroqlar. Ko'ringanda chapdan o'ngga birin-ketin yonadi,
 * musiqa chalayotganda yorug'i qo'shiq ritmida (--beat) "nafas oladi".
 * Bittasi yonganidan keyin ikki marta lip-lip qilib oladi.
 */
export function Festoon({ className }: { className?: string }) {
  const glow = `yr-glow-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 400 120" className={className} data-beat aria-hidden="true">
      <defs>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#ffc860" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffc860" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d={SWAGS.map(([x0, y0, cx, cy, x1, y1], i) => `${i ? "" : `M${x0} ${y0} `}Q${cx} ${cy} ${x1} ${y1}`).join(" ")}
        fill="none"
        stroke="#0b2429"
        strokeWidth="1.6"
      />
      {BULBS.map(({ x, y }, i) => (
        <g key={i} className={`yr-bulb${i === 10 ? " yr-bulb--flicker" : ""}`} style={{ "--i": i } as CSSProperties}>
          <g className="yr-bulb-on">
            <circle className="yr-bulb-halo" cx={x} cy={y + 10} r="17" fill={`url(#${glow})`} />
          </g>
          <rect x={x - 2.2} y={y - 1} width="4.4" height="6" rx="1" fill="#0b2429" />
          <ellipse className="yr-bulb-glass" cx={x} cy={y + 10} rx="4.2" ry="5.2" />
        </g>
      ))}
    </svg>
  );
}

/** Derazadagi temir panjaraning o'zi, kechki sahna uchun: kenglik bo'yicha takrorlanadi. */
export function BalconyRail({ className }: { className?: string }) {
  const id = `yr-rail-${useId().replace(/:/g, "")}`;
  return (
    <svg className={className} width="100%" height="46" aria-hidden="true">
      <defs>
        <pattern id={id} width="23" height="46" patternUnits="userSpaceOnUse">
          <path d="M0 6 V44" stroke="currentColor" strokeWidth="2" />
          <circle cx="11.5" cy="25" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="100%" height="46" fill={`url(#${id})`} />
      <rect width="100%" height="4" y="3" fill="currentColor" />
      <rect width="100%" height="4" y="42" fill="currentColor" />
    </svg>
  );
}
