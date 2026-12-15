import {
  EVENT_TITLES,
  formatSum,
  PAYMENT_PRICE,
  SUPPORT_BOT,
  templateCount,
  templateNamesText,
  TRIAL_DEVICE_LIMIT,
} from './facts';
import { PARTNER_DEFAULT_DISCOUNT } from '../services/business';
import { cta, h2, h3, note, ol, p, table, ul } from './markup';
import type { Block, ContentContext } from './types';

/*
 * /maqolalar/<slug> — foydali maqolalar. Faqat mahsulotda haqiqatan bor
 * imkoniyatlar tilga olinadi; narx va chegaralar facts.ts'dan keladi.
 */

export interface ArticleSource {
  slug: string;
  /** Sahifa sarlavhasi (h1) */
  h1: string;
  /** <title> */
  title: string;
  description: string;
  lead: string;
  published: string;
  updated: string;
  blocks: (ctx: ContentContext) => Block[];
}

const CREATE: ArticleSource = {
  slug: 'elektron-taklifnoma-yaratish',
  h1: 'Elektron taklifnoma qanday yaratiladi',
  title: "Elektron taklifnoma qanday yaratiladi: qadamma-qadam yo'riqnoma | Beluga",
  description:
    `Onlayn to'y taklifnomasini Beluga'da yaratish tartibi: shablon tanlash, ism, sana va manzilni kiritish, ` +
    `to'lov (${PAYMENT_PRICE}) va havolani mehmonlarga yuborish.`,
  lead:
    "Elektron taklifnoma o'z havolasi bo'lgan kichik sahifa. Mehmon uni telefonida ochadi va to'y sanasi, manzil, " +
    "dastur hamda javob berish tugmasini bir joyda ko'radi. Quyida uni Beluga'da boshidan oxirigacha qanday " +
    "tayyorlashni ko'rsatamiz.",
  published: '2026-11-20',
  updated: '2026-11-20',
  blocks: ({ host }) => [
    h2('Boshlashdan oldin nimalarni tayyorlab qo\'yish kerak'),
    p(
      "Hammasini yaratish jarayonida ham kiritsa bo'ladi, lekin quyidagilar oldindan qo'l ostida bo'lsa, ish tezroq bitadi:"
    ),
    ul(
      'Kuyov va kelin ismi, mehmonlar qanday tanisa, shu ko\'rinishda.',
      "To'y sanasi va boshlanish vaqti.",
      "To'yxona nomi, manzili va mo'ljal (masalan, \"metro yonida\").",
      "To'yxonaning Google Maps yoki Yandex xaritadagi havolasi.",
      "To'y dasturi, agar uni ko'rsatmoqchi bo'lsangiz: soat va nima bo'lishi.",
      'Kelin-kuyov surati va galereya uchun 6 tagacha rasm. Bu ixtiyoriy.',
      "Taklifnomada yangrashini istagan qo'shiq. Bu ham ixtiyoriy."
    ),

    h2('1. Shablonni tanlang'),
    p(
      `Beluga'da hozir ${templateCount()} ta shablon bor: ${templateNamesText()}. Bosh sahifadagi "Ko'rish" tugmasi ` +
        "shablonni mehmon ko'radigan holida, musiqa va animatsiyasi bilan ochadi. Yoqqanini tanlab, " +
        '"Shu shablon bilan yaratish"ni bosing. Shablonni keyin kabinetdan ham almashtirsa bo\'ladi.'
    ),

    h2("2. Ma'lumotlarni kiriting"),
    p(
      "Yaratish sahifasi bir necha qisqa qadamdan iborat. Har bir o'zgarish yonidagi ko'rinishda darhol aks etadi, " +
        "shuning uchun natijani to'ldirib borayotganda ko'rib turasiz."
    ),
    h3('Ismlar va tadbir'),
    p(
      `Birinchi qadamda kuyov va kelin ismini yozasiz. Keyin tadbir nomini tanlaysiz: ${EVENT_TITLES.join(', ')}. ` +
        "Ro'yxatda yo'q marosim bo'lsa (masalan, nahorgi osh yoki beshik to'yi), nomini o'zingiz yozasiz."
    ),
    h3('Sana va manzil'),
    p(
      "Sana va boshlanish vaqtini kiritasiz: taklifnomada to'ygacha qolgan kun va soatlar sanog'i o'zi chiqadi. " +
        "Manzil qadamida to'yxona nomi, manzil va mo'ljalni yozasiz."
    ),
    p(
      'Xarita havolasini olish uchun telefoningizdagi Google Maps yoki Yandex xaritada to\'yxonani toping, "Ulashish"ni ' +
        'bosing va havolani nusxalab, tegishli maydonga qo\'ying. Shunda mehmon taklifnomadagi "Google xarita" yoki ' +
        '"Yandex xarita" tugmasini bosib, yo\'lni darhol ko\'radi.'
    ),
    h3('Matn va dastur'),
    p(
      '"Matn" qadamida uchta maydon bor: ismlar ostida chiqadigan qisqa taklif jumlasi, murojaat sarlavhasi ' +
        '(masalan, "Aziz va qadrdon insonimiz!") va asosiy taklif matni. Tayyor matn allaqachon yozilgan, uni ' +
        "qoldirishingiz yoki o'zgartirishingiz mumkin. Turli marosimlar uchun tayyor variantlar " +
        '[taklifnoma matni namunalari](/matnlar) sahifasida.'
    ),
    p(
      "Shu yerda to'y dasturini ham qo'shasiz: har bir band uchun vaqt va nom, masalan \"18:00 Mehmonlarni kutib olish\". " +
        "Bandlar vaqt bo'yicha o'zi saralanadi. Kerak bo'lsa, dress-kodni ham yozib qo'ying."
    ),
    h3('Rasm va musiqa'),
    p(
      "Kelin-kuyov suratini va galereya uchun 6 tagacha rasm yuklaysiz. Musiqani tayyor kutubxonadan tanlaysiz yoki " +
        "o'zingiznikini yuklaysiz. Bu qadam ixtiyoriy: rasm qo'ymasangiz, shablonning o'z bezagi qoladi."
    ),
    h3("Havola va bo'limlar"),
    p(
      `Oxirgi qadamda taklifnoma manzilini tanlaysiz, masalan ${host}/aziz-malika. Manzil band bo'lsa, sayt buni ` +
        "darhol ko'rsatadi. Shu yerda qaysi bo'limlar chiqishini belgilaysiz: tilaklar devori, mehmonlarning javobi va " +
        "to'yona uchun karta raqami. To'yona bo'limini yoqsangiz, karta raqami va karta egasining ismini yozasiz."
    ),
    p(
      "Nashr qilingan taklifnomalar saytdagi namunalar orasida ko'rsatilishi mumkin. Buni istamasangiz, shu qadamda " +
        "o'chirib qo'ying."
    ),

    h2('3. Hisobga kiring va nashr qiling'),
    p(
      "Yuqoridagi hamma qadamni ro'yxatdan o'tmasdan to'ldirasiz. Saqlash uchun hisobga kirasiz: email va parol bilan " +
        "yoki Google orqali. Kiritgan ma'lumotlaringiz bu paytda yo'qolmaydi. So'ng \"Nashr qilish\" tugmasini bosasiz."
    ),

    h2("4. To'lov va tasdiq"),
    p(
      `Narxi ${PAYMENT_PRICE}, bir taklifnoma uchun bir marta to'lanadi. "Nashr qilish"dan keyin kabinetingizda karta ` +
        "raqami va summa chiqadi. Pulni shu kartaga o'tkazasiz va to'lov chekini (rasm yoki PDF) o'sha sahifaga " +
        "yuklaysiz. Chekni administrator tekshiradi, tasdiqlagach taklifnoma faollashadi va havola hamma uchun ochiladi. " +
        "Hozircha Click yoki Payme orqali to'lov yo'q."
    ),
    p(
      `Hamkorimizdan promo-kod olgan bo'lsangiz, uni to'lov bosqichida kiriting: summa ${formatSum(PARTNER_DEFAULT_DISCOUNT)}ga kamayadi.`
    ),
    note(
      `To'lovdan oldin ham havolani yaqinlaringizga ko'rsatib, fikrini bilishingiz mumkin: saqlangan taklifnoma havolasi ` +
        `to'lovgacha ${TRIAL_DEVICE_LIMIT} ta qurilmada ochiladi. To'lov tasdiqlangach cheklov olinadi, havola esa o'zgarmaydi. ` +
        "Hamma mehmonga to'lov tasdiqlangandan keyin yuboring."
    ),

    h2('5. Havolani mehmonlarga yuboring'),
    p(
      'Tasdiqdan so\'ng kabinetdagi "Ulashish va QR" bo\'limida havola, Telegram va WhatsApp tugmalari hamda QR kod ' +
        "paydo bo'ladi. QR kodni bosma kartaga yoki stol kartochkasiga qo'yish mumkin. Shu yerda taklifnomaning video " +
        "variantini ham tayyorlab olasiz: MP4 fayl, 1080×1920 o'lchamda, Telegram va Instagram stories uchun qulay."
    ),
    p(
      'Mehmonga ismi bilan murojaat qilish uchun kabinetdagi "Ismli havolalar" bo\'limida har bir mehmonga alohida havola ' +
        "olasiz: u taklifnomani ochganda o'z ismini ko'radi, siz esa kim ochgani va kim javob berganini bilasiz. " +
        'Yuborish usullari haqida batafsil: ' +
        '[taklifnomani mehmonlarga qanday yuborish kerak](/maqolalar/taklifnomani-yuborish).'
    ),

    h2("Keyin nimani o'zgartirsa bo'ladi"),
    ul(
      "Matn, sana, manzil, rasm va musiqani kabinetdagi tahrirlash bo'limidan o'zgartirasiz. Mehmonlar havolani qayta ochganda yangi ma'lumotni ko'radi.",
      "Havolaning o'zini o'zgartirsangiz, eski havola ishlamay qoladi. Uni olgan mehmonlarga yangisini qayta jo'nating.",
      'Mehmonlarning javoblari "Mehmonlar" bo\'limida, tilaklar "Tilaklar" bo\'limida yig\'iladi. Keraksiz tilakni o\'chirasiz.',
      "Taklifnomaning muddati yo'q: o'zingiz o'chirmaguningizcha saqlanadi."
    ),
    cta(
      'Taklifnomani hozir boshlang',
      "Ro'yxatdan o'tmasdan to'ldirib ko'rasiz, to'lov faqat nashr qilishda.",
      '/yaratish',
      'Taklifnoma yaratish'
    ),
  ],
};

