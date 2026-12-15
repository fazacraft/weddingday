import { useState } from "react";
import { Link } from "react-router-dom";
import { SiteFooter, SiteHeader } from "../platform/SiteChrome";
import { TemplateThumb } from "../platform/TemplateThumb";
import { PLink } from "../platform/ui";
import { TEMPLATE_LIST } from "../templates/registry";
import { PAYMENT_CONTACT, PAYMENT_PRICE, SITE_DOMAIN, SUPPORT_BOT, TRIAL_DEVICE_LIMIT } from "../lib/site";
import { withBase } from "../lib/base";
import { ShowcaseMarquee, ShowcaseMarqueePlaceholder, useShowcase } from "../platform/Showcase";

const COUNT_WORDS = ["", "Bitta", "Ikkita", "Uchta", "To'rtta", "Beshta", "Oltita", "Yettita", "Sakkizta"];
/** Shablonlar soni o'zgarsa sarlavha o'zi yangilanadi: "To'rtta shablon" */
const TEMPLATES_HEADING = `${COUNT_WORDS[TEMPLATE_LIST.length] ?? `${TEMPLATE_LIST.length} ta`} shablon`;

/*
 * Matnlar backend services/seo.ts dagi bosh sahifa nusxasi bilan bir xil ma'noda
 * turishi kerak (JS'siz o'qiydigan botlar uchun). Bu yerda o'zgarsa, u yerda ham.
 */
const STEPS = [
  { title: "Shablonni tanlang", text: "Har bir shablonni oldindan mehmon ko'zi bilan jonli ko'rib chiqing." },
  { title: "Ma'lumotlarni kiriting", text: "Ismlar, sana, to'yxona, dastur, rasm va musiqa. Hammasi o'ng tomonda jonli ko'rinadi." },
  { title: "To'lovni qiling", text: `Narxi ${PAYMENT_PRICE}. Kartaga o'tkazib, chekni shu saytga yuklaysiz. Chek tekshirilgach taklifnoma faollashtiriladi.` },
  { title: "Havolani yuboring", text: `Mehmonlarga ${SITE_DOMAIN}/sizning-ismingiz havolasini Telegram, Instagram yoki QR kod orqali yuborasiz.` },
];


/** Narx blokidagi ro'yxat: 39 000 so'mga aniq nimalar kiradi (hammasi mahsulotda bor). */
const INCLUDED = [
  "Tanlangan shablonning barcha bo'limlari: dastur, xarita, sanoq, 6 tagacha rasm, musiqa",
  "Ismli havolalar: 500 tagacha mehmon, kim ochgani va javobi bilan",
  "Javoblar va tilaklar kabinetda, xohlasangiz Telegram'da ham",
  "Video taklifnoma: 1080×1920 MP4, Instagram va Telegram uchun",
  "QR kod va to'yona (karta raqami) bo'limi",
  "Havola muddatsiz ishlaydi",
];

const FAQ = [
  {
    q: "To'lov qanday qilinadi?",
    a: `Narxi ${PAYMENT_PRICE}, bir taklifnoma uchun bir marta to'lanadi. Taklifnomani to'ldirib "Nashr qilish"ni bosgach, kabinetingizda karta raqami chiqadi. Summani o'tkazib, chekni (rasm yoki PDF) shu yerga yuklaysiz. Chek tekshirilgach havolangiz faollashtiriladi. Telegram shart emas.`,
  },
  {
    q: "To'lovdan oldin ko'rib chiqsa bo'ladimi?",
    a: `Ha. Shablonlarni va o'z taklifnomangizni yaratish jarayonida jonli ko'rasiz. Saqlagandan keyin havolani yaqinlaringizga ham ko'rsatishingiz mumkin: to'lovgacha u ${TRIAL_DEVICE_LIMIT} ta qurilmada ochiladi. To'lov tasdiqlangach cheklov olinadi, havola o'zgarmaydi.`,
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
    a: `Kabinetdagi "Ismli havolalar" bo'limiga mehmonlar ismini har qatorga bittadan yozing. Har biriga alohida havola va tayyor xabar matni chiqadi: taklifnoma mehmonni "Hurmatli Akmal aka" deb kutib oladi. Tez yo'li ham bor: havolaning oxiriga ?name= va ismni qo'shing, masalan ${SITE_DOMAIN}/mirodil-jasmina?name=Akmal aka.`,
  },
];

