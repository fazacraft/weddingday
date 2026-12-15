# Tugallanmagan ishlar

Branch: `wip/landing-guests-partners`, 2026-12-15 holati. Asosi: `main` (`fcbdd31`).

Bu yerdagi hech narsa beluga.uz'ga chiqmagan. Deploy faqat `main`dan bo'ladi, shuning uchun bu branch saytga ta'sir qilmaydi. Loyiha qoidalari: [rule.md](rule.md).

## Nimalar bor

| Ish | Holati |
|---|---|
| Yangi bosh sahifa va namunalar karuseli | Yozilgan, rasmlarini yangilash kerak |
| Ismli havolalar | Tayyor, qayta sinash kerak |
| Sinov havolasi (10 ta qurilma) | Tayyor, qayta sinash kerak |
| Egasiga Telegram xabarlari | Tayyor, qayta sinash kerak |
| Hamkorlar va promo-kod | Tayyor, qayta sinash kerak |
| Matn namunalari, maqolalar, shartlar, SEO | Tayyor, matnini o'qib chiqish kerak |
| Tezlik (kesh, rasmlar) | Tayyor, qayta sinash kerak |
| Registon shabloni | Chala: rasmlari vaqtinchalik |

### Yangi bosh sahifa
Haqiqiy taklifnoma, konstruktor va kabinet skrinshotlari; o'zi suriladigan "Beluga arts" karuseli; narx va savollar bo'limi.
- Kod: `frontend/src/pages/LandingPage.tsx`, `frontend/src/platform/Showcase.tsx`, `SiteChrome.tsx`
- Rasmlar: `frontend/public/assets/landing/`
- Matn o'zgarsa, `backend/src/services/seo.ts` dagi nusxasi ham o'zgartiriladi.

### Ismli havolalar
Har mehmonga `/<slug>?m=<kod>`: taklifnoma uni ismi bilan kutib oladi, egasi kim ochgani va javobini ko'radi. Bitta taklifnomada 500 tagacha.
- Kod: `backend/src/models/Guest.ts`, `frontend/src/pages/dashboard/GuestLinksTab.tsx`, shablonlardagi RSVP formalari

### Sinov havolasi
To'lanmagan taklifnoma 10 ta qurilmada ochiladi (`TRIAL_DEVICE_LIMIT`). Keyingi mehmon "tayyorlanmoqda" sahifasini ko'radi. Hozir saytda to'lanmagan taklifnoma mehmonga umuman ochilmaydi, ya'ni bu xulq o'zgarishi.
- Kod: `backend/src/controllers/publicController.ts`, `frontend/src/lib/visitor.ts`

### Egasiga Telegram xabarlari
Yangi javob va tilak, sinov to'lgani, to'ydan bir kun oldin xulosa. Botga faqat kabinetdagi imzolangan havola orqali ulanadi. Imzosiz `/start <id>` orqali mehmonlar ma'lumoti yuborilmaydi, bu tekshiruv olib tashlanmasin.
- Kod: `backend/src/services/ownerNotify.ts`, `backend/src/routes/telegram.ts`

### Hamkorlar
`?hamkor=KOD` havolasi yoki kabinetdagi promo-kod. Standart chegirma 5 000 so'm, hamkor ulushi 10 000 so'm. Admin panelida alohida bo'lim bor.
- Kod: `backend/src/models/Partner.ts`, `backend/src/controllers/partnerController.ts`, `backend/src/services/business.ts`, `frontend/src/pages/admin/PartnersTab.tsx`

### Ma'lumot sahifalari va SEO
`/matnlar`, `/maqolalar` (4 ta maqola), `/shartlar`, `/maxfiylik`, `/hamkorlik`, hamda `robots.txt`, `sitemap.xml`, `llms.txt`.
- Kod: `backend/src/content/`, `backend/src/services/seo.ts`, `frontend/src/pages/content/`

### Tezlik
Tilaklar va musiqa ro'yxati keshi, kabinet so'rovlari parallel, rasm yuklashdan oldin brauzerda kichraytiriladi, Bog' rasmlari WebP'da (mashina rasmi 3.5 MB o'rniga 176 KB).
- Kod: `backend/src/services/publicCache.ts`, `frontend/src/lib/imageResize.ts`, `frontend/public/assets/*.webp`

### Registon shabloni
O'yma darvoza ochilib, Registon manzarasi chiqadi. Ro'yxatlarda yashirin, faqat `/shablonlar/registon` orqali ko'rinadi.
- Kod: `frontend/src/templates/registon/`
- Kutilmoqda: 4 ta rasm (manzara, darvoza, qog'oz, anor shoxi). Kelgach `assets.ts` dagi yo'llar almashtiriladi, `registry.ts` dagi `wip` va `hidden` hamda `backend/src/models/Invitation.ts` dagi `HIDDEN_TEMPLATE_KEYS` dan `registon` olib tashlanadi.

## Tekshiruv

- 2026-12-15: backend va frontend typecheck xatosiz, frontend build o'tdi.
- 2026-11-20: ismli havola, sinov, Telegram va hamkorlar lokalda to'liq sinovdan o'tgan (52/52). Shundan keyin `main`ga Yasmin va yangi video qo'shildi, sinov qayta o'tkazilmagan.

## Chiqarishdan oldin

1. Yuqoridagi sinovni shu branch'da qaytadan o'tkazish.
2. Bosh sahifaga Yasmin skrinshotini qo'shish: `assets/landing/yasmin.webp` va `LandingPage.tsx` dagi `TEMPLATE_SHOTS`. Hozir uning o'rnida oddiy miniatyura chiqadi.
3. "Ulashish" skrinshotlarini yangilash: ularda video "35 soniyalik" deb yozilgan, yangi video 60 soniyagacha.
4. `/shartlar` va `/maxfiylik` matnini egasi o'qib tasdiqlashi.
5. `frontend/vite.prodpreview.config.mjs` ni o'chirish: lokal ko'rish uchun vaqtinchalik fayl, ma'lumotni haqiqiy saytdan oladi.
6. Shu faylni (`WIP.md`) o'chirish.

Hammasini birdan chiqarish shart emas, lekin ishlar bitta commit'da va ayrim fayllarda aralash (`ManagePage.tsx`, `invitationsController.ts`, `publicController.ts`). Bo'lib chiqarish tartibi `rule.md` ning 9-bo'limida.

## Davom ettirish

Toza nusxada:

```
git fetch
git switch wip/landing-guests-partners
```

Asosiy ishchi papkada shu o'zgarishlar commit qilinmagan holda turgan bo'lsa, `git switch` rad etishi mumkin. Unda alohida papka oching:

```
git worktree add ../weddingday-wip wip/landing-guests-partners
```
