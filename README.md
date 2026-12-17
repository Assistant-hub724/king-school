# KING School Academy — sayt va Admin ilova

TypeScript’da yozilgan ikki qismli loyiha. Ikkalasini ham telefon yoki kompyuterga ilova (PWA) sifatida o‘rnatish mumkin.

| Qism | Fayl | Vazifasi |
|---|---|---|
| Sayt | `index.html` | Hamma ko‘radigan sayt: kurslar, ustozlar, QR ma’lumotnoma, Telegram orqali ro‘yxatdan o‘tish |
| Admin ilova | `admin.html` | Markaz, kurslar, narxlar va xodimlarni tahrirlash, eksport va import |

## Tayyor fayllar

Hostingga yuklanadigan hamma narsa `dist/` papkasida. Shu papka ichidagi **barcha** fayllarni hostingga joylang
(GitHub Pages, Netlify, Vercel, oddiy hosting — istalgani mos keladi).

- Sayt manzili: `https://sizning-saytingiz.uz/`
- Admin ilova: `https://sizning-saytingiz.uz/admin.html`

## Ma’lumotlarni yangilash

1. `admin.html` ni oching va ma’lumotlarni o‘zgartiring. O‘zgarishlar shu qurilmada avtomatik saqlanadi.
2. Natijani tekshirish uchun «Saytda ko‘rish» tugmasini bosing.
3. «data.json yuklab olish» tugmasini bosing.
4. GitHub’da repozitoriyning `public` papkasini oching → **Add file → Upload files** → yangi `data.json` ni tashlang → **Commit changes**.
   GitHub Actions saytni avtomatik qayta yig‘adi, 1–2 daqiqada u hamma uchun yangilanadi.

Admin ilovada qilingan o‘zgarish hostingdagi `data.json` almashtirilmaguncha boshqalarga ko‘rinmaydi.
Shuning uchun begona odam `admin.html` ni ochsa ham saytni buza olmaydi.

## Dasturchi uchun

Talab: Node.js 20+.

```powershell
npm install
npm run build      # TypeScript tekshiruvi va dist/ ga yig‘ish
npm run serve      # dist/ ni http://localhost:5173 da ochish
npm run dev        # o‘zgarishlarni kuzatib qayta yig‘ish
```

Tuzilishi:

- `src/shared/` — umumiy modullar:
  - `types.ts`, `defaults.ts`, `data.ts` — ma’lumotlar;
  - `i18n.ts` — lotin/kirill;
  - `qr.ts` — QR kodlar;
  - `nav.ts` — sidebar va iOS uslubidagi surish mumkin bo‘lgan pastki panel;
  - `modal.ts`, `reveal.ts`, `util.ts` — yordamchi modullar.
- `src/site/main.ts` — sayt.
- `src/admin/main.ts` — Admin ilova.
- `src/styles/` — uslublar. Ranglar logodagi oq va to‘q ko‘k (`#0b1d6b`).
- `public/` — logo, ikonkalar, `data.json`, manifestlar, `sw.js` (oflayn rejim).
- `old/` — oldingi bitta HTML fayldan iborat versiya (zaxira).

Yig‘ish uchun `esbuild-wasm` ishlatiladi. U WebAssembly’da ishlaydi, shuning uchun Windows’ning Application Control siyosati uni bloklamaydi.
