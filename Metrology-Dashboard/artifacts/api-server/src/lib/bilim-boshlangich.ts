// Bilim bazasining boshlang'ich maqolalari va atamalari.
//
// Matnlar o'z so'zlarimiz bilan yozilgan: standart yoki qonun matni ko'chirilmagan,
// faqat mazmuni, band raqamlari va manbasi ko'rsatilgan. Har bir raqam, formula
// va hujjat uchun "manbalar" qatorida qayerdan olingani yozilgan.
// Manbalar 2026-yil 13-dekabrda ochib ko'rilgan. Amaldagi tahrirni har doim
// rasmiy manbada (lex.uz, bipm.org, iso.org, iec.ch) qayta tekshiring.
//
// Yangi boshlang'ich maqola qo'shish: ro'yxatga yangi "kalit" bilan yozing.
// Server ishga tushganda kaliti bazada yo'q yozuvlarni qo'shadi. Bazadagi
// yozuvni bu yerdan o'zgartirib bo'lmaydi: u saytda tahrirlanadi.

import type { BilimKategoriya } from "@workspace/db";

export interface BoshlangichMaqola {
  kalit: string;
  sarlavha: string;
  kategoriya: BilimKategoriya;
  qisqacha: string;
  teglar: string;
  matn: string;
  manbalar: string;
}

export interface BoshlangichAtama {
  kalit: string;
  atama: string;
  ruscha: string;
  inglizcha: string;
  tarif: string;
  manba: string;
}

const QONUN = "\"Metrologiya to'g'risida\"gi Qonun, O'RQ-614 (yangi tahrir, 07.04.2020)";
const QONUN_URL = "https://lex.uz/acts/4782813";
const VIM = "JCGM 200:2012, VIM 3-nashr (International vocabulary of metrology)";
const VIM_URL = "https://www.bipm.org/en/web/guest/publications/guides";