/** Hero: mehmon taklifnomani ochganda ko'radigan uch ekran (haqiqiy "Osmon" taklifnomasidan). */
const GUEST_STEPS = [
  {
    title: "Ismi bilan kutib oladi",
    text: "Har bir mehmonga alohida havola: taklifnoma \"Assalomu alaykum, hurmatli Akmal aka\" deb ochiladi.",
    alt: "Taklifnoma mehmonni ismi bilan kutib olmoqda",
  },
  {
    title: "Sana, sanoq va manzil",
    text: "To'ygacha qolgan kun-soatlar, to'yxona, Google va Yandex xarita tugmalari, dastur va rasmlar.",
    alt: "Taklifnomada to'y sanasi va to'ygacha qolgan vaqt",
  },
  {
    title: "Kelishini bildiradi",
    text: "Mehmon bir bosishda javob beradi. Javob kabinetingizga, xohlasangiz Telegram'ga ham keladi.",
    alt: "Taklifnomadagi javob formasi: Albatta kelaman yoki Kela olmayman",
  },
];

/**
 * Shablonlarning ochilgan birinchi ekrani (telefonda, haqiqiy demo sahifadan
 * olingan skrinshot). Yangi shablon qo'shilsa, rasmi bo'lmaguncha CSS miniatyura chiqadi.
 */
const TEMPLATE_SHOTS = new Set(["osmon", "anor", "atirgul", "bog"]);
const shot = (key: string) => withBase(`/assets/landing/${key}.webp`);

