import { PAYMENT_CONTACT, PAYMENT_PRICE, SUPPORT_BOT, tg, TRIAL_DEVICE_LIMIT } from './facts';
import { h2, h3, p, ul } from './markup';
import type { ContentContext, ContentPage } from './types';

/*
 * /shartlar va /maxfiylik. Xizmat egasi hozircha yuridik shaxs yoki YaTT emas —
 * shuning uchun bu yerda kompaniya nomi, STIR yoki bank rekvizitlari yo'q.
 * Matn o'zgarsa, UPDATED sanasini ham yangilang (sahifada va sitemap'da chiqadi).
 */

const TERMS_UPDATED = '2026-11-20';
const PRIVACY_UPDATED = '2026-11-20';

export function termsPage({ host }: ContentContext): ContentPage {
  return {
    kind: 'doc',
    path: '/shartlar',
    title: 'Foydalanish shartlari | Beluga',
    description:
      "Beluga onlayn taklifnoma xizmatidan foydalanish shartlari: narx va to'lov, kontent qoidalari, pulni qaytarish " +
      'va javobgarlik.',
    h1: 'Foydalanish shartlari',
    lead:
      `Bu sahifada ${host} saytidan foydalanish qoidalari yozilgan. Taklifnoma yaratib, nashr qilsangiz yoki to'lov ` +
      "qilsangiz, shu shartlarga rozi bo'lgan hisoblanasiz.",
    breadcrumbs: [
      { name: 'Bosh sahifa', path: '/' },
      { name: 'Foydalanish shartlari', path: '/shartlar' },
    ],
    updated: TERMS_UPDATED,
    blocks: [
      h2('1. Atamalar'),
      ul(
        `**Xizmat**: ${host} sayti va undagi taklifnoma yaratish imkoniyatlari.`,
        '**Biz**: Beluga xizmatini yurituvchilar.',
        '**Foydalanuvchi** yoki **siz**: saytda hisob ochgan va taklifnoma yaratgan shaxs.',
        '**Mehmon**: taklifnoma havolasini ochgan har qanday odam.',
        "**Administrator**: to'lovlar va taklifnomalarni tekshiradigan xodimimiz."
      ),

      h2('2. Xizmat nima'),
      p(
        "Beluga onlayn to'y taklifnomasi yaratish xizmati. Siz shablon tanlaysiz, ismlar, sana, manzil, matn, rasm va " +
          `musiqani kiritasiz va ${host}/aziz-malika ko'rinishidagi alohida havolaga ega bo'lasiz. Mehmonlar havola ` +
          "orqali taklifnomani ochadi, kelish-kelmasligini bildiradi va tilak qoldiradi. Imkoniyatlarning to'liq " +
          "ro'yxati [bosh sahifada](/)."
      ),

      h2('3. Hisob'),
      ul(
        'Hisob email va parol yoki Google hisobi orqali ochiladi.',
        "Parolingizni boshqalarga bermang. Hisobingizdan qilingan harakatlar uchun o'zingiz javob berasiz.",
        "Bir hisobda bir nechta taklifnoma yaratish mumkin, har biri alohida to'lanadi."
      ),

      h2("4. Narx va to'lov"),
      ul(
        `Narxi ${PAYMENT_PRICE}, bir taklifnoma uchun bir marta to'lanadi. Oylik yoki yillik to'lov yo'q.`,
        'Taklifnomani yaratish va ko\'rib chiqish bepul. To\'lov "Nashr qilish" bosilgandan keyin so\'raladi.',
        "To'lov kabinetda ko'rsatilgan bank kartasiga o'tkazma orqali qilinadi. O'tkazmadan so'ng to'lov chekini (rasm yoki PDF) saytga yuklaysiz.",
        "Chekni administrator qo'lda tekshiradi, shuning uchun bu biroz vaqt olishi mumkin. Tasdiqlangach taklifnoma faollashadi va havola hamma mehmonlar uchun ochiladi.",
        "Hamkorimiz bergan promo-kod bilan to'lansa, narx promo-kodga belgilangan chegirma miqdoricha kamayadi.",
        `To'lov tasdiqlanguncha taklifnoma havolasi sinov uchun ${TRIAL_DEVICE_LIMIT} tagacha qurilmada ochiladi.`,
        "Narx keyinchalik o'zgarsa, oldin to'langan taklifnomalarga bu ta'sir qilmaydi."
      ),

      h2('5. Amal qilish muddati'),
      p(
        "Faollashtirilgan taklifnomaning muddati yo'q: u siz o'chirmaguningizcha ishlab turadi. Taklifnomani " +
          "kabinetdan istalgan payt o'chirishingiz mumkin. O'chirilganda unga yuklangan rasm va musiqa, mehmonlarning " +
          "javoblari va tilaklari ham o'chadi."
      ),

      h2('6. Kontent uchun javobgarlik'),
      p(
        "Taklifnomaga kiritgan matn, ismlar, rasm, musiqa va karta raqami uchun o'zingiz javob berasiz. Yuklayotgan " +
          "narsangizdan foydalanishga haqqingiz borligiga ishonch hosil qiling: boshqa odamning suratini uning " +
          "roziligisiz, birovning musiqasi yoki rasmini muallif ruxsatisiz joylamang."
      ),
      p(
        "Mehmonlar qoldirgan tilaklar taklifnomada hammaga ko'rinadi. Keraksiz yoki haqoratli tilakni kabinetdan " +
          "o'chirasiz. Qoidaga zid tilaklarni biz ham o'chirishimiz mumkin."
      ),
      p(
        "Nashr qilingan taklifnoma, agar buni o'chirib qo'ymagan bo'lsangiz, saytdagi [namunalar](/namunalar) " +
          "sahifasida ko'rsatilishi mumkin. Bu sozlama taklifnoma yaratishning \"Havola\" qadamida turadi."
      ),

      h2('7. Taqiqlangan kontent va rad etish'),
      p(
        "Administrator taklifnomani tasdiqlamasligi yoki faollashtirilgandan keyin ham uni o'chirib qo'yishi mumkin, " +
          'agar unda:'
      ),
      ul(
        "O'zbekiston Respublikasi qonunchiligiga zid ma'lumot bo'lsa;",
        "haqoratli, kamsituvchi yoki odob-axloqqa zid matn yoki rasm bo'lsa;",
        "boshqa odamlarning huquqlari buzilsa: masalan, egasi ruxsat bermagan rasm yoki mualliflik huquqi bilan himoyalangan musiqa ishlatilsa;",
        'taklifnoma aldash maqsadida yoki boshqa shaxs nomidan yaratilgan bo\'lsa;',
        "xizmatdan taklifnoma uchun emas, boshqa maqsadda (reklama, spam va hokazo) foydalanilsa."
      ),
      p(
        "Taklifnoma rad etilsa, kabinetda bu haqda xabar chiqadi. Kamchilikni tuzatib, uni qayta tasdiqlashga " +
          'yuborishingiz mumkin.'
      ),

      h2('8. Pulni qaytarish'),
      ul(
        `**Taklifnoma rad etilsa** va siz uni tuzatib qayta yubormasangiz, to'lov to'liq qaytariladi. Buning uchun Telegram orqali ${tg(PAYMENT_CONTACT)} ga yozing, pul siz ko'rsatgan bank kartasiga o'tkaziladi.`,
        "**Taklifnoma faollashtirilgandan keyin** to'lov qaytarilmaydi, chunki xizmat to'liq ko'rsatilgan hisoblanadi. Shu sababli to'lovdan oldin taklifnomani yaxshilab ko'rib chiqing: bunga sinov havolasi yordam beradi.",
        "Faollashtirilgan taklifnoma 7-banddagi qoidalar buzilgani uchun o'chirib qo'yilsa, to'lov qaytarilmaydi."
      ),

      h2('9. Xizmatning ishlashi'),
      p(
        'Xizmat "boricha" taqdim etiladi. Sayt uzluksiz ishlashi uchun harakat qilamiz, lekin texnik ishlar, server ' +
          "yoki internet uzilishlari sababli u vaqtincha ochilmay qolishi mumkin. Telegram, Google, xarita xizmatlari va " +
          "internet provayderlar kabi boshqa kompaniyalar xizmatidagi nosozliklar uchun javob bera olmaymiz."
      ),
      p(
        "Mehmonlarning javoblari va tilaklari ular o'zi kiritgan ma'lumot. Javob bergan mehmon albatta kelishiga yoki " +
          'javoblar soni aniq bo\'lishiga kafolat bera olmaymiz.'
      ),
      p("Xizmat imkoniyatlari va shablonlar vaqt o'tishi bilan o'zgarishi mumkin."),

      h2('10. Hamkorlik dasturi'),
      p('Hamkorlik dasturi shartlari [hamkorlik](/hamkorlik) sahifasida yozilgan.'),

      h2("11. Shartlarning o'zgarishi"),
      p(
        "Shartlar o'zgarsa, yangi matn shu sahifada e'lon qilinadi va yuqoridagi sana yangilanadi. O'zgarishdan oldin " +
          "to'langan taklifnomalarga to'lov paytidagi narx va pulni qaytarish shartlari amal qiladi."
      ),

      h2('12. Aloqa'),
      p(
        `Savollar, buyurtma va pulni qaytarish bo'yicha Telegram: ${tg(PAYMENT_CONTACT)}. Yordam boti: ${tg(SUPPORT_BOT)}. ` +
          'Shahar: Toshkent.'
      ),
    ],
  };
}

