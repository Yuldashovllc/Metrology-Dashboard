// Bo'lim haqidagi ma'lumotlar. Matnni o'zgartirish uchun shu faylni tahrirlang.
// Aloqa bo'limidagi "—" belgilarini haqiqiy ma'lumot bilan almashtiring.

export interface DeptService {
  title: string;
  term: string; // rus / ingliz atamasi
  text: string;
  basis: string; // huquqiy asos
}

export interface NormDoc {
  title: string;
  number: string;
  use: string;
  url?: string;
  verified: boolean; // rasmiy manbada tekshirilganmi
}

export interface Contact {
  title: string;
  lines: string[];
}

export const DEPT_NAME = "Metrologiya bo'limi";

export const DEPT_INTRO =
  "Bo'lim korxonada o'lchovlar birligini (единство измерений, uniformity of measurements) ta'minlaydi. " +
  "Quyidagi vazifalar namunaviy; bo'limning tasdiqlangan nizomiga qarab aniqlashtiriladi.";

export const DEPT_TASKS: { title: string; text: string }[] = [
  { title: "O'lchash vositalari hisobi", text: "Har bir vosita inventar raqami, joyi va qiyoslash muddati bilan ro'yxatda turadi." },
  { title: "Qiyoslash jadvali", text: "Yillik jadvalni tuzish va akkreditatsiyalangan tashkilotga o'z vaqtida topshirish." },
  { title: "Kalibrlash", text: "Davlat ahamiyatiga ega bo'lmagan vositalarni kalibrlashni tashkil etish." },
  {
    title: "O'lchash kanallari",
    text: "Avtomatlashtirilgan tizimlarning o'lchash kanallarini (измерительные каналы, measurement channels) attestatsiyaga tayyorlash.",
  },
  { title: "O'lchash usullari", text: "O'lchashni bajarish usullarini (МВИ, measurement procedures) attestatsiyadan o'tkazish." },
  { title: "Metrologik nazorat", text: "Sexlarda vositalarning holati va qo'llanilishini tekshirish." },
];

export const DEPT_SERVICES: DeptService[] = [
  {
    title: "Qiyoslash",
    term: "поверка, verification",
    text: "O'lchash vositasining metrologik talablarga mosligini tasdiqlash. Davlat ahamiyatiga ega guruhlardagi vositalar akkreditatsiyalangan organda qiyoslanadi.",
    basis: "\"Metrologiya to'g'risida\"gi Qonun, 25-modda",
  },
  {
    title: "Kalibrlash",
    term: "калибровка, calibration",
    text: "Vosita ko'rsatkichi va etalon qiymati orasidagi bog'liqlikni aniqlash, noaniqlikni baholash va sertifikat berish.",
    basis: "\"Metrologiya to'g'risida\"gi Qonun, 26-modda",
  },
  {
    title: "O'lchash kanallarini attestatsiyalash",
    term: "аттестация ИК",
    text: "Datchikdan nazorat tizimi ekranigacha bo'lgan butun zanjirning xatoligini baholash.",
    basis: "VMQ-528 qarori, 2-ilova (metrologik attestatsiya)",
  },
  {
    title: "Sinov uskunalarini attestatsiyalash",
    term: "аттестация ИО",
    text: "Sinov uskunalarining belgilangan sharoitlarni ta'minlay olishini tasdiqlash.",
    basis: "Qonun, 27-modda; VMQ-528, 4-ilova",
  },
];

// "verified: true" bo'lganlari lex.uz yoki gov.uz'da 2026-yil 12-dekabrda ko'rib chiqilgan.
export const NORM_DOCS_CHECKED_ON = "2026-12-12";

export const NORM_DOCS: NormDoc[] = [
  {
    title: "\"Metrologiya to'g'risida\"gi Qonun (yangi tahrir)",
    number: "O'RQ-614, 07.04.2020",
    use: "Qiyoslash (25-m.), kalibrlash (26-m.), sinov uskunalarini attestatsiyalash (27-m.), metrologik xizmatlarni akkreditatsiyalash (28-m.), Davlat reestri (9-m.).",
    url: "https://lex.uz/docs/4782813",
    verified: true,
  },
  {
    title:
      "Vazirlar Mahkamasining \"Metrologik xizmatlar ko'rsatish tartibini takomillashtirish bo'yicha qo'shimcha chora-tadbirlar to'g'risida\"gi qarori",
    number: "No 528, 29.08.2020",
    use: "Beshta nizom: o'lchash vositalarini davlat sinovidan o'tkazish, metrologik attestatsiya, qiyoslash, sinov uskunalarini attestatsiyalash, kalibrlash.",
    url: "https://lex.uz/docs/4975268",
    verified: true,
  },
  {
    title: "\"Texnik jihatdan tartibga solish to'g'risida\"gi Qonun",
    number: "O'RQ-819, 27.02.2023",
    use: "Muvofiqlikni baholash (оценка соответствия). 2023-yil 29-avgustdan \"Muvofiqlikni baholash to'g'risida\"gi O'RQ-354 qonun o'rnini egalladi.",
    url: "https://lex.uz/docs/2248101",
    verified: true,
  },
  {
    title: "\"Muvofiqlikni baholash organlarini akkreditatsiya qilish to'g'risida\"gi Qonun",
    number: "O'RQ-820, 27.02.2023",
    use: "Laboratoriyalar va metrologik xizmatlarni akkreditatsiyalash tartibi.",
    url: "https://lex.uz/en/docs/6392307",
    verified: true,
  },
  {
    title: "Qiyoslanishi shart bo'lgan o'lchash vositalari turlari ro'yxati",
    number: "Agentlik direktori buyrug'i, AV ro'yxat raqami 3606, 10.02.2025",
    use: "Qaysi vositalar qiyoslanadi, qaysilari kalibrlanishi mumkinligini aniqlash uchun.",
    url: "https://gov.uz/uz/standart/activity_page/metrologiya",
    verified: true,
  },
  {
    title: "ISO/IEC 17025:2017 \"Sinov va kalibrlash laboratoriyalari kompetentligiga umumiy talablar\"",
    number: "Xalqaro standart",
    use: "Laboratoriya auditi va akkreditatsiyasi uchun asos. O'zbekistonda O'z DSt sifatida qabul qilingan raqami va yili tekshirilmadi.",
    verified: false,
  },
  {
    title: "GOST R 8.596-2002 \"O'lchash tizimlarini metrologik ta'minlash. Asosiy qoidalar\"",
    number: "Rossiya milliy standarti",
    use: "O'lchash kanallarini attestatsiyalashda ko'p qo'llaniladi. O'zbekistonda amal qilishi va unga mos O'z DSt tekshirilmadi.",
    verified: false,
  },
];

export const DEPT_CONTACTS: Contact[] = [
  { title: "Bo'lim boshlig'i", lines: ["F.I.Sh.: —", "Ichki tel.: —"] },
  { title: "Qiyoslash guruhi", lines: ["Ichki tel.: —", "E-pochta: —"] },
  { title: "Ish vaqti", lines: ["Dushanba–juma, —", "Bino, xona: —"] },
];
