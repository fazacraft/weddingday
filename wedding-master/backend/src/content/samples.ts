import { cta, h2, ul } from './markup';
import type { ContentContext, ContentPage, SampleSection } from './types';

/*
 * /matnlar — taklifnoma matni namunalari. Har bir matn builder'dagi
 * "Taklif matni" maydoniga to'g'ridan-to'g'ri qo'yiladigan bo'lsin: sana,
 * vaqt va manzil taklifnomada alohida chiqadi, shuning uchun matnda yo'q.
 */

const SECTIONS: SampleSection[] = [
  {
    id: 'nikoh-toyi',
    title: "Nikoh to'yi",
    intro:
      "Asosiy to'y kechasi uchun. Matn ota-ona nomidan yoki kelin-kuyovning o'zi nomidan yozilishi mumkin, ikkalasini aralashtirmang.",
    samples: [
      {
        tone: 'Rasmiy',
        text:
          "Farzandlarimizning nikoh to'yi munosabati bilan beriladigan to'y oqshomiga Sizni oilangiz bilan taklif etamiz. Tashrifingiz biz uchun katta hurmat bo'ladi.",
      },
      {
        tone: 'Samimiy',
        text:
          "Hayotimizdagi eng muhim kunlardan birini yaqinlarimiz davrasida nishonlamoqchimiz. Shu kuni siz ham yonimizda bo'lsangiz, quvonchimiz ikki barobar bo'ladi. To'yimizga kelishingizni intizorlik bilan kutamiz.",
      },
      {
        tone: 'Qisqa',
        text: "Sizni nikoh to'yimizga taklif qilamiz. Bu quvonchli kunni siz bilan birga o'tkazishni istaymiz.",
      },
      {
        tone: 'Duo bilan',
        text:
          "Alloh taoloning izni bilan farzandlarimiz oila qurmoqda. Ushbu xayrli kunda duoyi xayringizni olish uchun Sizni to'y marosimimizga taklif etamiz. Alloh barchamizni shunday shodiyonalarda jam qilsin.",
      },
    ],
  },
  {
    id: 'fotiha-toyi',
    title: "Fotiha to'yi",
    intro:
      "Ikki oila quda bo'lishini e'lon qiladigan marosim. Odatda ota-ona nomidan yoziladi, duo qatori ayniqsa o'rinli.",
    samples: [
      {
        tone: 'Rasmiy',
        text:
          "Farzandimizning fotiha to'yi munosabati bilan dasturxonimizga Sizni taklif etamiz. Ikki oila yaqinlashadigan bu kunda duolaringiz biz uchun qadrli.",
      },
      {
        tone: 'Samimiy',
        text:
          "Ikki oila quda bo'lish niyatida bir dasturxon atrofida jamlanmoqda. Shu quvonchli kunda yaqinlarimiz orasida sizni ham ko'rishni xohlaymiz. Fotiha to'yiga marhamat qiling!",
      },
      {
        tone: 'Qisqa',
        text: "Farzandimizning fotiha to'yiga Sizni oilangiz bilan taklif qilamiz. Kelib, duo qilib ketsangiz, xursand bo'lamiz.",
      },
      {
        tone: 'Duo bilan',
        text:
          "Alloh taoloning marhamati bilan farzandimizga munosib juft topildi. Fotiha to'yimizda oq fotihangizni berib, duo qilishingizni so'raymiz. Yaratgan yoshlarning baxtini bersin.",
      },
    ],
  },
  {
    id: 'kelin-salom',
    title: 'Kelin salom',
    intro:
      "To'ydan keyin kelinni qarindosh va qo'shnilar bilan tanishtirish marosimi. Taklif odatda kuyov tomonidan, oila nomidan bo'ladi.",
    samples: [
      {
        tone: 'Rasmiy',
        text:
          "O'g'limizning nikoh to'yidan so'ng o'tkaziladigan kelin salom marosimiga Sizni taklif etamiz. Kelinimizning salomini olib, duo qilib ketishingizni so'raymiz.",
      },
      {
        tone: 'Samimiy',
        text:
          "Xonadonimizga yangi kelin tushdi. Uni yaqinlarimiz, qarindosh va qo'shnilarimiz bilan tanishtirish uchun kelin salom marosimini o'tkazmoqchimiz. Kelinimizga oq yo'l tilab, salomini olishga marhamat qiling.",
      },
      {
        tone: 'Qisqa',
        text: "Kelin salom marosimimizga taklif qilamiz. Kelinimizning salomini olgani keling!",
      },
      {
        tone: 'Duo bilan',
        text:
          "Alloh nasib etib, uyimizga kelin tushdi. Kelin salom kuni duoyingizni olishni niyat qildik. Yaratgan yoshlarga ahillik va baxt bersin, xonadonimiz fayzli bo'lsin.",
      },
    ],
  },
  {
    id: 'qiz-bazmi',
    title: 'Qiz bazmi',
    intro:
      "To'y oldidan kelin dugonalari va yaqinlari bilan o'tkazadigan bazm. Bu yerda matn kelinning o'zi nomidan ham, onasi nomidan ham yozilishi mumkin.",
    samples: [
      {
        tone: 'Rasmiy',
        text:
          "Qizimizning to'yi oldidan beriladigan qiz bazmiga Sizni taklif etamiz. Uzatilayotgan qizimizni yaqinlari davrasida xursand qilaylik.",
      },
      {
        tone: 'Kelin nomidan',
        text:
          "Qizlik davrimning so'nggi bazmini eng yaqin dugonalarim bilan o'tkazmoqchiman. Kuladigan, raqs tushadigan va uzoq eslab yuradigan kechamiz bo'lsin. Sizni intizorlik bilan kutaman!",
      },
      {
        tone: 'Qisqa',
        text: "Qiz bazmimga taklif qilaman! Sizsiz bazm to'kis bo'lmaydi.",
      },
      {
        tone: 'Duo bilan',
        text:
          "Qizimizni oq yo'lga kuzatish oldidan qiz bazmi beryapmiz. Dugonalari va yaqinlari davrasida bir kecha xursandchilik qilib, duo bilan uzataylik. Sizni ham shu davrada ko'rishni istaymiz.",
      },
    ],
  },
  {
    id: 'sunnat-toyi',
    title: "Sunnat to'yi",
    intro:
      "O'g'il bolaning sunnat to'yi. Matn ota-ona nomidan yoziladi, xohlasangiz o'g'lingizning ismini ham qo'shing.",
    samples: [
      {
        tone: 'Rasmiy',
        text:
          "O'g'limizning sunnat to'yi munosabati bilan o'tkaziladigan to'y marosimiga Sizni oilangiz bilan lutfan taklif etamiz. Tashrifingiz biz uchun hurmat va quvonchdir.",
      },
      {
        tone: 'Samimiy',
        text:
          "O'g'limiz katta yigit bo'lib qoldi! Uning sunnat to'yini qarindosh va do'stlarimiz bilan birga nishonlamoqchimiz. Bu quvonchli kunda sizni ham yonimizda ko'rishni xohlaymiz.",
      },
      {
        tone: 'Qisqa',
        text: "O'g'limizning sunnat to'yiga marhamat qiling. Sizni kutamiz!",
      },
      {
        tone: 'Duo bilan',
        text:
          "Alloh taolo nasib etib, o'g'limizning sunnat to'yini o'tkazmoqdamiz. Ushbu xayrli kunda duolaringiz bilan bizga hamroh bo'lishingizni so'raymiz. Yaratgan farzandlarimizni o'z panohida asrasin.",
      },
    ],
  },
  {
    id: 'nahorgi-osh',
    title: 'Nahorgi osh',
    intro:
      "To'y kuni yoki undan oldin erta tongda tortiladigan osh, asosan erkaklar uchun. Taklifnomada vaqtni aniq ko'rsating: mehmon ertalab qaysi soatda kelishini bilishi kerak.",
    samples: [
      {
        tone: 'Rasmiy',
        text:
          "Farzandimizning nikoh to'yi munosabati bilan tortiladigan nahorgi oshga Sizni taklif etamiz. Dasturxonimizga tashrif buyurishingizni so'raymiz.",
      },
      {
        tone: 'Samimiy',
        text:
          "To'y oldidan ota-bobolarimiz udumiga ko'ra nahorgi osh beryapmiz. Bir dasturxon atrofida jamlanib, osh yeb, duo qilsak, to'yimiz yanada fayzli bo'ladi. Sizni ham kutib qolamiz.",
      },
      {
        tone: 'Qisqa',
        text: 'Nahorgi oshimizga marhamat qiling. Ertalab sizni kutamiz!',
      },
      {
        tone: 'Duo bilan',
        text:
          "O'g'limizning to'yi munosabati bilan nahorgi osh tortmoqdamiz. Oshimizdan tatib, yoshlarning haqiga duo qilib ketishingizni so'raymiz. Alloh to'ylarimizni muborak qilsin.",
      },
    ],
  },
  {
    id: 'beshik-toyi',
    title: "Beshik to'yi",
    intro:
      "Farzand tug'ilgach, chaqaloqni beshikka belash munosabati bilan beriladigan to'y. Taklif ota-ona yoki bobo-buvi nomidan bo'lishi mumkin.",
    samples: [
      {
        tone: 'Rasmiy',
        text:
          "Farzandimizning beshik to'yi munosabati bilan dasturxon yozmoqdamiz. Ushbu quvonchli marosimga Sizni oilangiz bilan taklif etamiz.",
      },
      {
        tone: 'Samimiy',
        text:
          "Oilamizda chaqaloq dunyoga keldi, endi uni beshikka belash vaqti! Beshik to'yini yaqinlarimiz davrasida o'tkazib, bu quvonchni siz bilan baham ko'rmoqchimiz. Kelsangiz, xursand bo'lamiz.",
      },
      {
        tone: 'Qisqa',
        text: "Nevaramizning beshik to'yiga taklif qilamiz. Kelib, chaqaloqni duo qilib keting!",
      },
      {
        tone: 'Duo bilan',
        text:
          "Alloh bizga farzand ato etdi, shukronasiga beshik to'yi beryapmiz. Chaqalog'imizni duo qilib, quvonchimizga sherik bo'lishingizni so'raymiz. Yaratgan uni sog'-salomat, umri uzoq qilsin.",
      },
    ],
  },
];

