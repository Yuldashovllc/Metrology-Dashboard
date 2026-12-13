# Metrologiya tizimini kompyuterda ishlatish (Docker)

Bu qo'llanma saytni Replit'siz, o'z kompyuteringizda (Windows) ishlatish uchun.
Tizim ikki qismdan iborat va ikkalasi ham Docker konteynerida (container) ishlaydi:

- **app**: sayt sahifalari va API server, bitta konteynerda;
- **db**: PostgreSQL 17 baza. Ma'lumotlar `metrologiya_db-data` nomli Docker hajmida (volume) saqlanadi va kompyuter o'chib-yonsa ham yo'qolmaydi.

> Saytni Docker'siz (Node.js, pnpm va kompyuterdagi PostgreSQL bilan) ishlatayotgan bo'lsangiz, yangilash uchun pastdagi [Docker'siz ishlatganda yangilash](#dockersiz-ishlatganda-yangilash-saytni-yangilashbat) bo'limiga qarang.

## Boshlashdan oldin bilish kerak bo'lgan cheklovlar

1. **Docker Desktop litsenziyasi.** Docker Desktop shaxsiy foydalanish va kichik tashkilotlar uchun bepul: 250 kishidan kam xodim **va** yillik daromad 10 mln AQSh dollaridan kam bo'lsa (Docker Subscription Service Agreement, 2021-yil 31-avgustdan amalda). Korxonangiz bundan katta bo'lsa, ish kompyuterida Docker Desktop'ni bepul ishlatish shartnomani buzadi. Bepul muqobillari: WSL2 ichidagi Docker Engine (Apache 2.0 litsenziyasi), Rancher Desktop yoki Podman Desktop. Bu fayldagi `docker compose` buyruqlari ularda ham ishlaydi.
2. **Ish kompyuteriga dastur o'rnatish** odatda IT bo'limi ruxsatini va administrator huquqini talab qiladi. Avval IT bilan kelishing.
3. **Shaxsiy ma'lumotlar.** Bazada xodimlarning ismi va login ma'lumotlari bor. O'zbekiston Respublikasining "Shaxsga doir ma'lumotlar to'g'risida"gi O'RQ-547-son Qonuni (27¹-modda, 2021-yil apreldan) bunday ma'lumotlar O'zbekiston hududidagi serverda saqlanishini talab qiladi. Kompyuter O'zbekistonda bo'lgani uchun bu talab bajariladi, lekin korxona ma'lumotini uydagi shaxsiy kompyuterda saqlash korxonaning axborot xavfsizligi qoidalariga zid bo'lishi mumkin. Eng to'g'ri joy: korxonaning ichki serveri yoki IT ruxsat bergan ish kompyuteri.
4. **Zaxira nusxa sizning zimmangizda.** Replit bazani o'zi saqlab turardi. Endi kompyuter disk buzilsa, ma'lumot ham ketadi. Pastdagi "Zaxira nusxa" bo'limini muntazam bajaring va nusxani boshqa diskka yoki serverga ko'chiring.

## 1. Docker Desktop o'rnatish (bir marta)

1. Talablar: Windows 10 (22H2) yoki Windows 11, 64-bit, kamida 8 GB operativ xotira, BIOS'da virtualizatsiya (Intel VT-x / AMD-V) yoqilgan.
2. https://www.docker.com/products/docker-desktop/ sahifasidan "Docker Desktop for Windows" ni yuklab oling va o'rnating. O'rnatishda **"Use WSL 2 instead of Hyper-V"** belgisini qoldiring.
3. Kompyuterni qayta yoqing, Docker Desktop'ni oching va pastki chap burchakda "Engine running" yozuvi chiqquncha kuting.
4. Tekshirish: PowerShell oching va yozing:

   ```powershell
   docker compose version
   ```

   Versiya raqami chiqsa, hammasi joyida.

## 2. Loyiha fayllarini olish

1. GitHub'da `Yuldashovllc/Metrology-Dashboard` omboriga kiring (ombor yopiq, o'z akkauntingiz bilan kiring).
2. Yashil **Code** tugmasi → **Download ZIP**.
3. ZIP'ni masalan `C:\metrologiya\` papkasiga oching. Kerakli papka ichkaridagi **`Metrology-Dashboard`** papkasi: unda `docker-compose.yml` fayli bor.
4. PowerShell'da shu papkaga o'ting:

   ```powershell
   cd C:\metrologiya\Metrology-Dashboard-main\Metrology-Dashboard
   ```

## 3. Sozlamalar fayli (.env)

```powershell
copy .env.example .env
notepad .env
```

Notepad'da kamida quyidagilarni o'zgartiring va saqlang:

