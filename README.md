# CodeRift · Kod jangi

**[ZIP yuklab olish](https://github.com/xayitboyevakbar0-wq/CodeRift_01/archive/refs/heads/main.zip)** · **[Brauzerda o‘ynash](https://coderift-uz.tuftedbuckle3.chatgpt.site)** · 1.2 · O‘zbek tilida · Kompyuter va telefon

CodeRift jamoaviy 3D o‘yin orqali HTML, CSS va JavaScript asoslarini mashq qilishga yordam beradi. O‘yinchi kod yozganda uning jamoasi o‘yinda yordam oladi. Piyoda askarlarni chaqiradi, tank va aviatsiya rollari texnikani ishga tushiradi, muhandis esa bazani tiklaydi.

![CodeRift jamoasi](public/squad.webp)

## Darsda sinab ko‘rish

1. [O‘yinni oching](https://coderift-uz.tuftedbuckle3.chatgpt.site). Profil uchun taxallus tanlang.
2. **O‘yinni boshlash** tugmasini bosing. Ikki jamoali o‘yinda **Piyoda** rolini tanlang.
3. **Xona yaratish** tugmasini bosing. Guruh bilan o‘ynash uchun xona kodini ulashing. Yakka sinovda bo‘sh o‘rinlarni botlar egallaydi.
4. **Jangni boshlash** tugmasini bosing. **T** orqali terminalni oching. Vazifada so‘ralgan kodni yozing. “Yordam”dan foydalansangiz, keyin shunga o‘xshash vazifani mustaqil bajarasiz.
5. **M** bilan otryad xaritasini oching. Raqamli belgini kerakli joyga suring yoki bir nechta askarni tanlab, xaritada nuqtani bosing. **Buyruq berish** bilan tasdiqlang.

O‘yinda 2–4 jamoa, har birida 4 ta o‘yinchi o‘rni va 6 ta asosiy askar bor. Piyoda rolida kod orqali 3 tagacha qo‘shimcha askarni chaqirish mumkin. 12 daraja davomida 37 ta asosiy topshiriq, mustaqil sinovlar va XP reytingi mavjud.

## Loyihani yuklab olish

GitHub sahifasida **Code → Download ZIP** ni tanlang. Arxivni to‘liq oching. Kompyuterda alohida nusxani ishga tushirish uchun [Node.js 24](https://nodejs.org/) kerak. O‘yin uchun qo‘shimcha paketlar o‘rnatish talab qilinmaydi.

**Windows** — ochilgan papkada `Start-Windows.cmd` faylini ikki marta bosing. O‘yin paytida terminal oynasi ochiq tursin.

**Windows, macOS yoki Linux** — loyiha papkasida terminalni ochib, quyidagilarni bajaring.

```sh
node --version
node start.mjs
```

Brauzerda [mahalliy o‘yinni oching](http://127.0.0.1:3030/). Serverni to‘xtatish uchun **Ctrl+C** ni bosing. O‘yin serveri kerak bo‘lgani uchun `index.html` faylini bevosita ochish yetarli emas.

Mahalliy server odatda faqat shu kompyuterdan ochiladi. Profil va natijalar birinchi ishga tushirishda yaratiladigan `coderift.sqlite` bazasida saqlanadi. Mahalliy va onlayn natijalar alohida saqlanadi. Bir nechta qurilmada birga o‘ynash uchun sahifa boshidagi onlayn havoladan foydalaning.

## Boshqaruv

| Tugma | Amal |
| --- | --- |
| WASD, Shift, Space | Yurish, yugurish, sakrash |
| Sichqoncha, C | Atrofga qarash, kursorni ko‘rsatish yoki yashirish |
| V | Birinchi yoki uchinchi shaxs kamerasini tanlash |
| T | Kod terminalini ochish |
| M | Piyoda rolida otryad xaritasini ochish |
| P, Tab | Sozlamalar, jamoalar hisobi |

Telefonda ekrandagi **Xarita** va **Kod yozish** tugmalaridan foydalaning. Telefonni yoniga burish qulay.

## Dasturchilar uchun

- `app/common.js`, `app/tasks.js` va `app/study.js` darslar, vazifalar va javoblarni tekshirishni boshqaradi.
- `app/match.js`, `app/board.js`, `app/patrol.js` va `app/tactics.js` jang, xarita va botlar harakatiga javob beradi.
- `app/scene.js`, `app/models.js` va `app/air.js` 3D sahna, personajlar va parvozni chizadi.
- `start.mjs`, `localdb.mjs`, `app/api/` va `drizzle/` mahalliy server va SQLite bazasi bilan ishlaydi.

Sinovlarni ishga tushirish uchun `npm test` buyrug‘ini bajaring. Sinovlar alohida vaqtinchalik bazadan foydalanadi.

Three.js litsenziyasi [public/THREE-LICENSE.txt](public/THREE-LICENSE.txt) faylida, shriftlar litsenziyalari [public/fonts](public/fonts) papkasida.