export function privacyPage({ host }: ContentContext): ContentPage {
  return {
    kind: 'doc',
    path: '/maxfiylik',
    title: 'Maxfiylik siyosati | Beluga',
    description:
      'Beluga qanday ma\'lumotlarni saqlaydi, ular qayerda turadi, kim ko\'radi va ularni qanday o\'chirish mumkin.',
    h1: 'Maxfiylik siyosati',
    lead:
      `Bu sahifada Beluga (${host}) qanday ma'lumotlarni saqlashi, ular nima uchun kerakligi, qayerda turishi va ` +
      "ularni qanday o'chirish mumkinligi yozilgan.",
    breadcrumbs: [
      { name: 'Bosh sahifa', path: '/' },
      { name: 'Maxfiylik siyosati', path: '/maxfiylik' },
    ],
    updated: PRIVACY_UPDATED,
    blocks: [
      h2("1. Qanday ma'lumotlarni saqlaymiz"),
      h3('Hisob'),
      p(
        "Ismingiz va email manzilingiz. Email va parol bilan ro'yxatdan o'tsangiz, parolning o'zi emas, faqat uning " +
          "xeshi (parolni qayta tiklab bo'lmaydigan shifrlangan ko'rinishi) saqlanadi. Google orqali kirsangiz, Google " +
          'hisobingiz identifikatori ham saqlanadi.'
      ),
      h3('Taklifnoma'),
      p(
        "Taklifnomaga kiritgan hamma narsa: ismlar, sana va vaqt, to'yxona va manzil, xarita havolalari, matn, dastur, " +
          "dress-kod, rasmlar va musiqa. To'yona bo'limini yoqsangiz, siz kiritgan karta raqami va karta egasining " +
          "ismi ham saqlanadi va taklifnomada mehmonlarga ko'rinadi."
      ),
      h3('Mehmonlar'),
      ul(
        'Javoblar: mehmon yozgan ism, kelish-kelmasligi va necha kishi bilan kelishi.',
        'Tilaklar: mehmon yozgan ism va tilak matni.',
        "Mehmonlar ro'yxati: siz kabinetga kiritgan ismlar va ismli havola ochilgani haqidagi belgi.",
        `Sinov havolasi: to'lanmagan taklifnomani ochgan qurilmalar (${TRIAL_DEVICE_LIMIT} tagacha). Buning uchun brauzerda tasodifiy identifikator yaratiladi. U ism, telefon raqami yoki boshqa shaxsiy ma'lumotga bog'lanmaydi.`
      ),
      h3("To'lov"),
      p(
        "Siz yuklagan to'lov cheki (rasm yoki PDF). Uni faqat administratorlar ko'radi. Tekshirish qulay bo'lishi " +
          "uchun chek administratorning Telegram chatiga ham yuboriladi. To'lov uchun bank kartangiz ma'lumotlarini saytga kiritmaysiz."
      ),
      h3('Telegram'),
      p(
        `Kabinetda ${tg(SUPPORT_BOT)} botini ulasangiz, bildirishnoma yuborish uchun Telegram chat identifikatoringiz ` +
          "saqlanadi. Botga yozgan xabarlaringiz javob berishimiz uchun administratorga yetkaziladi."
      ),

      h2("2. Ma'lumotlar nima uchun kerak"),
      ul(
        'taklifnomani mehmonlarga ko\'rsatish va ularning javoblarini sizga yetkazish;',
        'hisobingizga kirish va taklifnomalaringizni saqlash;',
        "to'lovni tekshirish va taklifnomani faollashtirish;",
        'yangi javob va tilaklar haqida Telegram orqali xabar berish (bot ulangan bo\'lsa);',
        "taklifnomaning video variantini tayyorlash (o'zingiz so'rasangiz);",
        'savollaringizga javob berish.'
      ),
      p(
        "Ma'lumotlaringizni sotmaymiz, reklama uchun ishlatmaymiz va boshqalarga bermaymiz. Ular faqat xizmat ishlashi " +
          "uchun zarur bo'lgan provayderlarda (pastdagi 4 va 5-bandlar) turadi yoki qonun talab qilgan hollarda uzatilishi mumkin."
      ),

      h2("3. Kim ko'radi"),
      ul(
        "**Nashr qilingan taklifnoma** havolani bilgan har kim uchun ochiq. Uni qidiruv tizimlari ham topishi mumkin.",
        "**Namunalar.** Sozlamada o'chirmagan bo'lsangiz, nashr qilingan taklifnomangiz (ismlar, sana, rasm) saytdagi [namunalar](/namunalar) sahifasida ko'rsatilishi mumkin.",
        "**Tilaklar devori** taklifnomani ochgan hammaga ko'rinadi. Mehmonlarning javoblari va mehmonlar ro'yxati esa faqat sizga, kabinetda ko'rinadi.",
        "**Administratorlar** to'lovni tekshirish va qoidalarga rioya qilinishini kuzatish uchun taklifnomalar va cheklarni ko'radi."
      ),

      h2('4. Qayerda saqlanadi'),
      ul(
        "Ma'lumotlar bazasi: MongoDB Atlas, Germaniya (Frankfurt, Yevropa Ittifoqi).",
        'Veb-server: Amazon Web Services, Avstraliya (Sidney).',
        "Yuklangan rasm, musiqa va cheklar ham ma'lumotlar bazasida saqlanadi.",
        "Bazaning zaxira nusxasi, shuningdek yuklangan rasm va musiqa yopiq Telegram kanaliga saqlanadi. Kanal faqat bizga ochiq, to'lov cheklari unga kirmaydi."
      ),

      h2('5. Boshqa xizmatlar'),
      p("Saytda reklama va kuzatuv (analitika) skriptlari yo'q. Lekin quyidagi xizmatlarga murojaat bo'ladi:"),
      ul(
        "**Google Fonts.** Sayt va shablonlardagi shriftlar Google serveridan yuklanadi, shu sababli Google IP manzilingiz va brauzeringiz turini ko'radi.",
        '**Google bilan kirish.** Kirish sahifasida Google skripti yuklanadi. "Google bilan kirish"ni bossangiz, Google bizga ismingiz, emailingiz va hisob identifikatoringizni beradi.',
        '**Xaritalar.** "Google xarita" yoki "Yandex xarita" tugmasini bossangiz, tegishli xizmat ochiladi va uning o\'z qoidalari amal qiladi.',
        "**Telegram.** Bildirishnomalar, yordam boti va zaxira nusxalar Telegram orqali ishlaydi."
      ),

      h2('6. Brauzeringizda nima saqlanadi'),
      p('Cookie fayllaridan foydalanmaymiz. Brauzer xotirasida (localStorage) quyidagilar turadi:'),
      ul(
        'kirish tokeni: har safar parol kiritmasligingiz uchun;',
        "yaratilayotgan taklifnomaning qoralamasi: sahifa yopilsa ham yo'qolmasligi uchun;",
        'sinov havolasi uchun tasodifiy qurilma identifikatori;',
        'boshqa taklifnoma yoki hamkor havolasi orqali kelganingiz haqidagi belgi.'
      ),
      p("Bular faqat sizning brauzeringizda turadi, ularni brauzer sozlamalaridan tozalashingiz mumkin."),

      h2("7. Saqlash muddati va o'chirish"),
      ul(
        "Taklifnoma siz o'chirmaguningizcha saqlanadi. Kabinetdan o'chirsangiz, unga yuklangan rasm va musiqa, mehmonlarning javoblari, tilaklari va mehmonlar ro'yxati ham o'chadi.",
        `Hisobingizni butunlay o'chirish uchun Telegram orqali ${tg(PAYMENT_CONTACT)} ga yozing.`,
        "O'chirilgan ma'lumotlar oldin olingan zaxira nusxalarda bir muddat qolishi mumkin.",
        "Mehmon o'z tilagini o'chirmoqchi bo'lsa, taklifnoma egasiga yoki bizga murojaat qiladi."
      ),

      h2("8. O'zgarishlar"),
      p("Siyosat o'zgarsa, yangi matn shu sahifada e'lon qilinadi va yuqoridagi sana yangilanadi."),

      h2('9. Aloqa'),
      p(`Maxfiylik bo'yicha savollar uchun Telegram: ${tg(PAYMENT_CONTACT)}.`),
    ],
  };
}