export const BOSHLANGICH_MAQOLALAR: BoshlangichMaqola[] = [
  {
    kalit: "qiyoslash-va-kalibrlash",
    sarlavha: "Qiyoslash va kalibrlash: farqi nimada",
    kategoriya: "qiyoslash-kalibrlash",
    qisqacha:
      "Qiyoslash (поверка, verification) vositani talablarga mos yoki mos emas deb topadi; kalibrlash (калибровка, calibration) uning haqiqiy tavsiflarini aniqlaydi.",
    teglar: "qiyoslash, poverka, kalibrlash, kalibrovka, verification, calibration, qonun",
    matn: `## Qisqa javob

- **Qiyoslash** (поверка, verification): vosita o'ziga qo'yilgan metrologik talablarga mosligini aniqlash va tasdiqlash. Natija ikki xil bo'ladi: yaroqli yoki yaroqsiz.
- **Kalibrlash** (калибровка, calibration): vositani etalon bilan solishtirib, uning metrologik tavsiflarini (ko'rsatish va haqiqiy qiymat orasidagi bog'liqlik, noaniqlik) aniqlash. Natija: kalibrlash sertifikatidagi qiymatlar va noaniqlik.

Ikkala ta'rif ham Qonunning 3-moddasida berilgan (o'z so'zlarimiz bilan qisqartirildi).

## Qaysi vosita qiyoslanadi

- Qonunning 25-moddasiga ko'ra, qiyoslanishi shart bo'lgan o'lchash vositalari guruhlari ro'yxatini vakolatli davlat organi tasdiqlaydi. Natijasi davlat ahamiyatiga ega guruhlar ro'yxatini Vazirlar Mahkamasi tasdiqlaydi.
- Amaldagi ro'yxat: O'zstandart agentligi direktorining buyrug'i, Adliya vazirligida 10.02.2025 da 3606-son bilan ro'yxatga olingan.
- Qonunning 20-moddasida davlat metrologik nazorati qo'llaniladigan sohalar sanalgan. Ular orasida yoqilg'i-energetika resurslari hisobi, zaharli, yonuvchan va portlovchi moddalar, sanoat xavfsizligi, mehnat xavfsizligi, favqulodda vaziyatlar va yong'in xavfsizligi bor. Gaz-kimyo korxonasidagi ko'p vositalar shu sohalarga tushadi.

## Kalibrlash qachon yetarli

- Ro'yxatga kirmagan vositalar uchun kalibrlash yetarli bo'lishi mumkin (Qonun, 26-modda).
- 26-moddada akkreditatsiyalangan kalibrlash natijalaridan foydalanish tartibi ham bor. Aniq so'zlarini lex.uz'dagi matndan o'qing: bu yerda faqat mazmuni berilgan.

## Amaliy qoida

1. Vosita turini 3606-son ro'yxat bilan solishtiring.
2. Ro'yxatda bo'lsa: qiyoslash, akkreditatsiyalangan organda, belgilangan oraliqda.
3. Ro'yxatda bo'lmasa: kalibrlash yoki ichki tekshiruv, oraliqni korxona o'zi asoslaydi ("Qiyoslash oralig'ini belgilash" maqolasiga qarang).
4. Har ikki holatda ham guvohnoma yoki sertifikat raqamini asbob kartasiga yozing.

## Nizomlar

Vazirlar Mahkamasining 29.08.2020 dagi 528-son qarori beshta nizomni tasdiqlagan, ular orasida o'lchash vositalarini **qiyoslash** nizomi va **kalibrlash** nizomi bor. Qiyoslash nizomining 5-bandida qiyoslashlararo oraliq va qiyoslash belgisi tushunchalari, 7-bandida davriy qiyoslash oraliq oxirida o'tkazilishi aytilgan.`,
    manbalar: [
      `${QONUN}: 3, 20, 25, 26-moddalar. ${QONUN_URL}`,
      "VMQ 29.08.2020 dagi 528-son qarori (keyinchalik 114, 371, 564-son qarorlar bilan o'zgartirilgan). https://lex.uz/acts/4975268",
      "O'zstandart agentligi, metrologiya faoliyati sahifasi (qiyoslanadigan vositalar ro'yxati). https://gov.uz/oz/standart/activity_page/metrologiya",
    ].join("\n"),
  },
  {
    kalit: "qiyoslash-oraligi",
    sarlavha: "Qiyoslash oralig'ini (MPI) belgilash va o'zgartirish",
    kategoriya: "qiyoslash-kalibrlash",
    qisqacha:
      "ILAC-G24:2022 / OIML D 10:2022 qo'llanmasidagi beshta usul va boshlang'ich oraliqni tanlashda nimalarga qaraladi.",
    teglar: "MPI, oraliq, interval, межповерочный интервал, ILAC-G24, OIML D 10, staircase, kalibrlash oralig'i",
    matn: `## Avval: qaysi vosita

- **Qiyoslanishi shart vositalar**: oraliq vosita turi uchun belgilangan bo'ladi, korxona uni o'zi uzaytira olmaydi. Aniq tartibni VMQ-528 bilan tasdiqlangan Qiyoslash nizomidan tekshiring.
- **Kalibrlanadigan va ichki nazoratdagi vositalar**: oraliqni korxona o'zi asoslaydi. Quyidagi usullar shu holat uchun.

## Boshlang'ich oraliq

ILAC-G24:2022 / OIML D 10:2022 ning 5-bo'limi boshlang'ich oraliqni xavfni baholash asosida tanlashni tavsiya qiladi. Hisobga olinadiganlar:

- ishlab chiqaruvchining tavsiyasi;
- dreyf (siljish) va barqarorlik bo'yicha ma'lumot;
- qanchalik ko'p va og'ir sharoitda ishlatilishi;
- atrof-muhit (harorat, tebranish, chang, agressiv muhit);
- talab qilinadigan aniqlik va xatoning oqibati;
- shunga o'xshash vositalar bo'yicha korxonadagi tajriba.

## Oraliqni o'zgartirish usullari (6-bo'lim)

1. **Avtomatik yoki "zinapoya" usuli** (staircase, kalendar vaqti bo'yicha): vosita ruxsat chegarasida chiqsa oraliq uzaytiriladi, chiqmasa qisqartiriladi.
2. **Nazorat kartasi** (control chart): bir xil nuqtalardagi natijalar grafikka chiziladi, dreyf tezligidan oraliq hisoblanadi.
3. **Ishlagan vaqt bo'yicha** ("in-use" time): oraliq kalendar bilan emas, ish soatlari bilan o'lchanadi.
4. **Ishlash joyida tekshirish** (in-service checking, "black box"): asosiy parametrlar oraliq ichida ham tez-tez tekshiriladi, xato topilsa to'liq kalibrlash qilinadi.
5. **Boshqa statistik usullar.**

## Bizning saytda

Asbob kartasidagi "MPI (oy)" maydoni va qiyoslash tarixi 1 va 2-usullar uchun boshlang'ich ma'lumot bo'ladi. Har safar natija "yaroqsiz" chiqqanini tarixga yozib boring: oraliqni qisqartirish kerakligini shundan bilasiz.`,
    manbalar: [
      "ILAC-G24:2022 / OIML D 10:2022 \"Guidelines for the determination of recalibration intervals of measuring equipment\", 5 va 6-bo'limlar (2007 yilgi nashr o'rniga). Rasmiy matn ilac.org va oiml.org saytlarida.",
      "OIML D 10, 2007 yilgi nashr (taqqoslash uchun). https://www.oiml.org/en/files/pdf_d/d010-e07.pdf",
      "VMQ 29.08.2020 dagi 528-son qarori, Qiyoslash nizomi, 5 va 7-bandlar. https://lex.uz/acts/4975268",
    ].join("\n"),
  },
  {
    kalit: "noaniqlik-gum",
    sarlavha: "O'lchash noaniqligini baholash: GUM bo'yicha qisqa yo'l",
    kategoriya: "noaniqlik",
    qisqacha:
      "A va B turdagi standart noaniqlik, yig'ma noaniqlik va kengaytirilgan noaniqlik (k = 2). Manometrni kalibrlash misolida.",
    teglar: "noaniqlik, неопределенность, uncertainty, GUM, JCGM 100, k=2, budjet, byudjet",
    matn: `## Qadamlar

1. **Model yozing**: natija qaysi kattaliklarga bog'liq (y = f(x1, x2, ...)).
2. **Har bir manba uchun standart noaniqlik** u(xi) toping.
3. **Yig'ma standart noaniqlik** u_c(y) ni hisoblang.
4. **Kengaytirilgan noaniqlik** U = k · u_c ni hisoblang va natija bilan birga yozing.

## A turi: takroriy o'lchashlardan

n marta o'lchab, tajribaviy standart og'ish s topiladi. O'rtacha qiymatning standart noaniqligi:

\`u = s / √n\`

## B turi: boshqa ma'lumotlardan

Sertifikat, pasport, ajrata olish qobiliyati, harorat ta'siri va hokazo.

- Sertifikatda U va k berilgan bo'lsa: \`u = U / k\`.
- Faqat chegaralar ±a ma'lum, ichida har qanday qiymat teng ehtimolli bo'lsa (to'g'ri burchakli taqsimot): \`u = a / √3\` (GUM, 4.3.7).
- Raqamli asbobning ajrata olish qobiliyati d bo'lsa, a = d/2.

## Yig'ma noaniqlik

Kirish kattaliklari o'zaro bog'liq bo'lmasa (GUM, 5.1.2, 10-formula):

\`u_c² = Σ (ci · u(xi))²\`

Bu yerda ci = ∂f/∂xi sezgirlik koeffitsienti (GUM, 5.1.3). Oddiy qo'shiladigan modelda ci = 1.

## Kengaytirilgan noaniqlik

\`U = k · u_c\` (GUM, 6.2.1, 18-formula). k = 2 taxminan 95 % ishonch darajasiga, k = 3 taxminan 99 % ga mos keladi (GUM, 6.3.3).

## Misol: raqamli manometrni kalibrlash, 1 nuqta

| Manba | Turi | Ma'lumot | u, MPa |
|---|---|---|---|
| Etalon manometr | B | sertifikat: U = 0,020 MPa, k = 2 | 0,0100 |
| Ajrata olish qobiliyati | B | d = 0,01 MPa, a = 0,005 MPa | 0,0029 |
| Takrorlanuvchanlik | A | s = 0,012 MPa, n = 5 | 0,0054 |

- u_c = √(0,0100² + 0,0029² + 0,0054²) ≈ 0,0117 MPa
- U = 2 · 0,0117 ≈ 0,023 MPa (k = 2, taxminan 95 %)

Natija shunday yoziladi: "xatolik 0,04 MPa, U = 0,023 MPa (k = 2)". Raqamlar faqat misol uchun olingan.

## Diqqat

- Etalonning noaniqligi tekshirilayotgan vositaning ruxsat etilgan xatoligidan ancha kichik bo'lishi kerak. Aks holda "yaroqli/yaroqsiz" qarori ishonchsiz bo'ladi.
- Laboratoriya noaniqlikni baholashi ISO/IEC 17025:2017 ning 7.6-bandi talabi.`,
    manbalar: [
      "JCGM 100:2008 (GUM) \"Evaluation of measurement data – Guide to the expression of uncertainty in measurement\": 4.3.7, 5.1.2 (10-formula), 5.1.3, 6.2.1 (18-formula), 6.3.1, 6.3.3. https://www.iso.org/sites/JCGM/GUM/JCGM100/C045315e-html/C045315e_FILES/MAIN_C045315e/05_e.html",
      "GUM 6-bo'lim (kengaytirilgan noaniqlik). https://www.iso.org/sites/JCGM/GUM/JCGM100/C045315e-html/C045315e_FILES/MAIN_C045315e/06_e.html",
      "BIPM, JCGM qo'llanmalari ro'yxati (GUM va unga qo'shimchalar, jumladan JCGM 100:2008/Amd.1:2026). https://www.bipm.org/en/web/guest/publications/guides",
      "ISO/IEC 17025:2017, 7.6-band (o'lchash noaniqligini baholash).",
    ].join("\n"),
  },
  {
    kalit: "iso-17025-tuzilishi",
    sarlavha: "ISO/IEC 17025:2017 tuzilishi va auditga tayyorgarlik",
    kategoriya: "iso-17025",
    qisqacha:
      "Standartning 4–8-bo'limlari nima haqida va auditor odatda nimani so'raydi. O'zbekistonda O'z DSt ISO/IEC 17025:2019 sifatida amal qiladi.",
    teglar: "ISO 17025, 17025, akkreditatsiya, audit, laboratoriya, O'z DSt, ГОСТ ISO/IEC 17025",
    matn: `## Bo'limlar

| Bo'lim | Mazmuni |
|---|---|
| 4 | Umumiy talablar: xolislik (4.1), maxfiylik (4.2) |
| 5 | Tuzilmaga talablar: yuridik javobgarlik, rahbariyat, vakolatlar |
| 6 | Resurslar: xodimlar (6.2), binolar va sharoit (6.3), uskunalar (6.4), metrologik kuzatuvchanlik (6.5), tashqaridan olinadigan xizmatlar (6.6) |
| 7 | Jarayonlar: 7.1–7.11, jumladan noaniqlik (7.6), natijalar ishonchliligini ta'minlash (7.7), hisobot (7.8), nomuvofiq ish (7.10), ma'lumotlarni boshqarish (7.11) |
| 8 | Boshqaruv tizimi: A yoki B variant (8.1), 8.2–8.9 |

## Auditor ko'p so'raydigan narsalar

- **6.4 Uskunalar**: har bir uskunaning ro'yxati, kalibrlash holati, keyingi muddati, yaroqsiz uskunaning belgilanishi. Bizning saytdagi asboblar ro'yxati va "Etalonlar" bo'limi shu talabga javob beradi.
- **6.5 Kuzatuvchanlik**: etalonlaringiz qaysi sertifikat orqali milliy etalonga bog'langani.
- **6.2 Xodimlar**: kim nima qilishga vakolatli, malaka hujjatlari.
- **7.6 Noaniqlik**: har bir kalibrlash turi uchun noaniqlik byudjeti.
- **7.7 Natijalar ishonchliligi**: oraliq tekshiruvlar, laboratoriyalararo solishtirishlar.
- **7.10 Nomuvofiq ish**: etalon yaroqsiz chiqsa, u bilan tekshirilgan vositalar bo'yicha nima qilingani.
- **7.11 Ma'lumotlarni boshqarish**: dastur (shu sayt ham) kim tomonidan o'zgartirilgani, zaxira nusxa.

## O'zbekistonda

Rasmiy vazirlik sahifasida 2025-yilda akkreditatsiyalangan laboratoriya uchun "O'z DSt ISO/IEC 17025:2019" ko'rsatilgan. Bu standart.uz'da tekshirilmadi, shuning uchun raqamini O'zstandart agentligi katalogidan aniqlashtiring.

Standart matni pullik: bu maqolada faqat bo'lim nomlari va mazmuni berilgan.`,
    manbalar: [
      "ISO/IEC 17025:2017 \"General requirements for the competence of testing and calibration laboratories\", mundarija (iTeh namunaviy sahifasi). https://cdn.standards.iteh.ai/samples/66912/47063b25710044d7a9523b36b0258047/ISO-IEC-17025-2017.pdf",
      "O'z DSt ISO/IEC 17025:2019 eslatilgan rasmiy sahifa (ikkilamchi manba). https://gov.uz/mingeo/news/view/40184",
      "\"Muvofiqlikni baholash organlarini akkreditatsiya qilish to'g'risida\"gi Qonun, O'RQ-820, 27.02.2023. https://lex.uz/en/docs/6392307",
    ].join("\n"),
  },
  {
    kalit: "ozbekiston-normativ-baza",
    sarlavha: "O'zbekiston metrologiya normativ bazasi: qaysi hujjat nima uchun",
    kategoriya: "normativ",
    qisqacha:
      "Metrologiya qonuni, VMQ-528 nizomlari, texnik jihatdan tartibga solish va akkreditatsiya qonunlari, qiyoslanadigan vositalar ro'yxati va asosiy tashkilotlar.",
    teglar: "qonun, O'RQ-614, VMQ-528, O'RQ-819, O'RQ-820, lex.uz, O'zstandart, O'zMMI, akkreditatsiya",
    matn: `## Asosiy hujjatlar

| Hujjat | Nima uchun kerak |
|---|---|
| "Metrologiya to'g'risida"gi Qonun, O'RQ-614, 07.04.2020 (2020-yil 9-oktabrdan kuchda) | Atamalar (3-m.), o'lchash vositasi (16-m.), metrologik nazorat obyektlari (19-m.) va sohalari (20-m.), qiyoslash (25-m.), kalibrlash (26-m.) |
| VMQ qarori, 29.08.2020, No 528 | Beshta nizom: davlat sinovlari, metrologik attestatsiya, qiyoslash, sinov uskunalarini attestatsiyalash, kalibrlash |
| VMQ qarorlari No 114 (11.03.2022), No 371 (01.07.2024), No 564 (12.09.2024) | 528-son qaroriga kiritilgan o'zgarishlar |
| "Texnik jihatdan tartibga solish to'g'risida"gi Qonun, O'RQ-819, 27.02.2023 | Muvofiqlikni baholash |
| "Muvofiqlikni baholash organlarini akkreditatsiya qilish to'g'risida"gi Qonun, O'RQ-820, 27.02.2023 | Laboratoriya va metrologik xizmatlarni akkreditatsiyalash |
| Qiyoslanishi shart vositalar turlari ro'yxati (Agentlik buyrug'i, AV 3606, 10.02.2025) | Qaysi vosita qiyoslanadi |

## Tashkilotlar

- **O'zbekiston texnik jihatdan tartibga solish agentligi (O'zstandart)**: davlat reestrlari, normativ hujjatlar, savol-javoblar.
- **O'zbekiston milliy metrologiya instituti (O'zMMI, nim.uz)**: milliy etalonlar, atamalar, narxlar, onlayn ariza (e-metrologiya.uz).
- **Akkreditatsiya markazi (akkred.uz)**: akkreditatsiyalangan organlar reestri. Tashqi laboratoriyaga vosita yuborishdan oldin uning akkreditatsiya sohasini shu yerda tekshiring.

## Eslatma

Qonun 2020-yildan keyin ham o'zgartirilgan (lex.uz'da 2024-yil 28-yanvardagi tahrir ko'rsatilgan). Hujjatga tayanishdan oldin lex.uz'dagi amaldagi tahrirni oching.`,
    manbalar: [
      `${QONUN}: 3, 16, 19, 20, 25, 26-moddalar. ${QONUN_URL}`,
      "VMQ 29.08.2020 dagi 528-son qarori va unga o'zgartirishlar. https://lex.uz/acts/4975268",
      "O'RQ-819, 27.02.2023. https://lex.uz/docs/2248101",
      "O'RQ-820, 27.02.2023. https://lex.uz/en/docs/6392307",
      "O'zstandart agentligi, metrologiya sahifasi. https://gov.uz/oz/standart/activity_page/metrologiya",
      "O'zbekiston milliy metrologiya instituti. https://nim.uz/",
      "Akkreditatsiya markazi. https://akkred.uz",
    ].join("\n"),
  },
  {
    kalit: "kuzatuvchanlik-zanjiri",
    sarlavha: "Metrologik kuzatuvchanlik: ish asbobidan milliy etalongacha",
    kategoriya: "qiyoslash-kalibrlash",
    qisqacha:
      "Har bir o'lchash natijasi uzilmagan kalibrlashlar zanjiri orqali SI birligiga bog'lanishi kerak. Zanjirni qanday ko'rsatish va tekshirish.",
    teglar: "kuzatuvchanlik, прослеживаемость, traceability, etalon, zanjir, KCDB, CMC",
    matn: `## Zanjir

1. Sexdagi ish asbobi (manometr, termometr, o'zgartkich).
2. Bo'limdagi ishchi etalon (masalan, kalibrator yoki etalon manometr).
3. O'zMMI yoki akkreditatsiyalangan laboratoriyadagi yuqoriroq etalon.
4. O'zbekiston milliy (birlamchi) etalonlari. O'zMMI saytida ularning ro'yxati bor.
5. Xalqaro solishtirishlar va BIPM KCDB bazasidagi kalibrlash imkoniyatlari (CMC).

Har bir bo'g'inda: sertifikat, uning muddati va noaniqlik bo'lishi kerak. Zanjirning biror joyida muddati o'tgan sertifikat bo'lsa, kuzatuvchanlik uziladi.

## Teskari kuzatuvchanlik

Etalon qiyoslashda yaroqsiz chiqsa, oxirgi yaroqli qiyoslashdan beri u bilan tekshirilgan barcha ish asboblarini topish kerak. Bu ISO/IEC 17025 ning 7.10-bandidagi nomuvofiq ish bilan bog'liq. Saytdagi "Etalonlar" bo'limi (qo'shilgan bo'lsa) shu ro'yxatni ko'rsatadi.

## Auditda nima ko'rsatiladi

- etalonlar ro'yxati va ularning amaldagi sertifikatlari;
- har bir kalibrlash yozuvida qaysi etalon ishlatilgani;
- sertifikat bergan laboratoriyaning akkreditatsiya sohasi.`,
    manbalar: [
      `${VIM}: "metrologik kuzatuvchanlik" atamasi. ${VIM_URL}`,
      "ISO/IEC 17025:2017, 6.5 (metrologik kuzatuvchanlik) va 7.10 (nomuvofiq ish) bandlari.",
      "O'zMMI: milliy etalonlar ro'yxati va KCDB'dagi CMC yozuvlari. https://nim.uz/",
      "Beamex CMX: teskari kuzatuvchanlik g'oyasi olingan manba. https://beamex.com/calibration-software/cmx",
    ].join("\n"),
  },
  {
    kalit: "pt100-iec-60751",
    sarlavha: "Pt100 termorezistorlari: IEC 60751 bo'yicha sinflar va qarshilik",
    kategoriya: "kipia",
    qisqacha:
      "α = 0,003851, Kallendar–Van Dyuzen tenglamasi koeffitsientlari va AA, A, B, C sinflari uchun ruxsat etilgan chetlanish formulalari.",
    teglar: "Pt100, termorezistor, термосопротивление, RTD, IEC 60751, sinf A, sinf B, Callendar-Van Dusen",
    matn: `## Asosiy qiymatlar (IEC 60751:2022)

- Nominal qarshilik: Pt100 uchun R0 = 100 Ω (0 °C da).
- Harorat koeffitsienti: α = 3,851 · 10⁻³ °C⁻¹.
- 0 °C dan yuqori: \`R(t) = R0 · (1 + A·t + B·t²)\`
- 0 °C dan past: \`R(t) = R0 · (1 + A·t + B·t² + C·(t − 100)·t³)\`
- A = 3,9083 · 10⁻³, B = −5,775 · 10⁻⁷, C = −4,183 · 10⁻¹²

Misol: 100 °C da R = 100 · (1 + 0,39083 − 0,005775) ≈ 138,51 Ω.

## Sinflar (termometr uchun, t, °C)

| Sinf | Ruxsat etilgan chetlanish, °C | Simli element | Plyonkali element |
|---|---|---|---|
| AA | ±(0,1 + 0,0017·\\|t\\|) | −50 … 250 | 0 … 150 |
| A | ±(0,15 + 0,002·\\|t\\|) | −100 … 450 | −30 … 300 |
| B | ±(0,3 + 0,005·\\|t\\|) | −196 … 600 | −50 … 500 |
| C | ±(0,6 + 0,01·\\|t\\|) | −196 … 600 | −50 … 600 |

Misol: B sinf, 100 °C: ±(0,3 + 0,5) = ±0,8 °C.

Sezgir elementning o'zi uchun alohida belgilar (W 0.1, F 0.1 va hokazo) va biroz boshqa diapazonlar bor: pasportga qarang.

## Amaliy maslahat

- 2 simli ulanishda simlar qarshiligi natijaga qo'shiladi. Uzun kabelda 3 yoki 4 simli ulanishni tanlang.
- Kalibrlashda sinf chegarasi bilan solishtirishdan oldin etalon termometr va kalibratorning noaniqligini hisobga oling.`,
    manbalar: [
      "IEC 60751:2022 (3.0-nashr, 2008 o'rniga) \"Industrial platinum resistance thermometers and platinum temperature sensors\", namunaviy sahifa. https://cdn.standards.iteh.ai/samples/102478/eb22a33147f842f7a71ab9db245d92ba/IEC-60751-2022.pdf",
      "WIKA: IEC 60751 sinflari va diapazonlari jadvali. https://blog.wika.com/en/knowhow/pt100-in-class-b-oder-f-03-what-does-iec-60751-say/",
    ].join("\n"),
  },
  {
    kalit: "tok-signali-4-20",
    sarlavha: "4–20 mA tok signali: hisoblash va tekshirish",
    kategoriya: "kipia",
    qisqacha:
      "Tok va o'lchanayotgan kattalik orasidagi chiziqli bog'lanish, diapazon foizida xatolik va o'lchash kanalini tekshirish tartibi.",
    teglar: "4-20 mA, tok signali, токовый сигнал, current loop, datchik, o'zgartkich, kanal, IEC 60381",
    matn: `## Formula

Diapazoni x_min … x_max bo'lgan chiziqli o'zgartkich uchun:

- kattalikdan tokka: \`I = 4 + 16 · (x − x_min) / (x_max − x_min)\`, mA
- tokdan kattalikka: \`x = x_min + (I − 4) / 16 · (x_max − x_min)\`

Misol: bosim o'zgartkichi 0 … 1,6 MPa, o'lchangan tok 12,00 mA bo'lsa, x = (12 − 4) / 16 · 1,6 = 0,80 MPa.

## Diapazon foizida xatolik

\`γ = (I_o'lchangan − I_hisoblangan) / 16 mA · 100 %\`

Misol: 50 % nuqtada kutilgan 12,000 mA, o'lchangan 12,024 mA. γ = 0,024 / 16 · 100 % = 0,15 %. Asbob 0,25 % sinfda bo'lsa, bu nuqta chegarada.

## Kanalni tekshirish (qisqacha)

1. Kalibrator bilan o'zgartkich kirishiga 0, 25, 50, 75, 100 % qiymat bering (yoki chiqishiga tok simulyatsiya qiling).
2. Har nuqtada o'zgartkich chiqishidagi tokni va nazorat tizimi ekranidagi qiymatni yozing.
3. Xatolikni diapazon foizida hisoblang va kanal uchun belgilangan chegaraga solishtiring.
4. Natijani asbob kartasiga yoki kanal attestatsiyasi hujjatiga yozing.

## Nega 4 mA dan boshlanadi

Nol qiymatda ham tok oqadi ("tirik nol"): sim uzilsa tok 0 mA ga tushadi va buni nosozlik sifatida ajratish mumkin. Shuningdek, 2 simli o'zgartkich shu tok hisobidan ta'minlanadi.

## Manba haqida

Formula chiziqli o'zgartirishning oddiy matematikasi. Uzluksiz tok signallari IEC 60381-1:1982 standartida ko'rib chiqiladi; 4–20 mA diapazonining standart matnida aynan qanday berilgani biz tomonidan tekshirilmadi.`,
    manbalar: [
      "IEC 60381-1:1982 \"Analogue signals for process control systems – Part 1: Direct current signals\" (tavsif sahifasi; diapazonlar matni tekshirilmagan). https://webstore.iec.ch/en/publication/1948",
      "Formulalar: chiziqli o'zgartirish ta'rifidan kelib chiqadi; raqamlar misol uchun.",
    ].join("\n"),
  },
  {
    kalit: "si-2019",
    sarlavha: "SI birliklar tizimi: 2019-yildagi yangilanish va 7 ta konstanta",
    kategoriya: "umumiy",
    qisqacha:
      "2019-yil 20-maydan barcha SI birliklari qiymati aniq belgilangan yettita tabiiy konstanta orqali ta'riflanadi.",
    teglar: "SI, birlik, единица, unit, kilogramm, Planck, BIPM, konstanta",
    matn: `## Nima o'zgardi

2019-yil 20-maydan SI birliklari yettita aniq belgilangan konstanta orqali ta'riflanadi. Masalan, kilogramm endi metall namunaga emas, Plank doimiysiga bog'langan.

## Yettita konstanta

| Konstanta | Belgi | Qiymat |
|---|---|---|
| Sezyiy-133 o'ta nozik o'tish chastotasi | Δν_Cs | 9 192 631 770 Hz |
| Yorug'likning vakuumdagi tezligi | c | 299 792 458 m/s |
| Plank doimiysi | h | 6,626 070 15 · 10⁻³⁴ J·s |
| Elementar zaryad | e | 1,602 176 634 · 10⁻¹⁹ C |
| Boltsman doimiysi | k | 1,380 649 · 10⁻²³ J/K |
| Avogadro doimiysi | N_A | 6,022 140 76 · 10²³ mol⁻¹ |
| Yorug'lik samaradorligi (540 · 10¹² Hz) | K_cd | 683 lm/W |

## Asosiy birliklar

sekund (s), metr (m), kilogramm (kg), amper (A), kelvin (K), mol (mol), kandela (cd).

## Zavodda bu nimani anglatadi

Kundalik ishda hech narsa o'zgarmadi: etalonlarning qiymatlari va sertifikatlar amal qiladi. O'zgarish eng yuqori bo'g'inda, milliy etalonlarda. Lekin hisobotlarda birliklarni to'g'ri yozish muhim: MPa, kPa, °C, K, mA, Ω.`,
    manbalar: [
      "BIPM, SI birliklari sahifasi va SI broshyurasi (9-nashr, 2019). https://www.bipm.org/en/measurement-units",
    ].join("\n"),
  },
];