const TEXT: ArticleSource = {
  slug: 'taklifnoma-matni-yozish',
  h1: "To'y taklifnomasi matnini qanday yozish kerak",
  title: "To'y taklifnomasi matnini qanday yozish kerak: tuzilma va xatolar | Beluga",
  description:
    "Taklifnoma matnida nima bo'lishi kerak, uni kim nomidan va qanday ohangda yozish, ko'p uchraydigan xatolar va " +
    'tayyor namunalar.',
  lead:
    "Yaxshi taklifnoma matni qisqa bo'ladi: mehmon kim chaqirayotganini, qanday marosimga chaqirilayotganini bir " +
    "qarashda tushunadi. Quyida matnni qanday tuzish va qaysi xatolardan qochish haqida.",
  published: '2026-11-20',
  updated: '2026-11-20',
  blocks: ({ host }) => [
    h2("Matnda nima bo'lishi kerak"),
    p("Odatda taklifnoma matni to'rt qismdan iborat:"),
    ol(
      '**Murojaat.** "Hurmatli mehmonimiz!", "Aziz do\'stlarimiz!", "Qadrli qarindoshlarimiz!" kabi.',
      "**Sabab.** Qanday marosim va kimning to'yi: nikoh to'yi, fotiha to'yi, sunnat to'yi va hokazo.",
      '**Taklif.** "Sizni oilangiz bilan taklif etamiz", "marhamat qiling".',
      '**Yakun.** Bir jumlalik duo yoki samimiy so\'z: "Tashrifingiz biz uchun katta quvonch", "Alloh barchamizni yaxshi kunlarda jamlasin".'
    ),
    p(
      "Sana, vaqt va manzil ham bo'lishi shart, lekin elektron taklifnomada ular alohida bo'limda chiqadi. " +
        "Beluga'da sana, vaqt, to'yxona va xarita tugmalari o'z joyida ko'rsatiladi, shuning uchun matnning o'zida " +
        'ularni takrorlash shart emas. Murojaat ham alohida, "Murojaat sarlavhasi" maydonida turadi: asosiy matnni ' +
        'undan keyingi jumladan boshlang.'
    ),

    h2('Kim nomidan yozish kerak'),
    p(
      "An'anaga ko'ra taklifnoma ota-ona nomidan yoziladi: \"Farzandlarimizning nikoh to'yi munosabati bilan...\". " +
        "Bu ohang yoshi kattalar, qarindoshlar va ota-onaning tanishlari uchun mos. Mehmonlarning ko'pchiligi do'stlar " +
        "va hamkasblar bo'lsa, kelin-kuyov nomidan yozilgan samimiyroq matn tabiiyroq eshitiladi: " +
        '"To\'yimizni siz bilan birga nishonlamoqchimiz".'
    ),
    p(
      "Bitta matnda ikkalasini aralashtirmang. Matn boshida ota-ona gapirib, oxirida \"to'yimizga keling\" deyilsa, " +
        'kim chaqirayotgani tushunarsiz bo\'lib qoladi.'
    ),

    h2('Ohangni tanlang'),
    p("Uchta asosiy yo'l bor, qaysi biri to'g'ri degan qoida yo'q:"),
    ul(
      '**Rasmiy.** "Sizni" bosh harf bilan yoziladi, "taklif etamiz", "tashrifingiz" kabi so\'zlar ishlatiladi. Kattalar va katta to\'ylar uchun.',
      "**Samimiy.** Oddiy so'zlashuv tili, his-tuyg'u ko'proq. Do'stlar va tengdoshlar uchun.",
      "**Qisqa.** Ikki jumla. Taklifnomada sana, manzil va dastur alohida turgani uchun ko'pincha shuning o'zi yetarli."
    ),
    p(
      "Duo qatori o'zbek taklifnomasida tabiiy eshitiladi, ayniqsa fotiha to'yi, nahorgi osh va beshik to'yida. " +
        'Faqat uni bitta jumla bilan cheklang.'
    ),

    h2("Ko'p uchraydigan xatolar"),
    h3('Tarjima qilingan iboralar'),
    p(
      '"Siz taklif qilingansiz!" yoki "Sizni ko\'rishni umid qilamiz" kabi jumlalar boshqa tillardagi taklifnomalardan ' +
        "so'zma-so'z olingan va o'zbekchada g'alati eshitiladi. O'rniga o'zimizda qabul qilingan shakllarni ishlating: " +
        '"Sizni taklif qilamiz", "Kelishingizni intizorlik bilan kutamiz", "Tashrifingizdan xursand bo\'lamiz".'
    ),
    h3('Juda uzun matn'),
    p(
      "Mehmon taklifnomani telefonda, ko'pincha yo'l-yo'lakay ochadi. To'rt-besh jumladan uzun matn oxirigacha " +
        "o'qilmaydi. She'r qo'shmoqchi bo'lsangiz, to'rt qator yetarli."
    ),
    h3('Sanani matnga ham yozish'),
    p(
      "Sana yoki vaqtni matn ichiga ham yozsangiz, keyin to'y kuni o'zgarsa, alohida maydondagi sanani yangilab, " +
        "matndagisini esdan chiqarish oson. Natijada taklifnomada ikki xil sana turadi. Sana va vaqtni faqat o'z " +
        'maydonida qoldiring.'
    ),
    h3('Imlo va tutuq belgisi'),
    p(
      "Lotin yozuvida o' va g' harflaridagi belgi tushib qolsa, \"to'y\" so'zi \"toy\"ga aylanadi. Bitta matnda lotin va " +
        "kirill yozuvini aralashtirmang. Ismlarni ham tekshiring: mehmonlar ularni qanday tanisa, shunday yozing."
    ),
    h3('Ortiqcha undov va katta harflar'),
    p(
      "Har jumla oxiridagi undov belgisi yoki butun so'zni katta harflar bilan yozish rasmiy taklifnomaga mos kelmaydi. " +
        'Bitta murojaatda bitta undov yetarli.'
    ),

    h2('Mehmonga ismi bilan murojaat'),
    p(
      'Matnni hamma uchun umumiy yozing, ya\'ni "Sizni" deb. Mehmonning ismini taklifnomaning o\'zi qo\'yadi: kabinetdagi ' +
        '"Ismli havolalar" bo\'limida har bir mehmon uchun alohida havola olsangiz yoki havolaga ?name= qo\'shsangiz ' +
        `(masalan, ${host}/aziz-malika?name=Akmal aka), ` +
        "taklifnoma uni ismi bilan kutib oladi. Shunday qilib bitta matn hamma uchun ishlaydi, har kim esa o'ziga " +
        'atalgan taklifnoma oladi.'
    ),

    h2('Yuborishdan oldin tekshiring'),
    ul(
      "Matnni ovoz chiqarib o'qing: tilga og'ir kelgan joyni soddalashtiring.",
      "Uni ota-onangizdan biriga yoki yaqin do'stingizga o'qiting.",
      "Taklifnomani telefonda ochib, matn ekranga qanday sig'ishini ko'ring.",
      "Ismlar, sana va to'yxona nomini yana bir bor solishtiring."
    ),
    p(
      'Tayyor matnlar kerak bo\'lsa, [taklifnoma matni namunalari](/matnlar) sahifasida nikoh to\'yi, fotiha to\'yi, ' +
        "kelin salom, qiz bazmi, sunnat to'yi, nahorgi osh va beshik to'yi uchun variantlar bor. Yoqqanini nusxalab, " +
        "o'zingizga moslab o'zgartiring."
    ),
    cta(
      "Matnni taklifnomaga qo'ying",
      "Shablonni tanlang, matnni kiriting va natijani darhol ko'ring.",
      '/yaratish',
      'Taklifnoma yaratish'
    ),
  ],
};

