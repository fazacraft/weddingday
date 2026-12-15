# Beluga (wedding-master): qoidalar va qarorlar

Oxirgi yangilanish: 2026-12-15. Bu yerda Yasmin shabloni, animatsiyalar tezligi, reklama videosi va mijoz videosi ustida ishlaganda kelishilgan qoidalar, ularning sababi va topilgan tuzoqlar yozilgan.

Repo ochiq (public). Bu faylga parol, token, server manzili, kalit yo'li yoki shaxsiy ma'lumot yozilmaydi.

## 1. Umumiy qoidalar

- Muloqot, reja va xulosa o'zbekcha. Kod, identifikator va commit xabarlari inglizcha. Koddagi izohlar o'zbekcha.
- Commit'ga `Co-Authored-By` yoki boshqa AI belgisi qo'shilmaydi.
- Commit, push va deploy faqat egasi so'raganda.
- Prettier ishga tushirilmaydi: butun faylni qayta formatlab, diff'ni o'qib bo'lmaydigan qiladi.
- Boshqa, tugallanmagan ishlar commit'ga aralashtirilmaydi (9-bo'lim).
- Raqiblarning rasmi, videosi va matni ko'chirilmaydi. G'oya olish mumkin, material o'zimizniki bo'ladi.

## 2. Dizayn va matn

- Saytda emoji kartochkalar, sarlavha ustidagi mayda yozuvlar (eyebrow), xira rangli dog'lar, gradientli matn va tugmalar ishlatilmaydi.
- Matn tarjimaga o'xshamasin, uzun tire ko'p bo'lmasin.
- Juftlikning yuzi doim ko'rinsin. Deraza rasmida ustunlar kuyovni yopib qo'ygan edi. Shuning uchun rasm bo'lsa bitta keng arka va `preserveAspectRatio="xMidYMin slice"`, uch arka faqat rasm yo'q paytda.
- Uzun ism bir qatorga sig'sin. Yasmin'da `--len` (eng uzun ismning harf soni) shriftni kichraytiradi. Yangi shablonda "Abdurahmonbek" va "Muhammadzohida" bilan 320, 390 va 1280 px kenglikda tekshiring.

## 3. Yasmin shabloni

Fayllar `frontend/src/templates/yasmin/` ichida:

| Fayl | Vazifasi |
|---|---|
| `YasminTemplate.tsx` | Bo'limlar, kirish bosqichlari, RSVP, tilaklar |
| `scenes.tsx` | `usePages`, `FlapCountdown`, `ProgramPlayer`, `ScrambleText` |
| `beat.ts` | Musiqa ritmi (`--beat`) |
| `ornaments.tsx` | Chizilgan bezaklar (SVG) |
| `yasmin.css` | Hamma uslub `.tpl-yasmin` ichida, keyframe nomlari `yr-` bilan boshlanadi |

Kirish bosqichlari: `closed` → `opening` (3.2 s) → `fading` (1.4 s) → `open`.

Sahifalar tizimi:

- Har bir bo'lim `.yr-page`: to'liq ekran (`100svh`), `scroll-snap` bilan to'xtaydi va o'z kirish animatsiyasiga ega.
- `usePages` bo'limga `.is-on` sinfini qo'yadi: 35 foizi ko'ringanda qo'shiladi, butunlay chiqqanda olinadi. Shu tufayli qaytib kelganda animatsiya qayta o'ynaydi.
- `html.yr-snap` sinfi sahifa yopilganda olib tashlanadi.
- Sahifa raqami ko'rsatkichi (HUD) birinchi sahifada ko'rinmaydi.
- `prefers-reduced-motion` blokiga har yangi animatsiya qo'shiladi.

Ritm: `beat.ts`dagi raqamlar faqat `/templates/yasmin/music.mp3` uchun hisoblangan. Boshqa musiqada `--beat` doimiy 0.35. Musiqa fayli almashsa, `BEAT` qayta hisoblanadi.

Ma'lum kamchilik: dastur to'liq bitta ekranga sig'sa, plastinka ignasi treklarga tushmaydi. Faqat ro'yxat uzun bo'lib, varaqlanganda yuradi.

## 4. Animatsiya tezligi

Sahifadan sahifaga o'tishda ekran 200 dan 1133 ms gacha qotardi. Quyidagilar tuzatgach (4 baravar sekinlashtirilgan protsessorda) eng uzun to'xtash 50–100 ms bo'ldi.

- Faqat `transform` va `opacity` animatsiya qilinadi. Katta yuzada `background-color`, `box-shadow`, `filter`, `mask` va `clip-path` animatsiyasi har kadrda qayta chizdiradi.
- Fon rangi o'zgarishi kerak bo'lsa, `::before`/`::after` qatlamining `opacity`si o'zgaradi (footer'dagi shom va manzil sahifasidagi tong shunday qilingan).
- Doim harakatlanadigan narsa ustida yoki uning ota elementida `filter: drop-shadow` bo'lmaydi. O'rniga `box-shadow` yoki alohida qatlam.
- Varaqlash paytida React state o'zgartirilmaydi. HUD va `.is-on` to'g'ridan-to'g'ri DOM orqali yangilanadi.
- Ekranda yo'q sahifadagi cheksiz animatsiyalar `animation-play-state: paused` bo'ladi.
- `loading="lazy"` rasmlar sahifa ochilgandan 1.5 s keyin oldindan yuklanib, dekod qilinadi.
- `--beat` faqat ko'rinib turgan elementlarga yoziladi.
- Yumaloq, bir rangli va `transform` bilan kattalashadigan qatlam uchun `border-radius` emas, `radial-gradient` ishlatiladi. Chrome ba'zan burchakni kesmay, kvadrat chizadi.

