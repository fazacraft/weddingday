import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { SiteFooter, SiteHeader } from "../platform/SiteChrome";
import { PhoneFrame } from "../platform/PhoneFrame";
import { TemplateThumb } from "../platform/TemplateThumb";
import { Eyebrow, PLink } from "../platform/ui";
import { TEMPLATE_LIST } from "../templates/registry";
import { PAYMENT_PRICE, SITE_DOMAIN, SUPPORT_BOT } from "../lib/site";
import { withBase } from "../lib/base";
import { ShowcaseGrid, useShowcase } from "../platform/Showcase";

const COUNT_WORDS = ["", "Bitta", "Ikkita", "Uchta", "To'rtta", "Beshta", "Oltita", "Yettita", "Sakkizta"];
/** Shablonlar soni o'zgarsa sarlavha o'zi yangilanadi: "To'rtta shablon" */
const TEMPLATES_HEADING = `${COUNT_WORDS[TEMPLATE_LIST.length] ?? `${TEMPLATE_LIST.length} ta`} shablon`;

const STEPS = [
  { n: "01", title: "Shablonni tanlang", text: "Har bir shablonni oldindan mehmon ko'zi bilan jonli ko'rib chiqing." },
  { n: "02", title: "Ma'lumotlarni kiriting", text: "Ismlar, sana, to'yxona, dastur, rasm va musiqa. Hammasi o'ng tomonda jonli ko'rinadi." },
  { n: "03", title: "To'lovni qiling", text: `Narxi ${PAYMENT_PRICE}. Kartaga o'tkazib, chekni shu saytga yuklaysiz. Chek tekshirilgach taklifnoma faollashtiriladi.` },
  { n: "04", title: "Havolani yuboring", text: `Mehmonlarga ${SITE_DOMAIN}/sizning-ismingiz havolasini Telegram, Instagram yoki QR kod orqali yuborasiz.` },
];

const FEATURES = [
  { title: "Shaxsiy havola", text: "Har bir juftlik o'z manzilini oladi. Band yoki bo'shligini darhol ko'rsatamiz." },
  { title: "Mehmon ismi bilan", text: "Havolaga ?name=Akmal qo'shsangiz, taklifnoma mehmonga ismi bilan murojaat qiladi." },
  { title: "Kelaman / kelolmayman", text: "Mehmonlar javob beradi, siz kabinetda nechta odam kelishini ko'rasiz." },
  { title: "Tilaklar devori", text: "Tabriklar real vaqtda paydo bo'ladi. Keraksizini kabinetdan o'chirasiz." },
  { title: "Xarita va sanoq", text: "Google va Yandex xarita tugmalari, to'ygacha qolgan kun-soatlar." },
  { title: "Musiqa va rasm", text: "O'z qo'shig'ingiz va suratingizni yuklang yoki shablonnikini qoldiring." },
];

