# Vocabulary — Telegram mini app

Bolalar uchun inglizcha so'z testi. Asosi — «4000 Essential English Words»
kitobining 1-jildi (30 unit × 20 so'z). Boshida Unit 1–6 ochiq, qolganlarini
o'qituvchi paneldan o'zi ochadi.

- **O'quvchi** botni Telegram'da ochadi: so'zlarni o'qiydi va tinglaydi,
  keyin test ishlaydi (har unitda 20 ta savol). Natija yulduzlar bilan
  ko'rsatiladi.
- **O'qituvchi** `/teacher` sahifasida barcha o'quvchilarning natijalarini
  ko'radi: unitlar bo'yicha eng yaxshi natija, urinishlar va ko'p xato
  qilinadigan so'zlar. Shu yerda unitlarni ochadi yoki yopadi. Sahifa
  kompyuterning katta ekraniga moslangan.

Texnologiyalar: Next.js 16, Tailwind CSS 4, Postgres (Vercel Storage orqali
Neon). Node.js 20.9 yoki undan yangi versiyasi kerak.

---

## Vercel'ga joylash

### 1. Loyihani Vercel'ga yuklash

Ikki yo'l bor:

- **GitHub orqali (tavsiya etiladi):** kodni GitHub repozitoriyga yuklang.
  Keyin Vercel'da **Add New → Project** ni bosib, shu repozitoriyni tanlang.
  Framework avtomatik «Next.js» deb aniqlanadi, boshqa sozlamani o'zgartirish
  shart emas.
- **CLI orqali:** loyiha papkasida quyidagilarni bajaring:
  ```bash
  npm install
  npx vercel        # birinchi marta: login va yangi loyiha yaratish
  ```

Birinchi deploy xato bilan tugashi yoki ma'lumotlar bazasi xatosini berishi
mumkin. Bu normal holat: baza hali ulanmagan. 2- va 3-qadamlardan keyin
qayta deploy qilinadi.

### 2. Ma'lumotlar bazasini ulash

Vercel'da loyihani oching va quyidagilarni bajaring:

1. **Storage → Create Database → Postgres (Neon)** ni tanlang.
2. Bazani shu loyihaga ulang (**Connect Project**).
3. Vercel `DATABASE_URL` o'zgaruvchisini o'zi qo'shadi, buni qo'lda qilish
   shart emas.

Jadvallar (`users`, `attempts`) birinchi so'rovda avtomatik yaratiladi. SQL
yozish yoki migratsiya qilish kerak emas.

### 3. Environment Variables

**Settings → Environment Variables** bo'limiga quyidagilarni qo'shing.
Environment sifatida **Production** ni tanlang (xohlasangiz Preview ham):

| O'zgaruvchi | Majburiymi | Nima | Qayerdan olinadi |
|---|---|---|---|
| `BOT_TOKEN` | **ha** | Telegram bot tokeni | @BotFather → `/newbot` (yoki mavjud bot: `/mybots` → API Token) |
| `ADMIN_IDS` | **ha** | O'qituvchilarning Telegram ID'lari, vergul bilan: `123456789,987654321` | @userinfobot ga yozing (pastdagi «O'qituvchi ID'sini bilish» bo'limiga qarang) |
| `TEACHER_PASSWORD` | tavsiya | Kompyuter brauzeridan (Telegram'siz) `/teacher` ga kirish paroli | O'zingiz o'ylab topasiz |
| `SESSION_SECRET` | yo'q | O'qituvchi sessiyasi cookie'sini imzolash kaliti. Berilmasa `BOT_TOKEN` ishlatiladi | Istalgan uzun tasodifiy satr |
| `DATABASE_URL` | **ha** | Postgres manzili | 2-qadamda avtomatik qo'shiladi |

Bu bot faqat mini appni ochadi va xabarlarga javob bermaydi. Shuning uchun
webhook sozlash **shart emas**.

### 4. Qayta deploy

**Deployments** bo'limida oxirgi deploy'ning **⋯** menyusidan **Redeploy** ni
bosing. Yangi env o'zgaruvchilar faqat yangi deploy'da kuchga kiradi.

Tayyor bo'lgach, Vercel loyihaga manzil beradi, masalan
`https://vocabulary-xxxx.vercel.app`. Shu manzilni nusxalab oling, keyingi
qadamda kerak bo'ladi.

### 5. Mini appni botga ulash (@BotFather)

1. @BotFather → `/mybots` → botni tanlang.
2. **Bot Settings → Menu Button → Configure menu button** ni tanlang.
3. 4-qadamdagi manzilni (`https://...vercel.app`) yuboring.
4. Tugma uchun nom yozing, masalan: `So'zlar testi`.

Shundan keyin botdagi chat ichida pastki chap burchakda tugma paydo bo'ladi.
U mini appni ochadi.

Xohlasangiz, `/newapp` orqali alohida Mini App ham yaratish mumkin. U
`t.me/botingiz/app` ko'rinishidagi havolani beradi va uni o'quvchilarga
yuborish qulay.

---

## O'qituvchi paneli

Panelga ikki yo'l bilan kirish mumkin:

1. **Telegram orqali:** botni oching. Agar sizning ID'ingiz `ADMIN_IDS` da
   bo'lsa, bosh sahifada yashil **«O'qituvchi paneli»** tugmasi chiqadi.
   Telegram Desktop'da ochsangiz, katta ekranda ko'rish qulay bo'ladi.
2. **Oddiy brauzer orqali:** `https://...vercel.app/teacher` manzilini oching
   va `TEACHER_PASSWORD` ni kiriting. Sessiya 30 kun saqlanadi.

### O'qituvchi ID'sini bilish

Eng oson yo'li: Telegram'da @userinfobot ga istalgan xabar yozing, u sizning
ID raqamingizni qaytaradi. O'sha raqamni `ADMIN_IDS` ga qo'shing va Redeploy
qiling.

---

## Tez-tez kerak bo'ladigan o'zgarishlar

- **Unitlarni ochish/yopish:** o'qituvchi panelidagi «Unitlarni ochish»
  bo'limida unit raqamini bosing. O'zgarish bazaga yoziladi va o'quvchilarda
  darhol ko'rinadi, qayta deploy shart emas. Boshlang'ich ro'yxat
  (`DEFAULT_UNLOCKED`) `src/lib/config.ts` faylida turibdi.
- **So'zlar:** `clear.json` faylida turibdi (`word`, `uz`, `type`).
  `book1.json` da to'liq ma'lumot bor: transkripsiya, ta'rif, misol.

---

## Lokal ishga tushirish

```bash
npm install
npm run dev
```

`http://localhost:3000` manzilini oching. Lokal rejimda Telegram ham, baza ham
shart emas:

- avtomatik «Test O'quvchi» sifatida kirasiz, u o'qituvchi huquqiga ham ega;
- natijalar xotirada saqlanadi va server qayta ishga tushganda o'chadi.

Haqiqiy bazani lokalda sinash uchun `.env.example` faylidan `.env.local` yarating
va `DATABASE_URL` ni to'ldiring.

## Xavfsizlik

- Har bir so'rovda server Telegram imzosini (`initData`) `BOT_TOKEN` bilan
  tekshiradi. Imzosiz yoki 24 soatdan eski so'rovlar rad etiladi.
- Test balli serverda qayta hisoblanadi, shuning uchun o'quvchi natijani
  soxtalashtira olmaydi.
- Qulflangan unitlarga test topshirib bo'lmaydi.

## Tuzilishi

```
src/
  app/
    page.tsx                  bosh sahifa (unitlar)
    unit/[unit]/page.tsx      unit so'zlari
    unit/[unit]/test/         test
    teacher/                  o'qituvchi paneli
    api/me                    foydalanuvchi + natijalari
    api/attempts              test natijasini saqlash
    api/units                 ochiq unitlar ro'yxati
    api/teacher/...           statistika, kirish, unitlarni ochish
  components/                 UI komponentlar
  lib/config.ts               unitlar, boshlang'ich ochiqlari, ranglar
  lib/server/                 auth, Telegram imzosi, ma'lumotlar bazasi
clear.json                    1-kitob so'zlari
```