export function LandingPage() {
  const showcase = useShowcase(12);
  return (
    <div className="min-h-screen bg-ivory">
      <SiteHeader />

      {/* ── Hero: taklif va mehmon nimani ko'rishi — uch qadam, haqiqiy taklifnoma ekranlari ── */}
      <section className="overflow-hidden border-b border-ink/10">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 lg:pb-20 lg:pt-14">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-14">
            <h1 className="font-display text-[44px] font-semibold leading-[1.02] tracking-tight text-ink sm:text-6xl lg:text-[68px]">
              To'yingizga munosib taklifnoma bitta havolada.
            </h1>
            <div>
              <p className="max-w-xl text-lg leading-relaxed text-ink/70">
                Shablonni tanlaysiz, ismlar va sanani kiritasiz, mehmonlarga esa bitta havola yuborasiz.
                Ularning javoblari va tilaklari kabinetingizda yig'iladi.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
                <PLink to="/yaratish" size="lg">
                  Taklifnoma yaratish
                </PLink>
                <a
                  href="#shablonlar"
                  className="text-base font-semibold text-ink underline decoration-ink/25 underline-offset-[6px] transition-colors hover:decoration-ink"
                >
                  Shablonlarni ko'rish
                </a>
              </div>
              <p className="mt-5 text-sm text-ink/55">
                {PAYMENT_PRICE}, bir taklifnoma uchun bir marta. Ro'yxatdan o'tish faqat nashr qilganda.
              </p>
            </div>
          </div>

          <p className="mt-14 text-sm font-semibold text-ink/55">Mehmon havolani ochganda:</p>
          <ol className="-mx-4 mt-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-8 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            {GUEST_STEPS.map((step, i) => (
              <li key={step.title} className="w-[68%] shrink-0 snap-center sm:w-auto">
                <div className="mx-auto max-w-[270px]">
                  <Phone src={withBase(`/assets/landing/hero-${i + 1}.webp`)} alt={step.alt} eager={i === 0} />
                </div>
                <h3 className="mx-auto mt-5 max-w-[270px] text-[15px] font-bold text-ink">
                  <span className="mr-1.5 tabular-nums text-ink/40">{i + 1}.</span>
                  {step.title}
                </h3>
                <p className="mx-auto mt-1 max-w-[270px] text-sm leading-relaxed text-ink/65">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Beluga arts: juftliklarning haqiqiy taklifnomalari ── */}
      <section id="namunalar" className="scroll-mt-20 pt-16 sm:pt-20">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-6">
          <div>
            <h2 className="font-display text-4xl font-semibold text-ink sm:text-5xl">Beluga arts</h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink/65">
              Juftliklar biz bilan yaratgan haqiqiy taklifnomalar. Istalganini oching: mehmonlar uni aynan shunday ko'radi.
            </p>
          </div>
          {showcase.total > 0 && (
            <Link to="/namunalar" className="shrink-0 text-sm font-semibold text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
              Barcha namunalar ({showcase.total})
            </Link>
          )}
        </div>
        <div className="mt-8">
          {showcase.items.length > 0 ? (
            <ShowcaseMarquee items={showcase.items} />
          ) : (
            <ShowcaseMarqueePlaceholder loading={!showcase.loaded} />
          )}
        </div>
      </section>

      {/* ── Qanday ishlaydi: haqiqiy konstruktor va to'rt qadam ── */}
      <section id="qanday" className="scroll-mt-20 border-y border-ink/10 bg-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
          <figure className="order-2 lg:order-1">
            {/* Kompyuterda: to'liq konstruktor — chapda savollar, o'ngda jonli ko'rinish */}
            <div className="hidden overflow-hidden rounded-2xl border border-ink/10 bg-ivory shadow-[0_30px_60px_-40px_rgba(31,26,23,0.45)] sm:block">
              <img
                src={withBase("/assets/landing/builder.webp")}
                alt="Taklifnoma konstruktori: chapda ismlar yoziladi, o'ngdagi telefonda taklifnoma shu ismlar bilan ko'rinadi"
                width={1600}
                height={1012}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full"
              />
            </div>
            {/* Telefonda: konstruktorning mobil ekrani, telefon ramkasida */}
            <div className="mx-auto max-w-[270px] sm:hidden">
              <Phone src={withBase("/assets/landing/builder-m.webp")} alt="Konstruktor telefonda: ismlar va tadbir turi" />
            </div>
            <figcaption className="mt-4 text-center text-sm text-ink/55 sm:mt-3 sm:text-left">
              <span className="sm:hidden">Konstruktor telefonda ham ishlaydi. «Ko'rish» tugmasi taklifnomani ochib ko'rsatadi.</span>
              <span className="hidden sm:inline">Konstruktor: chapda yozgan ismlaringiz o'ngdagi taklifnomada darhol ko'rinadi.</span>
            </figcaption>
          </figure>
          <div className="order-1 lg:order-2">
            <h2 className="font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">Qanday ishlaydi</h2>
            <ol className="mt-8 border-b border-ink/10">
              {STEPS.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[1.75rem_1fr] gap-x-2 border-t border-ink/10 py-4">
                  <span className="pt-0.5 text-sm font-semibold tabular-nums text-ink/40">{i + 1}.</span>
                  <div>
                    <h3 className="text-[15px] font-bold text-ink">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink/65">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── Shablonlar ── */}
      <section id="shablonlar" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{TEMPLATES_HEADING}</h2>
            <p className="max-w-sm text-[15px] leading-relaxed text-ink/65">
              Har birini mehmon ko'radigan holida oching: musiqasi, animatsiyasi va barcha bo'limlari bilan.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {TEMPLATE_LIST.map((tpl) => (
              <article key={tpl.key} className="group">
                <Link to={`/shablonlar/${tpl.key}`} className="block" aria-label={`${tpl.name} shablonini ko'rish`}>
                  <div className="relative aspect-[9/16] overflow-hidden rounded-2xl border border-ink/10 bg-sand transition-transform duration-300 group-hover:-translate-y-1">
                    {TEMPLATE_SHOTS.has(tpl.key) ? (
                      <img
                        src={shot(tpl.key)}
                        alt={`${tpl.name} shabloni telefonda`}
                        width={560}
                        height={1212}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <TemplateThumb template={tpl.key} className="h-full w-full" />
                    )}
                  </div>
                </Link>
                <h3 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-[28px]">{tpl.name}</h3>
                <p className="mt-1 text-sm leading-snug text-ink/60">{tpl.tagline}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
                  <Link to={`/shablonlar/${tpl.key}`} className="text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
                    Ko'rish
                  </Link>
                  <Link to={`/yaratish?shablon=${tpl.key}`} className="text-rose hover:text-rose-dark">
                    Shu bilan yaratish
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Kabinet: egasi nimalarni ko'radi — haqiqiy kabinet sahifalari ── */}
      <OwnerCabinet />

      {/* ── Narx: bitta narx va unga nimalar kiradi ── */}
      <section id="tolov" className="scroll-mt-20 border-b border-ink/10">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">Narx</h2>
            <p className="mt-6 font-display text-6xl font-semibold tabular-nums text-ink sm:text-7xl">{PAYMENT_PRICE}</p>
            <p className="mt-2 text-[15px] text-ink/65">bir taklifnoma uchun, bir marta. Obuna yo'q.</p>
            <div className="mt-8 max-w-md space-y-3 text-[15px] leading-relaxed text-ink/70">
              <p>
                To'lov kartaga o'tkazma bilan: "Nashr qilish"ni bosgach, kabinetda karta raqami chiqadi. Summani o'tkazib,
                chekni o'sha yerga yuklaysiz. Chek tekshirilgach havola ochiladi.
              </p>
              <p>
                To'lovgacha havolani yaqinlaringizga ko'rsatishingiz mumkin: u {TRIAL_DEVICE_LIMIT} ta qurilmada ochiladi.
              </p>
              <p>
                Savol bo'lsa, Telegram'da yozing:{" "}
                <a href={`https://t.me/${SUPPORT_BOT}`} target="_blank" rel="noreferrer" className="font-semibold text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
                  @{SUPPORT_BOT}
                </a>
              </p>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink">Narxga kiradi</h3>
            <ul className="mt-4 border-b border-ink/10">
              {INCLUDED.map((item) => (
                <li key={item} className="flex gap-3 border-t border-ink/10 py-4 text-[15px] leading-relaxed text-ink/80">
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0 text-rose" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m3 8.5 3 3 7-7" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm leading-relaxed text-ink/55">
              Taklifnomani o'zingiz yasashga vaqt bo'lmasa, biz yasab beramiz:{" "}
              <a href={`https://t.me/${PAYMENT_CONTACT}`} target="_blank" rel="noreferrer" className="font-semibold text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
                @{PAYMENT_CONTACT}
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* ── Savollar ── */}
      <section id="savollar" className="scroll-mt-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">Ko'p so'raladigan savollar</h2>
          <div className="border-b border-ink/10">
            {FAQ.map((f) => (
              <details key={f.q} className="group border-t border-ink/10 py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[17px] font-semibold text-ink">
                  {f.q}
                  <span aria-hidden="true" className="mt-0.5 text-xl font-normal leading-none text-ink/40 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-2xl pr-8 text-[15px] leading-relaxed text-ink/65">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Yakun ── */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="flex flex-col justify-between gap-8 border-t border-ink/15 pt-12 sm:flex-row sm:items-end">
          <div>
            <h2 className="max-w-2xl font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
              Ismlaringizni yozing va taklifnoma qanday chiqishini ko'ring.
            </h2>
            <p className="mt-4 text-[15px] text-ink/65">Ro'yxatdan o'tmasdan boshlaysiz, to'lov faqat nashr qilganda.</p>
          </div>
          <PLink to="/yaratish" size="lg" className="shrink-0">
            Taklifnoma yaratish
          </PLink>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Phone({ src, alt, eager = false }: { src: string; alt: string; eager?: boolean }) {
  return (
    <div className="rounded-[2.2rem] bg-ink p-[7px] shadow-[0_40px_70px_-35px_rgba(31,26,23,0.6)] sm:rounded-[2.6rem] sm:p-2">
      <div className="overflow-hidden rounded-[1.8rem] bg-ivory sm:rounded-[2.15rem]">
        <img
          src={src}
          alt={alt}
          width={560}
          height={1212}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="block aspect-[9/19.5] h-auto w-full object-cover object-top"
        />
      </div>
    </div>
  );
}

/** Kabinet bo'limlari: rasmlar haqiqiy kabinetdan (desktop va telefon uchun alohida). */
const OWNER_TABS = [
  {
    key: "umumiy",
    label: "Umumiy",
    title: "Hammasi bir qarashda",
    text: "Taklifnoma necha marta ochilgani, nechta odam kelishi, kim kela olmasligi va to'ygacha necha kun qolgani. Telegram xabarlari ham shu yerdan ulanadi.",
  },
  {
    key: "mehmonlar",
    label: "Mehmonlar",
    title: "Kim keladi va necha kishi",
    text: "Har bir javob: mehmon ismi, keladimi yoki yo'qmi, necha kishi bilan va qachon javob bergani. Tepada jami kelayotganlar soni.",
  },
  {
    key: "havolalar",
    label: "Ismli havolalar",
    title: "Har bir mehmonga o'z havolasi",
    text: "Ismlarni ro'yxat qilib kiritasiz, har biriga havola va tayyor xabar matni chiqadi. Kim ochgani va kim javob bergani belgilanib boradi.",
  },
  {
    key: "tilaklar",
    label: "Tilaklar",
    title: "Mehmonlar tilaklari",
    text: "Hamma tilaklar bir joyda, yangisi tepada. Keraksizini o'chirsangiz, mehmonlar sahifasidan ham yo'qoladi.",
  },
  {
    key: "ulashish",
    label: "Ulashish va QR",
    title: "Havola, QR kod va video",
    text: "Havolani Telegram yoki WhatsApp'da yuborasiz, QR kodni bosma taklifnomaga qo'yasiz. Video taklifnomani stories uchun yuklab olasiz.",
  },
  {
    key: "telegram",
    label: "Telegram",
    title: "Javoblar Telegram'ga ham keladi",
    text: "Botni kabinetdan bir bosishda ulaysiz. Har bir yangi javob va tilak darhol xabar bo'lib keladi, to'y arafasida esa kim kelishi haqida qisqa xulosa.",
  },
] as const;

type OwnerTabKey = (typeof OWNER_TABS)[number]["key"];

function OwnerCabinet() {
  const [active, setActive] = useState<OwnerTabKey>("umumiy");
  const tab = OWNER_TABS.find((t) => t.key === active) ?? OWNER_TABS[0];
  return (
    <section id="kabinet" className="scroll-mt-20 bg-ink text-ivory">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-5 lg:grid-cols-[1fr_1fr] lg:items-end lg:gap-14">
          <h2 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">Kabinetingizda nimalar bor</h2>
          <p className="max-w-lg text-[15px] leading-relaxed text-ivory/70">
            Taklifnoma egasi ko'radigan sahifa. Quyidagi rasmlar haqiqiy kabinetdan: bo'limlarni bosib ko'ring.
          </p>
        </div>

        <div role="tablist" aria-label="Kabinet bo'limlari" className="-mx-4 mt-10 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
          {OWNER_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={t.key === active}
              onClick={() => setActive(t.key)}
              className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${
                t.key === active ? "bg-ivory text-ink" : "text-ivory/70 ring-1 ring-ivory/20 hover:text-ivory hover:ring-ivory/40"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-3 lg:grid-cols-[1fr_1fr] lg:gap-14">
          <h3 className="font-display text-2xl font-semibold sm:text-3xl">{tab.title}</h3>
          <p className="max-w-lg text-[15px] leading-relaxed text-ivory/70">{tab.text}</p>
        </div>

        {/* Balandlik rasmga qarab; uzun ro'yxatlar (mehmonlar) yuqori chegarada kesiladi */}
        <div role="tabpanel" className="mt-6 max-h-[520px] overflow-hidden rounded-2xl bg-ivory p-3 text-ink sm:max-h-[600px] sm:p-6">
          {tab.key === "telegram" ? (
            <TelegramMessages />
          ) : (
            <picture key={tab.key}>
              <source media="(min-width: 640px)" srcSet={withBase(`/assets/landing/kabinet/${tab.key}.webp`)} />
              <img
                src={withBase(`/assets/landing/kabinet/${tab.key}-m.webp`)}
                alt={`Kabinet: ${tab.label}`}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full"
              />
            </picture>
          )}
        </div>
      </div>
    </section>
  );
}

/** Bot egasiga yuboradigan xabarlar (backend services/ownerNotify.ts matnlari, namunaviy ma'lumot bilan). */
const BOT_MESSAGES = [
  {
    title: "Yangi javob · Doniyor & Hilola",
    lines: ["Akmal aka va oilasi: keladi, 4 kishi (ismli havola orqali)", "", "Hozircha: 22 kishi keladi, 3 kishi kela olmaydi (13 ta javob)."],
    time: "16:54",
  },
  {
    title: "Yangi tilak · Doniyor & Hilola",
    lines: ["Gulnora opa:", "Doniyor va Hilola, baxtli bo'linglar! Oilangiz mustahkam, uyingiz doim to'kin bo'lsin."],
    time: "18:20",
  },
  {
    title: "Ertaga to'y · Doniyor & Hilola",
    lines: ["Soat 18:00, Oqsaroy", "", "Keladi: 22 kishi", "Kela olmaydi: 3 kishi", "Javoblar: 13 ta, tilaklar: 4 ta"],
    time: "18:00",
  },
];

function TelegramMessages() {
  return (
    <div className="-m-3 flex flex-col gap-3 bg-[#e7ebe3] p-4 sm:-m-6 sm:p-8">
      <p className="text-center text-xs font-semibold text-ink/50">@{SUPPORT_BOT}</p>
      {BOT_MESSAGES.map((m) => (
        <div key={m.title} className="max-w-md rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[14px] leading-relaxed text-ink shadow-sm">
          <p className="font-bold">{m.title}</p>
          <div className="mt-1.5 text-ink/80">
            {m.lines.map((line, i) => (line ? <p key={i}>{line}</p> : <div key={i} className="h-2" />))}
          </div>
          <p className="mt-1 text-right text-[11px] text-ink/40">{m.time}</p>
        </div>
      ))}
    </div>
  );
}