const FAQ = [
  {
    q: "To'lov qanday qilinadi?",
    a: `Narxi ${PAYMENT_PRICE}, bir taklifnoma uchun bir marta to'lanadi. Taklifnomani to'ldirib "Nashr qilish"ni bosgach, kabinetingizda karta raqami chiqadi. Summani o'tkazib, chekni (rasm yoki PDF) shu yerga yuklaysiz. Chek tekshirilgach havolangiz faollashtiriladi. Telegram shart emas.`,
  },
  {
    q: "To'lovdan oldin ko'rib chiqsa bo'ladimi?",
    a: "Ha. Shablonlarni va o'z taklifnomangizni yaratish jarayonida jonli ko'rasiz. Mehmonlarga ochiladigan havola esa to'lov tasdiqlangach ishlaydi.",
  },
  {
    q: "Havolani keyin o'zgartirsa bo'ladimi?",
    a: "Ha, kabinetdagi tahrirlash bo'limidan. Faqat eski havolani yuborgan mehmonlarga yangisini qayta jo'natishni unutmang.",
  },
  {
    q: "Ro'yxatdan o'tmasdan boshlasa bo'ladimi?",
    a: "Ha. Taklifnomani to'ldirib, natijani ko'rib chiqasiz. Kirish faqat nashr qilish paytida so'raladi, qoralamangiz yo'qolmaydi.",
  },
  {
    q: "Mehmon ismini qanday qo'shaman?",
    a: `Havolaning oxiriga ?name= va ismni qo'shing: ${SITE_DOMAIN}/mirodil-jasmina?name=Akmal aka.`,
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-ivory">
      <SiteHeader />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
          <div>
            <Eyebrow>Onlayn to'y taklifnomasi</Eyebrow>
            <h1 className="mt-4 font-display text-[44px] font-semibold leading-[1.02] tracking-tight text-ink sm:text-6xl lg:text-[68px]">
              To'yingizga munosib
              <br />
              taklifnoma bitta havolada.
            </h1>
            <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-ink/60">
              Shablonni tanlaysiz, ismlar va sanani kiritasiz, mehmonlarga esa bitta havola yuborasiz.
              Ularning javoblari va tilaklari kabinetingizda yig'iladi.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <PLink to="/yaratish" size="lg">
                Taklifnoma yaratish
                <span aria-hidden="true">→</span>
              </PLink>
              <a href="#shablonlar" className="inline-flex h-14 items-center justify-center rounded-full px-7 text-base font-semibold text-ink/70 hover:text-ink">
                Shablonlarni ko'rish
              </a>
            </div>

            <div className="mt-10 inline-flex items-center rounded-full border border-ink/10 bg-white px-5 py-2 shadow-sm">
              <span className="font-mono text-[13px] text-ink/50 sm:text-sm">
                {SITE_DOMAIN}/<span className="font-semibold text-ink">mirodil-jasmina</span>
              </span>
            </div>
          </div>

          <div className="relative mx-auto h-[520px] w-full max-w-[440px]">
            <motion.div
              className="absolute right-0 top-6 w-[230px] rotate-6"
              initial={{ opacity: 0, y: 40, rotate: 12 }}
              animate={{ opacity: 1, y: 0, rotate: 6 }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.15 }}
            >
              <PhoneFrame className="h-[470px]">
                <TemplateThumb template="anor" groom="Feruz" bride="Dilfuza" date="29.10.2026" className="h-full w-full" />
              </PhoneFrame>
            </motion.div>
            <motion.div
              className="absolute left-0 top-0 w-[240px] -rotate-3"
              initial={{ opacity: 0, y: 40, rotate: -8 }}
              animate={{ opacity: 1, y: 0, rotate: -3 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <PhoneFrame className="h-[490px]">
                <TemplateThumb template="bog" className="h-full w-full" />
              </PhoneFrame>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Qanday ishlaydi ── */}
      <section id="qanday" className="scroll-mt-20 border-y border-ink/5 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="max-w-xl font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
            Qanday ishlaydi
          </h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="bg-white p-7">
                <span className="font-display text-4xl font-semibold text-rose/80">{s.n}</span>
                <h3 className="mt-4 text-lg font-bold text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/55">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Shablonlar ── */}
      <section id="shablonlar" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{TEMPLATES_HEADING}</h2>
            <p className="max-w-sm text-sm leading-relaxed text-ink/55">
              Har bir shablonni mehmon ko'radigan holida ochib ko'ring: musiqasi, animatsiyasi va barcha bo'limlari bilan.
            </p>
          </div>

          {/* 4 ta bo'lsa 2×2, 3 ga bo'linsa katta ekranda 3 ustun */}
          <div className={`mt-12 grid gap-6 md:grid-cols-2 ${TEMPLATE_LIST.length % 3 === 0 ? "lg:grid-cols-3" : ""}`}>
            {TEMPLATE_LIST.map((tpl) => (
              <article key={tpl.key} className="group overflow-hidden rounded-[2rem] border border-ink/10 bg-white">
                <Link to={`/shablonlar/${tpl.key}`} className="block">
                  <TemplateThumb
                    template={tpl.key}
                    date={tpl.demo?.date?.split("-").reverse().join(".")}
                    className="h-[340px] w-full transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </Link>
                <div className="p-7">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-3xl font-semibold text-ink">{tpl.name}</h3>
                    <div className="flex -space-x-1.5">
                      {tpl.palette.map((c) => (
                        <span key={c} className="h-5 w-5 rounded-full border-2 border-white" style={{ background: c }} />
                      ))}
                    </div>
                  </div>
                  <p className="mt-1 text-sm font-medium text-rose">{tpl.tagline}</p>
                  <p className="mt-3 text-sm leading-relaxed text-ink/55">{tpl.description}</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <PLink to={`/yaratish?shablon=${tpl.key}`} size="sm">
                      Shu shablon bilan yaratish
                    </PLink>
                    <PLink to={`/shablonlar/${tpl.key}`} variant="secondary" size="sm">
                      ▶ Ko'rish
                    </PLink>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Namunalar (admin tanlagan tayyor taklifnomalar) ── */}
      <ShowcaseSection />

      {/* ── Imkoniyatlar ── */}
      <section className="bg-ink text-ivory">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="max-w-xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Taklifnoma ichida nimalar bor
          </h2>
          {/* Ikonka va kartochkasiz oddiy ro'yxat: har qator ingichka chiziq bilan ajratilgan */}
          <dl className="mt-10 grid gap-x-14 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="border-t border-ivory/15 py-6">
                <dt className="font-display text-2xl font-semibold">{f.title}</dt>
                <dd className="mt-2 max-w-md text-[15px] leading-relaxed text-ivory/60">{f.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── To'lov ── */}
      <section id="tolov" className="scroll-mt-20 px-4 pt-20 sm:px-6">
        <div className="mx-auto grid max-w-6xl items-center gap-8 rounded-[2rem] border border-ink/10 bg-white p-7 sm:p-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
              To'lov saytning o'zida
            </h2>
            <ol className="mt-6 flex flex-col gap-3 text-[15px] leading-relaxed text-ink/70">
              <li>Narxi: <b className="text-ink">{PAYMENT_PRICE}</b>, bir taklifnoma uchun bir marta.</li>
              <li><b className="text-ink">1.</b> Taklifnomani to'ldirib, "Nashr qilish"ni bosing.</li>
              <li><b className="text-ink">2.</b> Kabinetingizda chiqqan kartaga summani o'tkazing.</li>
              <li><b className="text-ink">3.</b> Chekni (rasm yoki PDF) shu sahifaga yuklang. <b className="text-ink">Bu majburiy</b>.</li>
              <li><b className="text-ink">4.</b> Chek tekshirilgach taklifnoma faollashtiriladi va havola kabinetingizda paydo bo'ladi.</li>
            </ol>
          </div>
          <div className="flex flex-col items-start gap-3 rounded-3xl bg-sand/50 p-6 lg:items-center lg:text-center">
            <TelegramLogo className="h-14 w-14" />
            <p className="font-display text-2xl font-semibold text-ink">@{SUPPORT_BOT}</p>
            <p className="text-sm text-ink/55">Savol bo'lsa, yozing</p>
            <a
              href={`https://t.me/${SUPPORT_BOT}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex h-12 items-center rounded-full bg-[#229ED9] px-6 text-sm font-semibold text-white hover:opacity-90"
            >
              Telegramda yozish
            </a>
          </div>
        </div>
      </section>

      <section id="savollar" className="scroll-mt-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
            Ko'p so'raladigan savollar
          </h2>
          <div className="divide-y divide-ink/10 border-y border-ink/10">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold text-ink">
                  {f.q}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-ink/15 text-ink/50 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 pr-10 text-sm leading-relaxed text-ink/60">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="px-4 pb-20 sm:px-6">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-rose px-6 py-16 text-center text-ivory sm:px-12">
          <img src={withBase("/templates/anor/pomegranate-vine.svg")} alt="" className="pointer-events-none absolute -left-10 top-1/2 h-[140%] -translate-y-1/2 opacity-10 invert" />
          <img src={withBase("/templates/anor/pomegranate-vine.svg")} alt="" className="pointer-events-none absolute -right-10 top-1/2 h-[140%] -translate-y-1/2 -scale-x-100 opacity-10 invert" />
          <h2 className="relative font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Avval to'ldirib ko'ring, to'lov keyin.
          </h2>
          <p className="relative mx-auto mt-4 max-w-md text-ivory/75">
            Ro'yxatdan o'tmasdan boshlaysiz. Natija yoqsa, nashr qilasiz.
          </p>
          <Link
            to="/yaratish"
            className="relative mt-8 inline-flex h-14 items-center gap-2 rounded-full bg-ivory px-8 font-semibold text-rose transition-transform hover:scale-[1.03]"
          >
            Taklifnoma yaratish <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

/** Telegram'ning rasmiy belgisi (ko'k doira ichida oq qog'oz samolyot). */
function TelegramLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} role="img" aria-label="Telegram">
      <circle cx="12" cy="12" r="12" fill="#229ED9" />
      <path
        fill="#fff"
        d="M16.906 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
      />
    </svg>
  );
}

/** Mijozlarning tayyor taklifnomalari — nashr qilinganlarning hammasi (egasi yoki admin yashirmagan bo'lsa). */
function ShowcaseSection() {
  const { items, total, loaded } = useShowcase(8);
  if (!loaded || items.length === 0) return null;
  return (
    <section id="namunalar" className="scroll-mt-20 border-t border-ink/5 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Eyebrow>Namunalar</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-semibold text-ink sm:text-5xl">Beluga arts</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink/55">
            Juftliklar biz bilan yaratgan haqiqiy taklifnomalar. Istalganini ochib, mehmon ko'radigan holida ko'ring.
            Sizniki ham shunday bo'ladi.
          </p>
        </div>
        <div className="mt-12">
          <ShowcaseGrid items={items} />
        </div>
        {total > items.length && (
          <div className="mt-10 flex justify-center">
            <PLink to="/namunalar" variant="secondary">
              Barchasini ko'rish →
            </PLink>
          </div>
        )}
      </div>
    </section>
  );
}