const SEND: ArticleSource = {
  slug: 'taklifnomani-yuborish',
  h1: 'Taklifnomani mehmonlarga qanday yuborish kerak',
  title: "Taklifnomani mehmonlarga qanday yuborish kerak: Telegram, Instagram, QR | Beluga",
  description:
    "Elektron taklifnomani Telegram, WhatsApp, Instagram va QR kod orqali yuborish, mehmonlarga ismli havola berish " +
    "va javoblarni yig'ish bo'yicha amaliy maslahatlar.",
  lead:
    "Taklifnoma tayyor bo'lgach, eng muhim ish qoladi: uni hamma kerakli odamga o'z vaqtida yetkazish va kim " +
    "kelishini bilib olish. Quyida qaysi yo'l kimga qulay va javoblarni qanday yig'ish haqida.",
  published: '2026-11-20',
  updated: '2026-11-20',
  blocks: ({ host }) => [
    h2("Avval ro'yxat tuzing"),
    p(
      "Yuborishni boshlashdan oldin mehmonlar ro'yxatini guruhlarga bo'ling: qarindoshlar, ota-onaning tanishlari, " +
        "hamkasblar, do'stlar, qo'shnilar. Har bir guruhga qaysi yo'l bilan yetib borish qulayligini yoniga yozib " +
        "qo'ying. Shunda kimdir esdan chiqib qolmaydi, kimgadir ikki marta yuborilmaydi."
    ),
    p(
      'Beluga kabinetidagi "Ismli havolalar" bo\'limida bu ro\'yxatni yuritish mumkin: ismlarni kiritasiz va har biri ' +
        "uchun alohida havola olasiz. Bu haqda pastroqda."
    ),

    h2('Qachon yuborish kerak'),
    p(
      "Odatda taklifnoma to'ydan uch-to'rt hafta oldin yuboriladi. Uzoqdan keladigan mehmonlar yo'l va ta'tilni " +
        "rejalashtirishi uchun ularga ertaroq xabar bergan ma'qul. To'ydan ikki-uch kun oldin qisqa eslatma yuborish " +
        "ham foydali: havolani qayta jo'natsangiz kifoya, sana va xarita o'sha yerda turibdi."
    ),

    h2('Telegram va WhatsApp'),
    p(
      'Kabinetdagi "Ulashish va QR" bo\'limida Telegram va WhatsApp tugmalari bor: ular havolani tayyor matn bilan ' +
        'birga ochadi, siz faqat kimga yuborishni tanlaysiz.'
    ),
    p(
      "Guruhga bitta xabar tashlash tez, lekin shaxsiy xabar hurmatliroq ko'rinadi. Ayniqsa kattalar va yaqin " +
        "qarindoshlarga havoladan oldin bir-ikki jumla o'zingizdan yozing: \"Assalomu alaykum, Akmal aka. O'g'limizning " +
        "to'yiga taklif qilamiz, batafsil ma'lumot havolada.\" Guruhga yuborsangiz, xabarni qadab qo'ying, shunda u " +
        "boshqa xabarlar orasida yo'qolib ketmaydi."
    ),

    h2('Instagram'),
    p(
      "Instagram'da havolani stories'ga havola stikeri orqali qo'yish yoki shaxsiy xabarda yuborish mumkin. Kabinetda " +
        "to'langan taklifnoma uchun video variantini tayyorlab olasiz: ismlar, sana, to'yxona va musiqa bilan MP4 fayl, " +
        "1080×1920 o'lchamda. U stories'ga aynan mos keladi. Videoni joylab, ustiga taklifnoma havolasini stiker qilib " +
        "qo'ying: video e'tiborni tortadi, havola esa to'liq ma'lumotni beradi."
    ),
    p(
      "Shuni yodda tuting: stories hamma obunachilaringizga ko'rinadi. To'y yopiq davrada bo'lsa, taklifnomani faqat " +
        'shaxsiy xabarda yuboring.'
    ),

    h2('Har bir mehmonga ismli havola'),
    p(
      "Mehmon taklifnomani ochganda o'z ismini ko'rsa, bu oddiy havoladan ko'ra iliqroq qabul qilinadi. Buning ikki " +
        "yo'li bor:"
    ),
    ul(
      `**Kabinetdagi "Ismli havolalar" bo'limi.** Mehmonlar ismini har qatorga bittadan yozasiz. Har biriga alohida havola (${host}/aziz-malika?m=... ko'rinishida) va tayyor xabar matni chiqadi, taklifnoma esa mehmonni "Hurmatli Akmal aka" deb kutib oladi. Kim ochgani va kim javob bergani ro'yxatda ko'rinib turadi.`,
      `**Havolaga ism qo'shish.** Oddiy havolaning oxiriga ?name= va ismni yozasiz: ${host}/aziz-malika?name=Akmal aka. Bu tez usul, lekin ochilgani kuzatilmaydi.`
    ),
    p(
      'Ism qanday yozilsa, taklifnomada shunday chiqadi, shuning uchun "aka", "opa", "domla" kabi murojaatni ham ' +
        "qo'shib yozing."
    ),

    h2("QR kod va qog'oz karta"),
    p(
      "Kabinetdagi QR kodni yuklab olib, bosma taklifnomaga, stol kartochkasiga yoki to'yxona kirishidagi stendga " +
        "qo'yish mumkin. Mehmon telefon kamerasini QR kodga qaratsa, taklifnoma ochiladi."
    ),
    p(
      "Telefon bilan ishlashni yoqtirmaydigan yoshi kattalarga oz sonli qog'oz taklifnoma bosib, ustiga QR kod qo'yish " +
        "qulay yechim: farzandlari yoki nevaralari QR kodni ochib, xaritani ko'rsatib beradi. Ko'p oilalarda " +
        "taklifnomani kattalarga uyiga borib topshirish odati bor. Elektron taklifnoma bu odatning o'rnini bosmaydi, " +
        'faqat qolgan mehmonlarga yetkazishni yengillashtiradi.'
    ),

    h2("Javoblarni yig'ish"),
    p(
      'Taklifnomada mehmon "Kelaman" yoki "Kela olmayman"ni tanlab, necha kishi bilan kelishini yozadi. Javoblar ' +
        "kabinetdagi \"Mehmonlar\" bo'limida yig'iladi va umumiy son ko'rinib turadi: to'yxonaga nechta joy buyurtma " +
        'qilishni hisoblashda shu kerak bo\'ladi.'
    ),
    p(
      "Tilaklar devoriga yozilgan tabriklarni mehmonlar ham ko'radi, keraksizini kabinetdan o'chirasiz. " +
        `Telegram'dagi @${SUPPORT_BOT} botini hisobingizga ulasangiz, har bir yangi javob va tilak haqida darhol xabar olasiz.`
    ),
    p(
      "To'ydan bir hafta oldin ro'yxatni ko'rib chiqing: javob bermaganlarga qisqa eslatma yuboring yoki qo'ng'iroq " +
        "qiling. Javoblar taxminiy ekanini ham hisobga oling: kimdir javob bermay keladi, kimdir rejasini o'zgartiradi."
    ),

    h2("Havolani o'zgartirsangiz"),
    p(
      "Taklifnoma ma'lumotlarini (sana, vaqt, matn, rasm) tahrirlasangiz, mehmonlar yuborilgan havolada yangisini " +
        "ko'radi, qayta yuborish shart emas. Havolaning o'zini o'zgartirsangiz esa eski havola ishlamay qoladi va " +
        "yangisini hammaga qaytadan jo'natishga to'g'ri keladi. Shuning uchun manzilni yuborishdan oldin bir marta " +
        'tanlab oling.'
    ),
    p(
      'Taklifnoma hali tayyor bo\'lmasa, avval [uni yaratish bo\'yicha yo\'riqnoma](/maqolalar/elektron-taklifnoma-yaratish) bilan tanishing.'
    ),
  ],
};