export const BOSHLANGICH_ATAMALAR: BoshlangichAtama[] = [
  { kalit: "olchash", atama: "O'lchash", ruscha: "измерение", inglizcha: "measurement", tarif: "Kattalikning qiymatini tajriba yo'li bilan topish jarayoni.", manba: VIM },
  { kalit: "olchash-vositasi", atama: "O'lchash vositasi", ruscha: "средство измерений", inglizcha: "measuring instrument", tarif: "O'lchash uchun mo'ljallangan va metrologik tavsiflari belgilangan texnik vosita.", manba: `${QONUN}, 16-modda; ${VIM}` },
  { kalit: "olchash-birligi", atama: "O'lchash birligi", ruscha: "единица измерения", inglizcha: "measurement unit", tarif: "Shu turdagi kattaliklarni solishtirish uchun shartli ravishda qabul qilingan qiymat (masalan, paskal, kelvin).", manba: VIM },
  { kalit: "etalon", atama: "Etalon", ruscha: "эталон", inglizcha: "measurement standard", tarif: "Birlikni yoki kattalik qiymatini qayta tiklash, saqlash va boshqa vositalarga uzatish uchun ishlatiladigan vosita.", manba: VIM },
  { kalit: "qiyoslash", atama: "Qiyoslash", ruscha: "поверка", inglizcha: "verification", tarif: "O'lchash vositasining metrologik talablarga mosligini aniqlash va tasdiqlash. Natija: yaroqli yoki yaroqsiz.", manba: `${QONUN}, 3 va 25-moddalar` },
  { kalit: "kalibrlash", atama: "Kalibrlash", ruscha: "калибровка", inglizcha: "calibration", tarif: "Etalon bilan solishtirib, vositaning metrologik tavsiflarini (ko'rsatish va haqiqiy qiymat bog'liqligi, noaniqlik) aniqlash.", manba: `${QONUN}, 3 va 26-moddalar; ${VIM}` },
  { kalit: "qiyoslash-oraligi", atama: "Qiyoslashlararo oraliq (MPI)", ruscha: "межповерочный интервал", inglizcha: "verification interval", tarif: "Ketma-ket ikki qiyoslash orasidagi belgilangan muddat.", manba: "VMQ-528, Qiyoslash nizomi, 5-band" },
  { kalit: "kalibrlash-oraligi", atama: "Kalibrlash oralig'i", ruscha: "межкалибровочный интервал", inglizcha: "calibration interval", tarif: "Ketma-ket ikki kalibrlash orasidagi muddat. Korxona uni o'zi asoslaydi.", manba: "ILAC-G24:2022 / OIML D 10:2022" },
  { kalit: "kuzatuvchanlik", atama: "Metrologik kuzatuvchanlik", ruscha: "метрологическая прослеживаемость", inglizcha: "metrological traceability", tarif: "Natijaning uzilmagan, hujjatlashtirilgan kalibrlashlar zanjiri orqali etalonga bog'langanligi; har bir bo'g'in noaniqlikka hissa qo'shadi.", manba: VIM },
  { kalit: "noaniqlik", atama: "O'lchash noaniqligi", ruscha: "неопределённость измерений", inglizcha: "measurement uncertainty", tarif: "O'lchangan kattalikka mantiqan berilishi mumkin bo'lgan qiymatlar tarqoqligini ifodalovchi parametr.", manba: `${VIM}; JCGM 100:2008 (GUM)` },
  { kalit: "standart-noaniqlik", atama: "Standart noaniqlik", ruscha: "стандартная неопределённость", inglizcha: "standard uncertainty", tarif: "Standart og'ish ko'rinishida ifodalangan noaniqlik.", manba: "JCGM 100:2008 (GUM)" },
  { kalit: "kengaytirilgan-noaniqlik", atama: "Kengaytirilgan noaniqlik", ruscha: "расширенная неопределённость", inglizcha: "expanded uncertainty", tarif: "Yig'ma standart noaniqlikni qamrab olish koeffitsientiga ko'paytmasi: U = k · u_c.", manba: "JCGM 100:2008 (GUM), 6.2.1" },
  { kalit: "qamrab-olish-koeffitsienti", atama: "Qamrab olish koeffitsienti", ruscha: "коэффициент охвата", inglizcha: "coverage factor", tarif: "Kengaytirilgan noaniqlikni olish uchun ishlatiladigan ko'paytuvchi k. k = 2 taxminan 95 % ga mos.", manba: "JCGM 100:2008 (GUM), 6.3.3" },
  { kalit: "xatolik", atama: "O'lchash xatoligi", ruscha: "погрешность измерения", inglizcha: "measurement error", tarif: "O'lchangan qiymat bilan mos yozuvdagi (etalon) qiymat orasidagi farq.", manba: VIM },
  { kalit: "nisbiy-xatolik", atama: "Nisbiy xatolik", ruscha: "относительная погрешность", inglizcha: "relative error", tarif: "Absolyut xatolikning o'lchangan qiymatga nisbati, odatda foizda.", manba: "RMG 29-2013" },
  { kalit: "keltirilgan-xatolik", atama: "Keltirilgan xatolik", ruscha: "приведённая погрешность", inglizcha: "fiducial error", tarif: "Absolyut xatolikning me'yorlovchi qiymatga (ko'pincha diapazonga) nisbati, foizda. Manometr va o'zgartkichlarning aniqlik sinfi ko'pincha shu bilan beriladi.", manba: "RMG 29-2013" },
  { kalit: "ruxsat-etilgan-xatolik", atama: "Ruxsat etilgan xatolik chegarasi", ruscha: "пределы допускаемой погрешности", inglizcha: "maximum permissible error (MPE)", tarif: "Ma'lum vosita uchun hujjatda ruxsat berilgan xatolikning eng katta qiymati.", manba: VIM },
  { kalit: "aniqlik-sinfi", atama: "Aniqlik sinfi", ruscha: "класс точности", inglizcha: "accuracy class", tarif: "Belgilangan metrologik talablarga javob beradigan va xatoligi ma'lum chegarada bo'lgan vositalar guruhi.", manba: VIM },
  { kalit: "olchash-diapazoni", atama: "O'lchash diapazoni", ruscha: "диапазон измерений", inglizcha: "measuring interval", tarif: "Vosita belgilangan xatolik bilan o'lchay oladigan qiymatlar oralig'i.", manba: VIM },
  { kalit: "ajrata-olish", atama: "Ajrata olish qobiliyati", ruscha: "разрешающая способность", inglizcha: "resolution", tarif: "Ko'rsatishda sezilarli o'zgarish keltirib chiqaradigan eng kichik o'zgarish. Raqamli asbobda oxirgi raqam qadami.", manba: VIM },
  { kalit: "takrorlanuvchanlik", atama: "Takrorlanuvchanlik", ruscha: "повторяемость", inglizcha: "repeatability", tarif: "Bir xil sharoitda, qisqa vaqt ichida takroriy o'lchashlar natijalarining yaqinligi.", manba: VIM },
  { kalit: "qayta-tiklanuvchanlik", atama: "Qayta tiklanuvchanlik", ruscha: "воспроизводимость", inglizcha: "reproducibility", tarif: "Turli joy, xodim yoki vositalarda olingan natijalarning yaqinligi.", manba: VIM },
  { kalit: "dreyf", atama: "Dreyf (siljish)", ruscha: "дрейф", inglizcha: "instrumental drift", tarif: "Vosita ko'rsatishining vaqt o'tishi bilan sekin, uzluksiz o'zgarishi.", manba: VIM },
  { kalit: "olchash-kanali", atama: "O'lchash kanali", ruscha: "измерительный канал", inglizcha: "measurement channel", tarif: "Datchikdan nazorat tizimidagi ko'rsatishgacha bo'lgan, bir kattalikni o'lchaydigan qismlar zanjiri.", manba: "GOST R 8.596-2002 (O'zbekistonda amal qilishi tekshirilmagan)" },
  { kalit: "tur-tasdiqlash", atama: "O'lchash vositasi turini tasdiqlash", ruscha: "утверждение типа средств измерений", inglizcha: "type approval", tarif: "Davlat sinovlaridan keyin vosita turini davlat reestriga kiritish to'g'risidagi qaror.", manba: "VMQ-528, davlat sinovlari nizomi" },
  { kalit: "metrologik-attestatsiya", atama: "Metrologik attestatsiya", ruscha: "метрологическая аттестация", inglizcha: "metrological certification", tarif: "Yakka tartibda yoki kam sonda ishlab chiqarilgan vosita yoki o'lchash usulining metrologik tavsiflarini aniqlash va tasdiqlash.", manba: "VMQ-528, metrologik attestatsiya nizomi" },
  { kalit: "akkreditatsiya", atama: "Akkreditatsiya", ruscha: "аккредитация", inglizcha: "accreditation", tarif: "Laboratoriya yoki organning muayyan ishlarni bajarishga kompetentligini rasmiy tan olish.", manba: "O'RQ-820, 27.02.2023" },
  { kalit: "sinov-uskunasi", atama: "Sinov uskunasi", ruscha: "испытательное оборудование", inglizcha: "test equipment", tarif: "Sinov sharoitlarini (harorat, bosim, tebranish) hosil qiluvchi uskuna. U qiyoslanmaydi, attestatsiyalanadi.", manba: `${QONUN}, 27-modda; VMQ-528` },
];
