import {
  PARTNER_COMMISSION,
  PARTNER_DISCOUNT,
  PARTNER_PRICE,
  partnerEarnings,
  partnerSavings,
  PAYMENT_CONTACT,
  PAYMENT_PRICE,
  tg,
} from './facts';
import { cta, h2, h3, ol, p, ul } from './markup';
import type { ContentContext, ContentPage } from './types';

/*
 * /hamkorlik — fotostudiya, to'yxona, tashkilotchi va blogerlar uchun.
 * Summalar business.ts'dagi PARTNER_DEFAULT_* dan hisoblanadi.
 */

const EXAMPLE_CLIENTS = 10;

export function partnerPage({ host }: ContentContext): ContentPage {
  return {
    kind: 'doc',
    path: '/hamkorlik',
    title: "Hamkorlik dasturi: to'y taklifnomasi uchun promo-kod | Beluga",
    description:
      "Fotostudiya, to'yxona, tadbir tashkilotchilari va blogerlar uchun: mijozingiz " +
      `${PARTNER_DISCOUNT} chegirma oladi, siz har bir to'langan taklifnomadan ${PARTNER_COMMISSION} olasiz.`,
    h1: 'Hamkorlik dasturi',
    lead:
      "Fotostudiya, to'yxona, tadbir tashkilotchisi yoki bloger bo'lsangiz, mijozlaringizga Beluga'ni tavsiya qiling. " +
      "Ular taklifnomani arzonroq oladi, siz esa har bir to'langan taklifnomadan haq olasiz.",
    breadcrumbs: [
      { name: 'Bosh sahifa', path: '/' },
      { name: 'Hamkorlik', path: '/hamkorlik' },
    ],
    blocks: [
      {
        type: 'facts',
        items: [
          { label: "Mijozingiz to'laydi", value: PARTNER_PRICE, text: `odatdagi ${PAYMENT_PRICE} o'rniga` },
          { label: 'Siz olasiz', value: PARTNER_COMMISSION, text: "har bir to'langan va faollashtirilgan taklifnoma uchun" },
          { label: 'Hisob-kitob', value: 'Oyiga bir marta', text: "so'rovingiz bo'yicha bank kartangizga" },
        ],
      },

      h2('Qanday ishlaydi'),
      ol(
        `**Bizga yozing.** Telegram'da ${tg(PAYMENT_CONTACT)} ga o'zingiz haqingizda qisqacha yozing: qayerda ishlaysiz, mijozlaringiz kimlar. Sizga alohida kod beramiz.`,
        `**Kodni mijozlarga bering.** Ikki yo'l bor: maxsus havola ${host}/?hamkor=KOD yoki mijoz kodni kabinetdagi to'lov bosqichida promo-kod sifatida kiritadi. Havola orqali kirgan mijozning brauzeri kodni 30 kun eslab qoladi: shu muddatda yaratgan taklifnomasiga chegirma o'zi qo'llanadi.`,
        `**Mijoz chegirma bilan to'laydi.** Kod qo'llansa, narx ${PAYMENT_PRICE} o'rniga ${PARTNER_PRICE} bo'ladi.`,
        `**Haqingiz yoziladi.** Administrator to'lovni tasdiqlab, taklifnoma faollashgach, hisobingizga ${PARTNER_COMMISSION} qo'shiladi.`,
        "**Pulni olasiz.** Oyiga bir marta, so'rovingiz bo'yicha, yig'ilgan summani bank kartangizga o'tkazamiz."
      ),

      h2('Kimlar uchun'),
      ul(
        "**Fotostudiyalar.** To'yni suratga olish bo'yicha kelishayotgan juftlikka taklifnomani ham tavsiya qilasiz.",
        "**To'yxonalar.** Joy band qilgan oilaga manzili, xaritasi va dasturi bilan taklifnoma kerak bo'ladi. Kodni bron haqidagi xabarga qo'shib qo'ying.",
        "**Tadbir tashkilotchilari.** Mijozga kodli havolani yuborasiz, mehmonlar javobini esa juftlik o'z kabinetida kuzatadi.",
        "**Blogerlar.** To'y, oila yoki shahar hayoti haqida yozsangiz, obunachilaringizga chegirma kodini ulashing."
      ),

      h2('Hisob-kitob misoli'),
      p(
        `Bir oyda sizning kodingiz bilan ${EXAMPLE_CLIENTS} ta taklifnoma to'lanib, faollashtirilsa, sizga ` +
          `${partnerEarnings(EXAMPLE_CLIENTS)} o'tkaziladi. Mijozlaringiz esa jami ${partnerSavings(EXAMPLE_CLIENTS)} tejaydi.`
      ),

      h2('Savollar'),
      h3('Haq qachon yoziladi?'),
      p(
        "Faqat to'lov tasdiqlanib, taklifnoma faollashtirilganda. Chek yuklanmagan yoki rad etilgan taklifnoma uchun haq " +
          'yozilmaydi.'
      ),
      h3("Nechta mijoz to'laganini qanday bilaman?"),
      p("Bizga yozsangiz, kodingiz bilan to'langan taklifnomalar soni va hisobingizdagi summani aytamiz."),
      h3("Shartlar boshqacha bo'lishi mumkinmi?"),
      p("Ko'p mijoz olib keladigan hamkorlar bilan chegirma va haq miqdorini alohida kelishish mumkin."),
      h3('Boshqa qoidalar-chi?'),
      p("Hamkor orqali kelgan mijozlarga ham umumiy [foydalanish shartlari](/shartlar) amal qiladi."),

      cta('Hamkor bo\'lish', "Telegram'da yozing, sizga kod beramiz.", `https://t.me/${PAYMENT_CONTACT}`, 'Telegramda yozish'),
    ],
  };
}