export function samplesPage(_ctx: ContentContext): ContentPage {
  const total = SECTIONS.reduce((n, s) => n + s.samples.length, 0);
  return {
    kind: 'samples',
    path: '/matnlar',
    title: "Taklifnoma matni namunalari: nikoh, fotiha, sunnat to'yi | Beluga",
    description:
      `Nikoh to'yi, fotiha to'yi, kelin salom, qiz bazmi, sunnat to'yi, nahorgi osh va beshik to'yi uchun ${total} ta tayyor ` +
      'taklifnoma matni. Nusxalab, o\'zingizga moslang.',
    h1: "To'y taklifnomasi matni namunalari",
    lead:
      "Har bir marosim uchun to'rttadan matn: rasmiy, samimiy, qisqa va duo bilan. Yoqqanini nusxalab, taklifnomangizdagi " +
      '"Taklif matni" maydoniga qo\'ying va o\'zingizga moslab o\'zgartiring.',
    breadcrumbs: [
      { name: 'Bosh sahifa', path: '/' },
      { name: 'Matn namunalari', path: '/matnlar' },
    ],
    updated: '2026-11-20',
    sections: SECTIONS,
    blocks: [
      h2('Matnni qanday ishlatish kerak', 'qanday-ishlatish'),
      ul(
        'Beluga\'da matn "Matn" qadamidagi "Taklif matni" maydoniga qo\'yiladi. Bo\'sh qator qoldirsangiz, yangi xatboshi boshlanadi.',
        'Sana, vaqt va to\'yxona taklifnomada alohida chiqadi, ularni matnga yozish shart emas. Aks holda sana o\'zgarsa, matnda eskisi qolib ketishi mumkin.',
        'Murojaat ("Hurmatli mehmonimiz!", "Aziz va qadrdon insonimiz!" kabi) taklifnomada alohida qatorda turadi va "Murojaat sarlavhasi" maydoniga yoziladi. Shuning uchun namunalar murojaatsiz berilgan.',
        'Mehmonga ismi bilan murojaat qilish uchun matnni o\'zgartirish shart emas: kabinetdagi "Ismli havolalar" bo\'limidan olingan havola mehmonni ismi bilan o\'zi kutib oladi.',
        'Matnni qanday tuzish va qaysi xatolardan qochish haqida: [taklifnoma matnini qanday yozish kerak](/maqolalar/taklifnoma-matni-yozish).'
      ),
      cta(
        'Matnni tanladingizmi?',
        "Shablonni tanlang, ma'lumotlarni kiriting va matnni qo'ying. To'lov faqat nashr qilishda so'raladi.",
        '/yaratish',
        'Taklifnoma yaratish'
      ),
    ],
  };
}

/** llms.txt va boshqa joylar uchun: bo'limlar ro'yxati */
export const SAMPLE_SECTIONS = SECTIONS;
