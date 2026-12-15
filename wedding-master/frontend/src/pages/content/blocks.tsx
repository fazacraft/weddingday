import { ReactNode, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { buttonClass } from "../../platform/ui";
import type { Block, Crumb, Span } from "./types";

const UZ_MONTHS = [
  "yanvar", "fevral", "mart", "aprel", "may", "iyun",
  "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr",
];

/** "2026-11-20" → "2026-yil 20-noyabr" (backend content/html.ts bilan bir xil) */
export function formatUzDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return y && m && d ? `${y}-yil ${d}-${UZ_MONTHS[m - 1]}` : date;
}

const isExternal = (href: string) => /^https?:\/\//.test(href);

/** Sayt ichidagi havola — router orqali, tashqisi — yangi oynada. */
export function SmartLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (isExternal(href)) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={href} className={className}>
      {children}
    </Link>
  );
}

const LINK = "font-semibold text-rose underline decoration-rose/30 underline-offset-4 transition-colors hover:decoration-rose";

export function Spans({ spans }: { spans: Span[] }) {
  return (
    <>
      {spans.map((s, i) =>
        typeof s === "string" ? (
          s
        ) : "b" in s ? (
          <strong key={i} className="font-semibold text-ink">
            {s.b}
          </strong>
        ) : (
          <SmartLink key={i} href={s.href} className={LINK}>
            {s.a}
          </SmartLink>
        )
      )}
    </>
  );
}

const TEXT = "text-[17px] leading-[1.75] text-ink/75";

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "h2":
      return (
        <h2 id={block.id} className="mt-12 scroll-mt-20 font-display text-[28px] font-semibold leading-tight text-ink sm:text-[32px]">
          {block.text}
        </h2>
      );
    case "h3":
      return <h3 className="mt-8 text-lg font-bold text-ink">{block.text}</h3>;
    case "p":
      return (
        <p className={`mt-4 ${TEXT}`}>
          <Spans spans={block.spans} />
        </p>
      );
    case "ul":
    case "ol": {
      const List = block.type;
      return (
        <List
          className={`mt-4 space-y-2.5 pl-6 ${TEXT} ${
            block.type === "ul" ? "list-disc marker:text-rose/50" : "list-decimal marker:font-semibold marker:text-ink/45"
          }`}
        >
          {block.items.map((item, i) => (
            <li key={i} className="pl-1">
              <Spans spans={item} />
            </li>
          ))}
        </List>
      );
    }
    case "note":
      return (
        <div className="mt-6 rounded-2xl border border-ink/10 bg-sand/40 px-5 py-4 text-[15px] leading-relaxed text-ink/75">
          <Spans spans={block.spans} />
        </div>
      );
    case "table":
      return (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-ink/10 bg-white">
          <table className="w-full text-left text-[13px] sm:text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-sand/40">
                {block.head.map((h, i) => (
                  <th key={i} scope="col" className="px-3 py-3 font-semibold text-ink sm:px-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) =>
                    c === 0 ? (
                      <th key={c} scope="row" className="px-3 py-3 align-top font-semibold text-ink/80 sm:px-4">
                        {cell}
                      </th>
                    ) : (
                      <td key={c} className="px-3 py-3 align-top leading-relaxed text-ink/65 sm:px-4">
                        {cell}
                      </td>
                    )
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "facts":
      return (
        <dl className="mt-8 grid gap-px overflow-hidden rounded-3xl border border-ink/10 bg-ink/10 sm:grid-cols-3">
          {block.items.map((f) => (
            <div key={f.label} className="bg-white p-6">
              <dt className="text-sm text-ink/55">{f.label}</dt>
              <dd className="mt-2 font-display text-[28px] font-semibold leading-tight text-ink">{f.value}</dd>
              <dd className="mt-1 text-sm leading-relaxed text-ink/55">{f.text}</dd>
            </div>
          ))}
        </dl>
      );
    case "cta":
      return (
        <div className="mt-14 rounded-3xl bg-ink px-6 py-10 text-center text-ivory sm:px-10">
          <h2 className="font-display text-3xl font-semibold">{block.title}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ivory/60">{block.text}</p>
          <SmartLink href={block.href} className={buttonClass("secondary", "md", "mt-6")}>
            {block.label}
          </SmartLink>
        </div>
      );
  }
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </>
  );
}

/** Joriy sahifadan yuqoridagi bo'limlar: "Bosh sahifa / Maqolalar" */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  const parents = crumbs.slice(0, -1);
  if (parents.length === 0) return null;
  return (
    <nav aria-label="Yo'l" className="text-sm text-ink/45">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {parents.map((c, i) => (
          <li key={c.path} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            <Link to={c.path} className="hover:text-ink">
              {c.name}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Clipboard API bo'lmasa (eski brauzer, http) — yashirin textarea orqali. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      onClick={async () => setCopied(await copyText(text))}
      className={buttonClass(copied ? "primary" : "secondary", "sm")}
    >
      <span aria-live="polite">{copied ? "Nusxa olindi" : "Nusxa olish"}</span>
    </button>
  );
}