- `POSTGRES_PASSWORD`: baza paroli. Faqat lotin harflari va raqamlar, kamida 16 belgi (`@ : / ? # %` belgilari ulanish manzilini buzadi).
- `ADMIN_USERNAME` va `ADMIN_PASSWORD`: birinchi admin. Ular faqat baza bo'sh bo'lsa ishlatiladi. Replit'dagi ma'lumotlarni ko'chirsangiz (5-bo'lim), eski login-parolingiz ishlaydi.

`.env` faylini hech kimga yubormang va GitHub'ga yuklamang.

## 4. Ishga tushirish

**Replit'dagi ma'lumotlarni ko'chirmoqchi bo'lsangiz, avval 5-bo'limni bajaring**, keyin shu buyruqni.

```powershell
docker compose up -d --build
```

Birinchi marta 5-10 daqiqa ketadi (kutubxonalar yuklanadi va sayt yig'iladi). Keyingi safar bir necha soniya.

Brauzerda oching: **http://localhost:3000**

Holatni ko'rish:

```powershell
docker compose ps          # ikkala konteyner "Up" bo'lishi kerak
docker compose logs app    # server jurnali (xato bo'lsa shu yerda ko'rinadi)
```

Konteynerlarda `restart: unless-stopped` yozilgan: Docker Desktop kompyuter yonganda o'zi ishga tushsa (Settings → General → "Start Docker Desktop when you sign in"), sayt ham o'zi yonadi.

### O'chirish

```powershell
docker compose down
```

Ma'lumotlar saqlanib qoladi. **`docker compose down -v` ni yozmang**: `-v` bazani butunlay o'chirib yuboradi.

### Yangilash (GitHub'da kod o'zgarganda)

Yangi ZIP'ni yuklab, eski papka o'rniga oching (`.env` va `zaxira` papkasini eski papkadan ko'chirib oling), keyin:

```powershell
docker compose up -d --build
```

Baza jadvallari server ishga tushganda avtomatik yangilanadi (`drizzle-kit push`).

### Hamkasblar tarmoqdan ochishi uchun

`.env` da `APP_BIND=0.0.0.0` qiling va `docker compose up -d` ni qayta bajaring. Hamkasblar `http://<kompyuteringiz IP manzili>:3000` ni ochadi (IP manzilni `ipconfig` buyrug'i ko'rsatadi). Windows Firewall 3000-portga ruxsat so'rashi mumkin. Esda tuting: sayt https'siz ishlaydi, parollar tarmoq orqali ochiq holda boradi. Buni faqat korxona ichki tarmog'ida va IT ruxsati bilan qiling.

## 5. Replit'dagi ma'lumotlarni ko'chirish

Buni Replit akkauntingiz hali ochiq turganda qiling.

### 5.1. Replit bazasining ulanish manzilini olish

Replit loyihasida **Database** (PostgreSQL) bo'limini oching va ulanish manzilini (connection string) nusxalang. U `postgresql://...` bilan boshlanadi. Shu manzil loyihaning **Secrets** bo'limida `DATABASE_URL` nomi bilan ham turadi.

Diqqat: Replit'da ikki xil baza bo'lishi mumkin: ishlab chiqish (development) va e'lon qilingan sayt (production / deployment). Haqiqiy ish ma'lumotlari qaysi birida ekanini tekshiring. Odatda e'lon qilingan saytda ishlagan bo'lsangiz, ma'lumotlar production bazasida.

### 5.2. Ma'lumotlarni faylga olish (pg_dump)

Kompyuteringizga PostgreSQL o'rnatish shart emas: `pg_dump` Docker orqali ishlaydi. PowerShell'da, loyiha papkasida:

```powershell
mkdir zaxira -Force
docker run --rm -v "${PWD}\zaxira:/zaxira" postgres:17-alpine pg_dump --no-owner --no-acl --clean --if-exists -f /zaxira/replit.sql "BU_YERGA_REPLIT_MANZILI"
```

`BU_YERGA_REPLIT_MANZILI` o'rniga 5.1 dagi manzilni qo'shtirnoq ichida qo'ying. Natijada `zaxira\replit.sql` fayli paydo bo'ladi. Bu faylda barcha ma'lumotlar va parol xeshlari bor: uni ham `.env` kabi maxfiy saqlang.

(Natijani `>` belgisi bilan faylga yo'naltirmang: Windows PowerShell uni boshqa kodlashda yozadi va fayl buziladi. Yuqoridagi `-f` usuli to'g'ri.)

### 5.3. Faylni kompyuterdagi bazaga yuklash

Faqat bazani yoqing (sayt hali yoqilmasin), so'ng faylni yuklang:

```powershell
docker compose up -d db
docker compose exec db sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -v ON_ERROR_STOP=1 -q -f /zaxira/replit.sql'
```

Xato chiqmasa, saytni yoqing:

```powershell
docker compose up -d --build
```

Endi http://localhost:3000 da Replit'dagi login va parolingiz bilan kiring va asboblar sonini Replit'dagi bilan solishtiring.

Xato chiqsa, xabar matnini to'liq nusxalab yuboring. Yuklashda `--clean` tufayli bazadagi eski jadvallar avval o'chiriladi, keyin fayldagilari yoziladi: ya'ni bu buyruq kompyuterdagi bazadagi hamma narsani fayldagi holat bilan **almashtiradi**.

## 6. Zaxira nusxa (backup)

Kamida haftada bir marta va har yangilashdan oldin:

```powershell
docker compose exec db sh -c 'pg_dump -U $POSTGRES_USER -d $POSTGRES_DB --no-owner --no-acl --clean --if-exists -f /zaxira/zaxira.sql'
```

Fayl `zaxira\zaxira.sql` ga yoziladi. Uni sana bilan qayta nomlang (masalan `zaxira-2026-12-12.sql`) va boshqa diskka yoki serverga ko'chiring: shu kompyuterning o'zida turgan nusxa disk buzilganda yordam bermaydi.

### Zaxiradan tiklash

```powershell
docker compose stop app
docker compose exec db sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -v ON_ERROR_STOP=1 -q -f /zaxira/zaxira-2026-12-12.sql'
docker compose start app
```

Bu bazadagi hozirgi ma'lumotlarni zaxiradagi holat bilan almashtiradi.

## Docker'siz ishlatganda yangilash (saytni-yangilash.bat)

Loyiha papkasida (`pnpm-workspace.yaml` turgan joyda) `saytni-yangilash.bat` fayli bor. U GitHub'dagi yangi kodni olib, saytni ishga tayyorlab qo'yadi. Har safar kod o'zgarganda faqat shu faylni ikki marta bosing.

Fayl quyidagilarni ketma-ket bajaradi va birinchi xatoda o'zbekcha xabar bilan to'xtaydi:

1. Sayt ishlab turganini tekshiradi (8080 va 5173-portlar). Ishlab tursa, "Server" va "Sahifalar" oynalarini yopishni so'raydi, chunki ochiq sayt paketlar faylini band qilib turadi va `pnpm install` yiqiladi.
2. `main` tarmog'ida ekanligingizni va git'ga kiritilmagan o'zgarish yo'qligini tekshiradi. O'zgarish bo'lsa, hech narsani buzmasdan to'xtaydi va o'zgargan fayllarni ko'rsatadi.
3. `git pull --ff-only` bilan yangi kodni oladi va qaysi o'zgarishlar kelganini ko'rsatadi.
4. `pnpm install --frozen-lockfile` bilan paketlarni o'rnatadi.
5. Serverni yig'adi (`api-server` build).
6. Baza jadvallarini yangilaydi (`db push`). Bazaga ulanish manzili Windows'dagi foydalanuvchi o'zgaruvchisi `DATABASE_URL` dan olinadi. Fayl uni ekranga chiqarmaydi va so'ramaydi.

Oxirida "TAYYOR" yozuvi chiqadi. Shundan keyin saytni odatdagidek `saytni-ishga-tushirish.bat` bilan ishga tushiring.

**Birinchi marta:** bu fayl kompyuteringizda paydo bo'lishi uchun loyiha papkasida bir marta qo'lda `git pull` qiling. Keyingi safarlardan boshlab faqat `saytni-yangilash.bat` yetarli.

**Ish stoliga yorliq (shortcut):** faylni o'ng tugma bilan bosing, "Отправить" → "Рабочий стол (создать ярлык)" ni tanlang (inglizcha Windows'da "Send to" → "Desktop (create shortcut)"). Faylni o'zini ish stoliga ko'chirmang: u loyiha papkasida turishi kerak.

## Muammolar

| Belgi | Sabab va yechim |
|---|---|
| `POSTGRES_PASSWORD yozilmagan` | `.env` fayli yo'q yoki parol bo'sh. 3-bo'limni bajaring. |
| `port is already allocated` | 3000-port band. `.env` da `APP_PORT=3001` qiling. |
| Sayt ochiladi, lekin kirib bo'lmaydi | `.env` da `COOKIE_SECURE=false` turganini tekshiring. |
| `docker: command not found` yoki `cannot connect` | Docker Desktop ishga tushmagan. Uni oching va "Engine running" ni kuting. |
| Birinchi admin yaratilmadi | Jurnalda (`docker compose logs app`) sababi yozilgan. Ko'pincha `ADMIN_PASSWORD` 10 belgidan qisqa. |
