import { ReactNode, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { PAYMENT_CONTACT, SITE_NAME, SUPPORT_BOT, TG_CHANNEL } from "../lib/site";
import { buttonClass, PLink } from "./ui";
import { withBase } from "../lib/base";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2.5 ${className}`}>
      <img
        src={withBase("/brand/beluga-cat.jpg")}
        alt=""
        className="h-9 w-9 rounded-full object-cover ring-2 ring-rose/15"
      />
      <span className="font-display text-2xl font-semibold tracking-tight text-ink">{SITE_NAME}</span>
    </Link>
  );
}

/** "Buyurtma berish" — taklifnomani biz tayyorlab beramiz: Telegram'da bizga yoziladi. */
const ORDER_URL = `https://t.me/${PAYMENT_CONTACT}`;

export function SiteHeader() {
  const { user, logout } = useAuth();
  const { pathname, search, hash } = useLocation();
  const [open, setOpen] = useState(false);
  // Kirgandan keyin shu sahifaga qaytadi (kirish sahifasining o'zi kabinetga yuboradi)
  const loginTo = `/kirish?next=${encodeURIComponent(pathname + search + hash)}`;

  const nav = [
    { href: withBase("/#shablonlar"), label: "Shablonlar" },
    { href: withBase("/#namunalar"), label: "Namunalar" },
    { href: withBase("/#tolov"), label: "Narx" },
    { href: withBase("/#savollar"), label: "Savollar" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-ivory/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink/65">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="hover:text-ink transition-colors">
              {n.label}
            </a>
          ))}
        </nav>

        <div className="hidden sm:flex items-center gap-2">
          {user ? (
            <>
              {user.isAdmin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `px-3 text-sm font-semibold ${isActive ? "text-rose" : "text-rose/70 hover:text-rose"}`
                  }
                >
                  Admin
                </NavLink>
              )}
              <NavLink
                to="/kabinet"
                className={({ isActive }) =>
                  `px-3 text-sm font-semibold ${isActive ? "text-ink" : "text-ink/60 hover:text-ink"}`
                }
              >
                Kabinet
              </NavLink>
              <button onClick={logout} className="px-3 text-sm text-ink/50 hover:text-ink">
                Chiqish
              </button>
            </>
          ) : (
            <Link to={loginTo} className="px-3 text-sm font-semibold text-ink/70 hover:text-ink">
              Kirish
            </Link>
          )}
          {/* Admin o'ziga buyurtma bermaydi — tor ekranda sarlavha sig'masin */}
          {!user?.isAdmin && (
            <a href={ORDER_URL} target="_blank" rel="noreferrer" className="hidden whitespace-nowrap px-3 text-sm font-semibold text-ink/70 hover:text-ink lg:inline">
              Buyurtma berish
            </a>
          )}
          <PLink to="/yaratish" size="sm" className="whitespace-nowrap">
            Taklifnoma yaratish
          </PLink>
        </div>

        <button
          className="sm:hidden grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5"
          onClick={() => setOpen((o) => !o)}
          aria-label="Menyu"
          aria-expanded={open}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <div className="sm:hidden border-t border-ink/5 bg-ivory px-4 pb-5 pt-3 flex flex-col gap-1" onClick={() => setOpen(false)}>
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="py-2.5 text-[15px] text-ink/70">
              {n.label}
            </a>
          ))}
          {user ? (
            <>
              {user.isAdmin && <Link to="/admin" className="py-2.5 text-[15px] font-semibold text-rose">Admin</Link>}
              <Link to="/kabinet" className="py-2.5 text-[15px] font-semibold text-ink">Kabinet</Link>
              <button onClick={logout} className="py-2.5 text-left text-[15px] text-ink/50">Chiqish</button>
            </>
          ) : (
            <Link to={loginTo} className="py-2.5 text-[15px] font-semibold text-ink">Kirish</Link>
          )}
          <PLink to="/yaratish" className="mt-2 w-full">Taklifnoma yaratish</PLink>
          <a href={ORDER_URL} target="_blank" rel="noreferrer" className={buttonClass("secondary", "md", "w-full")}>
            Buyurtma berish
          </a>
        </div>
      )}
    </header>
  );
}

/** Pastki havolalar (backend content/html.ts → FOOTER_LINKS bilan bir xil — JS'siz ko'rinish uchun) */
const FOOTER_LINKS = [
  { to: "/matnlar", label: "Matn namunalari" },
  { to: "/maqolalar", label: "Maqolalar" },
  { to: "/hamkorlik", label: "Hamkorlik" },
  { to: "/shartlar", label: "Foydalanish shartlari" },
  { to: "/maxfiylik", label: "Maxfiylik siyosati" },
];

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-sm font-bold text-ink">{title}</p>
      <ul className="mt-3 space-y-2 text-sm text-ink/60">{children}</ul>
    </div>
  );
}

const footerLink = "hover:text-ink transition-colors";

export function SiteFooter() {
  return (
    <footer className="border-t border-ink/10 bg-sand/40">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-9 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-10 md:py-12">
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink/60">
            Onlayn to'y taklifnomalari. Toshkent.
          </p>
        </div>
        <FooterColumn title="Sayt">
          <li><a href={withBase("/#shablonlar")} className={footerLink}>Shablonlar</a></li>
          <li><Link to="/namunalar" className={footerLink}>Namunalar</Link></li>
          {FOOTER_LINKS.slice(0, 2).map((l) => (
            <li key={l.to}><Link to={l.to} className={footerLink}>{l.label}</Link></li>
          ))}
        </FooterColumn>
        <FooterColumn title="Bog'lanish">
          <li><a href={`https://t.me/${SUPPORT_BOT}`} target="_blank" rel="noreferrer" className={footerLink}>Telegram bot</a></li>
          <li><a href={`https://t.me/${TG_CHANNEL}`} target="_blank" rel="noreferrer" className={footerLink}>Telegram kanal</a></li>
          <li><a href={ORDER_URL} target="_blank" rel="noreferrer" className={footerLink}>Buyurtma berish</a></li>
          {FOOTER_LINKS.slice(2, 3).map((l) => (
            <li key={l.to}><Link to={l.to} className={footerLink}>{l.label}</Link></li>
          ))}
        </FooterColumn>
        <FooterColumn title="Hujjatlar">
          {FOOTER_LINKS.slice(3).map((l) => (
            <li key={l.to}><Link to={l.to} className={footerLink}>{l.label}</Link></li>
          ))}
        </FooterColumn>
      </div>
      <div className="border-t border-ink/10">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-ink/45 sm:px-6">{SITE_NAME} · {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
