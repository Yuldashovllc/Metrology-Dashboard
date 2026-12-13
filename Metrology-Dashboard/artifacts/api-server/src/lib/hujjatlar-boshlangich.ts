// Hujjatlar kutubxonasining boshlang'ich yozuvlari.
// "tekshirilganSana" faqat rasmiy manbada (lex.uz, gov.uz) ko'rib chiqilganlar uchun qo'yilgan
// (Bo'lim haqida sahifasidagi ro'yxat bilan bir xil, 2026-12-12). Qolganlarida bo'sh:
// ularni bo'lim xodimi rasmiy manbada tekshirib, sanani o'zi qo'yadi.

export interface BoshlangichHujjat {
  kalit: string;
  nomi: string;
  raqami: string | null;
  turi: string;
  holati: string;
  nashr: string | null;
  qollanilishi: string | null;
  havola: string | null;
  izoh: string | null;
  tekshirilganSana: string | null;
}

const TEKSHIRILGAN = "2026-12-12";

export const BOSHLANGICH_HUJJATLAR: BoshlangichHujjat[] = [
  {
    kalit: "orq-614",
    nomi: "\"Metrologiya to'g'risida\"gi Qonun (yangi tahrir)",
    raqami: "O'RQ-614, 07.04.2020",
    turi: "qonun",
    holati: "amalda",
    nashr: "Keyingi o'zgartirishlar bilan (oxirgisi 2024-yil yanvar)",
    qollanilishi:
      "Asosiy atamalar (3-m.), Davlat reestri (9-m.), qiyoslash (25-m.), kalibrlash (26-m.), sinov uskunalarini attestatsiyalash (27-m.), metrologik xizmatlarni akkreditatsiyalash (28-m.).",
    havola: "https://lex.uz/docs/4782813",
    izoh: "Kuchga kirgan: 2020-yil 9-oktyabr. 26-modda matnini lex.uz dagi amaldagi tahrir bilan solishtiring.",
    tekshirilganSana: TEKSHIRILGAN,
  },
  {
    kalit: "vmq-528",
    nomi: "Vazirlar Mahkamasining \"Metrologik xizmatlar ko'rsatish tartibini takomillashtirish bo'yicha qo'shimcha chora-tadbirlar to'g'risida\"gi qarori",
    raqami: "No 528, 29.08.2020",
    turi: "qaror",
    holati: "amalda",
    nashr: "No 114 (11.03.2022), No 371 (01.07.2024), No 564 (12.09.2024) qarorlari bilan o'zgartirilgan",
    qollanilishi:
      "Beshta nizom: davlat sinovlari, metrologik attestatsiya, qiyoslash, sinov uskunalarini attestatsiyalash, kalibrlash.",
    havola: "https://lex.uz/docs/4975268",
    izoh: null,
    tekshirilganSana: TEKSHIRILGAN,
  },
  {
    kalit: "orq-819",
    nomi: "\"Texnik jihatdan tartibga solish to'g'risida\"gi Qonun",
    raqami: "O'RQ-819, 27.02.2023",
    turi: "qonun",
    holati: "amalda",
    nashr: null,
    qollanilishi: "Muvofiqlikni baholash (оценка соответствия), muvofiqlik deklaratsiyasi va sertifikatlash.",
    havola: "https://lex.uz/docs/2248101",
    izoh: "2023-yil 29-avgustdan \"Muvofiqlikni baholash to'g'risida\"gi O'RQ-354 qonun o'rnini egalladi.",
    tekshirilganSana: TEKSHIRILGAN,
  },
  {
    kalit: "orq-820",
    nomi: "\"Muvofiqlikni baholash organlarini akkreditatsiya qilish to'g'risida\"gi Qonun",
    raqami: "O'RQ-820, 27.02.2023",
    turi: "qonun",
    holati: "amalda",
    nashr: null,
    qollanilishi: "Sinov va kalibrlash laboratoriyalari hamda metrologik xizmatlarni akkreditatsiyalash tartibi.",
    havola: "https://lex.uz/en/docs/6392307",
    izoh: null,
    tekshirilganSana: TEKSHIRILGAN,
  },
  {
    kalit: "qiyoslash-royxati",
    nomi: "Qiyoslanishi shart bo'lgan o'lchash vositalari turlari ro'yxati",
    raqami: "Agentlik direktori buyrug'i, AV ro'yxat raqami 3606, 10.02.2025",
    turi: "buyruq",
    holati: "amalda",
    nashr: null,
    qollanilishi: "Qaysi vositalar qiyoslanadi, qaysilari kalibrlanishi mumkinligini aniqlash uchun.",
    havola: "https://gov.uz/uz/standart/activity_page/metrologiya",
    izoh: null,
    tekshirilganSana: TEKSHIRILGAN,
  },
  {
    kalit: "ozdst-17025",
    nomi: "O'z DSt ISO/IEC 17025 \"Sinov va kalibrlash laboratoriyalari kompetentligiga umumiy talablar\"",
    raqami: "O'z DSt ISO/IEC 17025:2019",
    turi: "ozdst",
    holati: "tekshirilmagan",
    nashr: null,
    qollanilishi: "Laboratoriya auditi va akkreditatsiyasi uchun milliy standart.",
    havola: null,
    izoh: "Raqam va yil ikkilamchi manbadan (gov.uz dagi yangilik) olingan. O'zstandart agentligi rasmiy ro'yxatida tasdiqlang.",
    tekshirilganSana: null,
  },
  {
    kalit: "iso-iec-17025",
    nomi: "ISO/IEC 17025 \"General requirements for the competence of testing and calibration laboratories\"",
    raqami: "ISO/IEC 17025:2017",
    turi: "xalqaro-standart",
    holati: "amalda",
    nashr: "3-nashr (2017)",
    qollanilishi: "Bo'limlar tuzilishi: 4 umumiy, 5 tuzilma, 6 resurslar, 7 jarayonlar, 8 boshqaruv tizimi.",
    havola: null,
    izoh: null,
    tekshirilganSana: null,
  },
  {
    kalit: "jcgm-100",
    nomi: "Evaluation of measurement data — Guide to the expression of uncertainty in measurement (GUM)",
    raqami: "JCGM 100:2008",
    turi: "qollanma",
    holati: "amalda",
    nashr: "GUM 1995, kichik tuzatishlar bilan",
    qollanilishi: "Noaniqlikni baholash: A va B turi, yig'ma va kengaytirilgan noaniqlik. Hisoblagichlar sahifasidagi byudjet shunga asoslangan.",
    havola: null,
    izoh: "BIPM saytida bepul (JCGM nashrlari).",
    tekshirilganSana: null,
  },
  {
    kalit: "jcgm-200",
    nomi: "International vocabulary of metrology — Basic and general concepts and associated terms (VIM)",
    raqami: "JCGM 200:2012",
    turi: "qollanma",
    holati: "amalda",
    nashr: "VIM 3-nashr",
    qollanilishi: "Atamalar ta'riflari (kalibrlash, kuzatuvchanlik, noaniqlik va h.k.). Bilim bazasidagi lug'at manbalaridan biri.",
    havola: null,
    izoh: "BIPM saytida bepul (JCGM nashrlari).",
    tekshirilganSana: null,
  },
  {
    kalit: "ilac-g24",
    nomi: "Guidelines for the determination of recalibration intervals of measuring equipment",
    raqami: "ILAC-G24:2022 / OIML D 10:2022",
    turi: "qollanma",
    holati: "amalda",
    nashr: "2022",
    qollanilishi: "Kalibrlash oraliqlarini (межкалибровочный интервал) tanlash va tuzatish usullari.",
    havola: null,
    izoh: "ILAC va OIML saytlarida bepul.",
    tekshirilganSana: null,
  },
  {
    kalit: "iec-60751",
    nomi: "Industrial platinum resistance thermometers and platinum temperature sensors",
    raqami: "IEC 60751:2022",
    turi: "xalqaro-standart",
    holati: "amalda",
    nashr: "3.0-nashr (2022), 2008 yilgi nashr o'rniga",
    qollanilishi: "Pt100 va boshqa platina termorezistorlarining R(t) bog'lanishi va sinflari.",
    havola: null,
    izoh: null,
    tekshirilganSana: null,
  },
  {
    kalit: "rmg-29",
    nomi: "GSI. Metrologiya. Asosiy atamalar va ta'riflar",
    raqami: "RMG 29-2013",
    turi: "davlatlararo",
    holati: "tekshirilmagan",
    nashr: null,
    qollanilishi: "Rus tilidagi metrologik atamalar (поверка, калибровка, погрешность ...).",
    havola: null,
    izoh: "O'zbekistonda amal qilishini tekshiring.",
    tekshirilganSana: null,
  },
  {
    kalit: "gost-r-8-596",
    nomi: "GSI. O'lchash tizimlarini metrologik ta'minlash. Asosiy qoidalar",
    raqami: "GOST R 8.596-2002",
    turi: "davlatlararo",
    holati: "tekshirilmagan",
    nashr: null,
    qollanilishi: "O'lchash kanallarini attestatsiyalashda ko'p qo'llaniladi.",
    havola: null,
    izoh: "Rossiya milliy standarti. O'zbekistonda amal qilishi va unga mos O'z DSt tekshirilmagan.",
    tekshirilganSana: null,
  },
  {
    kalit: "namur-ne43",
    nomi: "Standardization of the signal level for the failure information of digital transmitters",
    raqami: "NAMUR NE 43",
    turi: "boshqa",
    holati: "amalda",
    nashr: null,
    qollanilishi: "4–20 mA signalida nosozlik darajalari (≤ 3,6 mA va ≥ 21 mA). Hisoblagichlar sahifasida ishlatilgan.",
    havola: null,
    izoh: "Sanoat birlashmasining tavsiyasi, majburiy hujjat emas.",
    tekshirilganSana: null,
  },
];