Headless brauzerda 33 ms lik kadrlar o'lchov usulidan chiqadi, shablon aybi emas. O'rtacha qiymatga emas, uzun to'xtashlarga qarang.

## 5. Video ko'rinishi (tanlangan v2)

Ikki variant solishtirilib, v2 tanlangan. Reklama ham, mijoz videosi ham shu ko'rinishda:

- Kadr 1080×1920, sayt uning ichida 810×1620 (7:14), telefon ramkasisiz. Burchak 30 px, yengil soya.
- Sayt 405×810 CSS px o'lchamda, 2 baravar aniqlikda ochiladi. Bu haqiqiy telefon nisbati, shuning uchun sahifalar kesilmaydi. v1'dagi 860×1460 telefon ramkasida bosh sahifaning pasti sig'magan.
- Fon krem qog'oz, yozuvlar tepadagi bo'sh joyda. Yozuv sayt ustiga qo'yilmaydi.
- Uzunlik 60 soniyadan oshmasin (Shorts va stories).
- Sur'at sekin: har to'xtash kamida 2 s, yozuv kamida 2.3 s, yakuniy karta taxminan 6 s.

## 6. Reklama videosi

- Reklama videosi qo'lda yoziladi: Playwright va `Page.startScreencast`, keyin ffmpeg. Skriptlar repo'da yo'q.
- Screencast brauzer oynasini yozadi, oyna esa 500 px dan tor bo'lmaydi. To'g'ri usul: viewport 810×1620, masshtab 1, `--window-size=810,1620`, sahifaning viewport meta'si `width=405, initial-scale=2`.
- Yozishda tilaklar namuna bilan almashtiriladi, RSVP va ochilish so'rovlariga soxta javob beriladi. Bazaga hech narsa yozilmaydi.
- `?name=` berilsa RSVP maydonida ism tayyor turadi. Yozishdan oldin maydon tozalanadi, aks holda ism ikki marta chiqadi.
- Reklama yozuvlari ("Rasmingiz derazada ochiladi" kabi) faqat reklamada. Mijoz videosida ular yo'q.

## 7. Mijoz videosi ("Video taklifnoma")

Hamma shablonda video juftlikning haqiqiy sahifasidan yozib olinadi va 5-bo'limdagi v2 ko'rinishda chiqadi. Har shablonning o'z ssenariysi bor (`SCENARIOS`): qog'oz rangi, shrift, yakuniy kartadagi belgi, yashiriladigan joylar. Ssenariysi yo'q shablon `DEFAULT_SCENARIO` bilan olinadi, shuning uchun yangi shablonda video darhol ishlaydi.

| Shablon | Yakuniy karta belgisi | O'ziga xos joyi |
|---|---|---|
| Yasmin | aylanuvchi plastinka | har bo'lim to'liq ekran |
| Osmon | oltin muhr | sana kartasi videoda barmoq bilan artib ochiladi |
| Bog' | akvarel juftlik | sahifa faqat "Kirish" bosilgach yaratiladi |
| Anor | anor | |
| Atirgul | atirgul | |
| Kuz | barglar | |
| Registon | anor novdasi | |

Brauzer topilmasa yoki yozish xato bersa, video canvas'da chiziladi (`renderer.ts`, 35 s). Mijoz videosiz qolmasligi kerak, bu zaxira yo'l olib tashlanmasin.

Fayllar `backend/src/` ichida:

| Fayl | Vazifasi |
|---|---|
| `services/video.ts` | Navbat, kesh, sahifa ma'lumoti |
| `video/worker.ts` | Alohida jarayon, ffmpeg, zaxira yo'l |
| `video/siteRecorder.ts` | Kadrlarni olish, to'xtash joylarini hisoblash, yig'ish |
| `video/siteScenes.ts` | Shablon ssenariylari, o'lchamlar, ramka va yakuniy karta |
| `video/virtualTime.ts` | Sahifa vaqtini qo'lda yuritish |
| `video/chrome.ts` | Chromium bilan aloqa (qo'shimcha npm paketsiz) |

Qanday ishlaydi:

- Sahifadagi soat, taymer va animatsiyalar faqat kadr olinganda oldinga siljiydi. Sekin serverda ham video silliq chiqadi. Real vaqtda yozishga qaytilmasin.
- Avval Chromium kadrlarni diskka yozadi va yopiladi, keyin ffmpeg ishlaydi. 1 GB xotirali serverda ikkalasi birga sig'maydi.
- Ochish tugmasi `[data-video-open]` yoki `button[aria-expanded="false"]` bilan topiladi. Ochilish tugagani tugma sahifadan olib tashlanganidan bilinadi, soniyalar qo'lda yozilmaydi.
- To'xtash joylari ochilgandan keyin o'lchanadi: ekranga sig'adigan qo'shni bo'limlar birlashadi, ekrandan balandi varaqlanadi. Matn ko'p bo'lsa hammasi mutanosib tezlashadi.
- Bir vaqtda bitta video tayyorlanadi, vaqt chegarasi 25 daqiqa.
- Sahifaga faqat o'z saytimiz va Google Fonts ochiq. API so'rovlari to'siladi, shuning uchun ochilishlar soni oshmaydi.

Videoda ko'rsatilmaydi: RSVP, tilaklar, to'yona kartasi raqami, xarita tugmalari va "to'ygacha qoldi" sanog'i. Formalarni videoda bosib bo'lmaydi, sanoq esa ertasiga eskiradi.

O'zgartirganda:

- Video ko'rinishi o'zgarsa, `services/video.ts`dagi `SITE_VERSION` oshiriladi. Aks holda eski video keshdan chiqaveradi.
- `SITE_BOX`ning `x` va `y` qiymatlari juft son bo'ladi (yuv420p talabi).
- Yangi shablon uchun `SCENARIOS`ga yozuv qo'shiladi: `style` (ranglar va shriftlar), `emblem`, `hide`, kerak bo'lsa `sections`. Yozuvsiz ham ishlaydi, lekin yakuniy kartada belgi bo'lmaydi.
- Shablonning kirish ekrani ochilgach DOM'dan olib tashlanishi shart.
- JPEG kadrlar `colorspace` filtri bilan BT.709'ga o'tkaziladi. `scale` filtri yuv'dan yuv'ga taxminiy o'tkazadi va och ranglar ko'karib qoladi.

Muhit o'zgaruvchilari: `CHROME_PATH` (brauzer yo'li), `VIDEO_SITE_URL` (sayt manzili; lokalda standart `http://localhost:5173`). Docker image'da `chromium-headless-shell` va `font-dejavu` bo'lishi shart.

O'lchov: 0.8 yadro berilgan konteynerda Yasmin 5.5–6 daqiqa (650 MB), Osmon 3.5 daqiqa (900 MB). Haqiqiy serverda hali o'lchanmagan, 6–10 daqiqa taxmin qilinadi.

## 8. Yangi shablon qo'shish

1. Frontend: `templates/registry.ts`, `types/invitation.ts`, `index.html` (shriftlar), `platform/TemplateThumb.tsx`, `lib/music.ts`.
2. Wizard: `pages/builder/steps.tsx` va `PhotoPlacement.tsx` (rasm taklifnomada qayerga tushishi).
3. Backend: `models/Invitation.ts` (`TEMPLATE_KEYS`), `services/templateNames.ts`, `services/musicLibrary.ts`, `services/video.ts` (`DEFAULT_MUSIC`), `video/siteScenes.ts` (`SCENARIOS`).
4. Rasm joylariga `data-slot` va `useSlotFocus` qo'yiladi, wizard'dagi ko'rinish o'sha joyga aylanishi uchun.
5. Musiqa `preload="none"` va `useDeferredAudioPreload` bilan yuklanadi.

## 9. Commit va deploy

Ishchi papkada ko'pincha boshqa tugallanmagan ishlar ham turadi (bosh sahifa karuseli, Registon, ismli havolalar, hamkorlar). Shuning uchun:

1. `git worktree add --detach <vaqtinchalik papka> origin/main` bilan toza nusxa ochiladi.
2. Faqat kerakli qismlar ko'chiriladi. Aralash fayllardan (`registry.ts`, `TemplateThumb.tsx`, `PhotoPlacement.tsx`, `useRsvp.ts` va boshqalar) tegishli blok olinadi.
3. O'sha nusxada typecheck, `docker build` va asosiy sahifalar tekshiriladi.
4. `git push origin HEAD:main`, keyin `sh scripts/deploy-aws.sh`.
5. Asosiy papkada `git reset -q origin/main`. Bu fayllarga tegmaydi. `--hard` ishlatilmaydi: tugallanmagan ishlar o'chib ketadi.
6. Deploy'dan keyin bosh sahifa, barcha shablon namunalari, `/yaratish`, `/namunalar` va `/birthday` ochib ko'riladi.

Serverdagi `deploy/Caddyfile`da repo'da yo'q qo'lda kiritilgan o'zgarish bor. Bu faylni commit qilishdan oldin serverdagisi bilan solishtiring.

## 10. Holat (2026-12-15)

- beluga.uz'da ishlayapti: Yasmin shabloni (`216e96a`), sahifadan yoziladigan video (`4bf4359`) va hamma shablon uchun alohida video ssenariysi (`SITE_VERSION = 2`).
- Kutilmoqda: haqiqiy serverda birinchi videoning vaqti va xotirasini kuzatish.
- "Ya Nassini" (Georgette Sayegh) mualliflik huquqi bilan himoyalangan bo'lishi mumkin. Instagram va YouTube reklama videosining ovozini o'chirib qo'yishi ehtimoli bor.