const COMPARE: ArticleSource = {
  slug: 'qogoz-yoki-elektron-taklifnoma',
  h1: "Qog'oz taklifnoma yoki elektron: qaysi biri qulay",
  title: "Qog'oz taklifnoma yoki elektron taklifnoma: farqi va qaysi biri qulay | Beluga",
  description:
    "Qog'oz va elektron to'y taklifnomasining afzallik va kamchiliklari: tayyorlash, narx, tarqatish, xatoni tuzatish " +
    'va mehmonlar javobi bo\'yicha taqqoslash.',
  lead:
    "Ko'p oilalar hali ham qog'oz taklifnoma bostiradi, yoshlar esa havola yuborishni afzal ko'radi. Ikkalasining " +
    "ham o'z o'rni bor. Quyida ularni bir nechta mezon bo'yicha solishtiramiz.",
  published: '2026-11-20',
  updated: '2026-11-20',
  blocks: () => [
    h2("Qog'oz taklifnomaning kuchli tomonlari"),
    ul(
      "Qo'lda ushlanadi va esdalik bo'lib qoladi. Ba'zi oilalar taklifnomalarni yillab saqlaydi.",
      "Yoshi kattalar uni hurmat belgisi sifatida qabul qiladi, ayniqsa uyga borib topshirilsa.",
      "Telefon va internetga bog'liq emas."
    ),
    h2("Qog'oz taklifnomaning noqulay tomonlari"),
    ul(
      "Bosmaxonaga buyurtma berish, maketni kelishish va tayyor bo'lishini kutish kerak.",
      "Narxi tiraj, qog'oz turi va bezakka bog'liq: oddiy kartadan konvertli, bo'rtma naqshli variantgacha farq katta. Aniq narxni bosmaxonadan so'rash kerak.",
      "Xato chiqsa yoki sana, to'yxona o'zgarsa, qaytadan bostirishga to'g'ri keladi.",
      "Har bir mehmonga yetkazish vaqt va yo'l talab qiladi, boshqa shahardagi qarindoshlarga yuborish qiyin.",
      "Kim kelishini bilib bo'lmaydi: buning uchun alohida qo'ng'iroq qilib chiqish kerak."
    ),
    h2('Elektron taklifnomaning kuchli tomonlari'),
    ul(
      'Bir zumda yuboriladi, mehmon qayerda bo\'lishidan qat\'i nazar.',
      'Mehmon to\'yxonaga yo\'lni xaritadan topadi: "Google xarita" va "Yandex xarita" tugmalari to\'g\'ridan-to\'g\'ri yo\'l ko\'rsatadi.',
      "To'ygacha qolgan vaqt, dastur, rasm va musiqa bitta sahifada.",
      "Mehmonlar kelish-kelmasligini bildiradi, siz necha kishi kelishini oldindan bilasiz.",
      "Ma'lumot o'zgarsa, tahrirlaysiz va hamma yangisini ko'radi: qayta bosish yo'q.",
      `Narx mehmonlar soniga bog'liq emas: Beluga'da ${PAYMENT_PRICE}, bir taklifnoma uchun bir marta. Havolani 50 kishiga yuborasizmi, 500 kishigami, narx o'zgarmaydi.`
    ),
    h2('Elektron taklifnomaning noqulay tomonlari'),
    ul(
      'Smartfon va internet kerak. Ba\'zi kattalar havolani ochishga qiynaladi.',
      "Ayrim mehmonlar uni qog'ozdagidek jiddiy qabul qilmasligi mumkin, ayniqsa umumiy guruhga tashlansa.",
      "Havola ko'p xabarlar orasida yo'qolib ketishi mumkin.",
      "Qo'lda ushlab bo'lmaydi, lekin havola siz o'chirmaguningizcha ochilib turadi."
    ),
    h2('Yonma-yon taqqoslash'),
    table(
      ['', "Qog'oz", 'Elektron'],
      [
        ['Tayyorlash', 'Bosmaxonaga buyurtma va kutish', "Saytda, o'zingiz"],
        ['Narx', "Tiraj va qog'ozga bog'liq", `${PAYMENT_PRICE}, mehmonlar soniga bog'liq emas`],
        ['Yetkazish', "Qo'lda topshiriladi", 'Telegram, WhatsApp, Instagram, QR kod'],
        ['Xatoni tuzatish', 'Qayta bosish kerak', 'Tahrirlash kifoya'],
        ['Mehmonlar javobi', "Qo'ng'iroq qilib so'raladi", "Taklifnomaning o'zida"],
        ['Xarita', 'Manzil matn bilan yoziladi', 'Google va Yandex xarita tugmalari'],
        ['Esdalik', "Qo'lda qoladi", 'Havola sifatida saqlanadi'],
        ['Yoshi kattalar uchun', 'Odatiy va tushunarli', "Ba'zilarga yordam kerak bo'ladi"],
      ]
    ),
    h2('Ikkalasini birga ishlatish'),
    p(
      "Ko'p oilalar uchun aralash yo'l qulay: yoshi katta qarindoshlar va hurmatli mehmonlar uchun oz sonli qog'oz " +
        "taklifnoma bostirasiz, qolganlarga havola yuborasiz. Qog'oz kartaga elektron taklifnomaning QR kodini " +
        "qo'ysangiz, ikkisi bir-birini to'ldiradi: karta qo'lda qoladi, xarita va javob berish esa telefonda."
    ),
    p("Tiraj kamaygani uchun bosmaxona xarajati ham kamayadi: hamma mehmonga emas, faqat kerakli kishilarga bosiladi."),
    h2("Qog'oz taklifnoma buyurtma qilsangiz"),
    ul(
      "Maketni tasdiqlashdan oldin ismlar, sana, vaqt va to'yxona nomini ikki kishi alohida tekshirsin: bosilgandan keyin xatoni tuzatib bo'lmaydi.",
      "Ro'yxatdagidan bir nechta ortiq nusxa buyurtma qiling: esdan chiqqan qarindosh doim topiladi.",
      "QR kodni juda kichik qilmang va uni bezak ustiga emas, oq yoki och fonga joylang, aks holda telefon kamerasi uni o'qimasligi mumkin.",
      "QR kodni bosmaxonaga berishdan oldin o'zingiz telefon bilan ochib ko'ring."
    ),
    h2('Qanday tanlash kerak'),
    p('Quyidagi savollarga javob bering:'),
    ul(
      "Mehmonlarning qanchasi smartfondan bemalol foydalanadi?",
      "Boshqa shahar yoki davlatdan keladigan mehmonlar bormi?",
      "Necha kishi kelishini oldindan bilish kerakmi, masalan, to'yxona joylar soni bo'yicha hisob qilsa?",
      "Sana yoki to'yxona hali o'zgarishi mumkinmi?",
      "Taklifnomani uyma-uy borib topshirishga vaqt bormi?"
    ),
    p(
      "Javoblarning ko'pi elektron taklifnoma tomonga og'sa, avval uni [yaratib ko'ring](/yaratish): ro'yxatdan " +
        "o'tmasdan to'ldirib, natijani ko'rasiz, to'lov faqat nashr qilishda so'raladi. Qog'oz taklifnoma bostirsangiz " +
        "ham, unga qo'yiladigan QR kod uchun elektron variant asqotadi. Yuborish bo'yicha maslahatlar: " +
        '[taklifnomani mehmonlarga qanday yuborish kerak](/maqolalar/taklifnomani-yuborish).'
    ),
  ],
};

/** Ro'yxatdagi tartib — maqolalar sahifasida ham shunday chiqadi. */
export const ARTICLES: ArticleSource[] = [CREATE, TEXT, SEND, COMPARE];
