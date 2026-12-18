import ExcelJS from "exceljs";
import { SEXLAR } from "@workspace/db";

// Excel import shabloni. Sayt faqat BIRINCHI varaqni o'qiydi, shuning uchun
// birinchi varaqda faqat sarlavha turadi, namuna qatorlar alohida varaqda.
// Sarlavhalar routes/import.ts dagi SARLAVHA_QOIDALARI ga mos (testda tekshiriladi).

export const SHABLON_QATORLARI = 20_000; // ro'yxat va sana tekshiruvi shu qatorgacha

type Ustun = {
  sarlavha: string;
  kenglik: number;
  majburiy: "ha" | "shartli" | "yo'q";
  izoh: string;
  manba: string; // поверка grafigi / 1C dagi odatiy nomi
  tur: "matn" | "sana" | "son" | "sex" | "holat";
};

export const HOLAT_NOMLARI = ["Ishlatilmoqda", "Ta'mirda", "Konservatsiyada"] as const;

export const SHABLON_USTUNLARI: Ustun[] = [
  {
    sarlavha: "Asbob nomi (Наименование) *",
    kenglik: 32,
    majburiy: "ha",
    izoh: "Asbobning nomi, masalan: Manometr, Bosim o'zgartkichi, Termometr.",
    manba: "Наименование СИ",
    tur: "matn",
  },
  {
    sarlavha: "Zavod raqami (Заводской №) *",
    kenglik: 20,
    majburiy: "ha",
    izoh: "Asbob pasportidagi zavod raqami. Nom + zavod raqami saytda bor bo'lsa, qator qayta qo'shilmaydi.",
    manba: "Заводской номер",
    tur: "matn",
  },
  {
    sarlavha: "Sex / Bo'lim (Цех) *",
    kenglik: 40,
    majburiy: "ha",
    izoh: "Ro'yxatdan tanlang. Faqat \"Sexlar\" varag'idagi nomlar qabul qilinadi.",
    manba: "Цех / Подразделение",
    tur: "sex",
  },
  {
    sarlavha: "Keyingi qiyoslov (Дата следующей поверки) *",
    kenglik: 24,
    majburiy: "shartli",
    izoh: "Sana, KK.OO.YYYY. Bo'sh qoldirsangiz, Oxirgi qiyoslov + MPI dan hisoblanadi (unda ikkalasi to'ldirilgan bo'lishi shart).",
    manba: "Дата следующей поверки",
    tur: "sana",
  },
  {
    sarlavha: "Oxirgi qiyoslov (Дата последней поверки)",
    kenglik: 24,
    majburiy: "yo'q",
    izoh: "Sana, KK.OO.YYYY. Bugungi kundan keyin bo'lmasin va Keyingi qiyoslovdan oldin bo'lsin.",
    manba: "Дата поверки",
    tur: "sana",
  },
  {
    sarlavha: "MPI, oy (МПИ, мес.)",
    kenglik: 14,
    majburiy: "yo'q",
    izoh: "Qiyoslashlararo interval, oyda: 1 dan 240 gacha butun son (12, 24, 36...).",
    manba: "МПИ",
    tur: "son",
  },
  {
    sarlavha: "Asbob holati (Состояние)",
    kenglik: 18,
    majburiy: "yo'q",
    izoh: "Ro'yxatdan: Ishlatilmoqda, Ta'mirda yoki Konservatsiyada. Bo'sh bo'lsa Ishlatilmoqda.",
    manba: "Состояние",
    tur: "holat",
  },
  {
    sarlavha: "Turi (Тип)",
    kenglik: 20,
    majburiy: "yo'q",
    izoh: "Asbob turi yoki markasi, masalan: MP-100, Метран-150. 200 belgigacha.",
    manba: "Тип СИ",
    tur: "matn",
  },
  {
    sarlavha: "Diapazon (Диапазон измерений)",
    kenglik: 20,
    majburiy: "yo'q",
    izoh: "O'lchash diapazoni, masalan: 0–1,6 MPa. 200 belgigacha.",
    manba: "Диапазон измерений",
    tur: "matn",
  },
  {
    sarlavha: "Aniqlik sinfi (Класс точности)",
    kenglik: 16,
    majburiy: "yo'q",
    izoh: "Masalan: 1,5 yoki ±0,5 °C. 200 belgigacha.",
    manba: "Класс точности / Погрешность",
    tur: "matn",
  },
  {
    sarlavha: "Guvohnoma raqami (№ свидетельства)",
    kenglik: 22,
    majburiy: "yo'q",
    izoh: "Oxirgi qiyoslov guvohnomasi (sertifikati) raqami. 200 belgigacha.",
    manba: "№ свидетельства о поверке",
    tur: "matn",
  },
  {
    sarlavha: "Tashkilot (Организация-поверитель)",
    kenglik: 26,
    majburiy: "yo'q",
    izoh: "Qiyoslashni o'tkazgan tashkilot. 200 belgigacha.",
    manba: "Организация, проводившая поверку",
    tur: "matn",
  },
  {
    sarlavha: "Izoh (Примечание)",
    kenglik: 30,
    majburiy: "yo'q",
    izoh: "Erkin matn: o'rnatilgan joyi, pozitsiya (KIP raqami) va h.k.",
    manba: "Примечание / Позиция",
    tur: "matn",
  },
];

// Namuna qatorlar (faqat "Namuna" varag'ida, import qilinmaydi).
function namunaQatorlari(): (string | number | Date | null)[][] {
  const d = (y: number, m: number, k: number) => new Date(Date.UTC(y, m - 1, k));
  return [
    ["Manometr", "123456", SEXLAR[0], d(2027, 3, 15), d(2026, 3, 15), 12, "Ishlatilmoqda", "MP-100", "0–1,6 MPa", "1,5", "Г-0451/26", "", "PI-101, separator V-1"],
    ["Bosim o'zgartkichi", "0045871", SEXLAR[1], null, d(2025, 11, 20), 24, "Ishlatilmoqda", "Метран-150", "0–4 MPa", "0,25", "", "", "Keyingi sana bo'sh: oxirgi + MPI dan hisoblanadi"],
    ["Termometr", "T-505", SEXLAR[4], d(2027, 1, 10), null, null, "Konservatsiyada", "", "0–100 °C", "±0,5 °C", "", "", ""],
  ];
}

const SARLAVHA_RANGI: Record<Ustun["majburiy"], string> = {
  ha: "FF9F1239",
  shartli: "FFB45309",
  "yo'q": "FF1E3A5F",
};

const ok = (argb: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb } });

function sarlavhaQatori(ws: ExcelJS.Worksheet): void {
  ws.columns = SHABLON_USTUNLARI.map((u) => ({ header: u.sarlavha, width: u.kenglik }));
  const head = ws.getRow(1);
  head.height = 42;
  SHABLON_USTUNLARI.forEach((u, i) => {
    const c = head.getCell(i + 1);
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    c.fill = ok(SARLAVHA_RANGI[u.majburiy]);
    c.note = u.izoh;
  });
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

function harf(n: number): string {
  let s = "";
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s;
  return s;
}

// exceljs 4.4 da Worksheet.dataValidations ishlaydi, lekin turlarda (d.ts) yo'q.
function tekshiruv(ws: ExcelJS.Worksheet, oraliq: string, v: ExcelJS.DataValidation): void {
  (ws as unknown as { dataValidations: { add(a: string, v: ExcelJS.DataValidation): void } }).dataValidations.add(oraliq, v);
}

function asboblarVaragi(wb: ExcelJS.Workbook): void {
  const ws = wb.addWorksheet("Asboblar", { properties: { tabColor: { argb: "FF1E3A5F" } } });
  sarlavhaQatori(ws);
  const oxiri = SHABLON_QATORLARI + 1;
  SHABLON_USTUNLARI.forEach((u, i) => {
    const col = ws.getColumn(i + 1);
    const L = harf(i + 1);
    const oraliq = `${L}2:${L}${oxiri}`;
    if (u.tur === "matn") col.numFmt = "@"; // zavod raqamidagi boshdagi 0 lar saqlanadi
    if (u.tur === "sana") {
      col.numFmt = "dd.mm.yyyy";
      tekshiruv(ws, oraliq, {
        type: "date",
        operator: "between",
        allowBlank: true,
        showErrorMessage: true,
        errorStyle: "stop",
        errorTitle: "Sana noto'g'ri",
        error: "Sanani KK.OO.YYYY ko'rinishida yozing, masalan 15.03.2027.",
        formulae: [new Date(Date.UTC(1990, 0, 1)), new Date(Date.UTC(2100, 11, 31))],
      });
    }
    if (u.tur === "son") {
      col.numFmt = "0";
      tekshiruv(ws, oraliq, {
        type: "whole",
        operator: "between",
        allowBlank: true,
        showErrorMessage: true,
        errorStyle: "stop",
        errorTitle: "MPI noto'g'ri",
        error: "MPI 1 dan 240 gacha butun son (oy) bo'lishi kerak.",
        formulae: [1, 240],
      });
    }
    if (u.tur === "sex") {
      col.numFmt = "@";
      tekshiruv(ws, oraliq, {
        type: "list",
        allowBlank: true,
        showErrorMessage: true,
        errorStyle: "stop",
        errorTitle: "Sex ro'yxatda yo'q",
        error: "Sexni ro'yxatdan tanlang (\"Sexlar\" varag'i).",
        formulae: [`Sexlar!$A$2:$A$${SEXLAR.length + 1}`],
      });
    }
    if (u.tur === "holat") {
      col.numFmt = "@";
      tekshiruv(ws, oraliq, {
        type: "list",
        allowBlank: true,
        showErrorMessage: true,
        errorStyle: "stop",
        errorTitle: "Holat noto'g'ri",
        error: "Ishlatilmoqda, Ta'mirda yoki Konservatsiyada ni tanlang.",
        formulae: [`"${HOLAT_NOMLARI.join(",")}"`],
      });
    }
  });
  ws.autoFilter = { from: "A1", to: `${harf(SHABLON_USTUNLARI.length)}1` };
}

function korsatmaVaragi(wb: ExcelJS.Workbook): void {
  const ws = wb.addWorksheet("Ko'rsatma", { properties: { tabColor: { argb: "FFB45309" } } });
  ws.columns = [{ width: 44 }, { width: 14 }, { width: 70 }, { width: 34 }];
  ws.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  const qator = (vals: (string | null)[], opts: { bold?: boolean; fill?: string; color?: string; size?: number } = {}) => {
    const r = ws.addRow(vals);
    r.eachCell((c) => {
      c.alignment = { vertical: "top", wrapText: true };
      c.font = { bold: opts.bold, color: opts.color ? { argb: opts.color } : undefined, size: opts.size };
      if (opts.fill) c.fill = ok(opts.fill);
    });
    return r;
  };

  qator(["Asboblarni saytga yuklash uchun shablon"], { bold: true, size: 14 });
  ws.mergeCells("A1:D1");
  qator([]);
  qator(["Qanday to'ldiriladi"], { bold: true, size: 12 });
  const qadamlar = [
    "1. Ma'lumotni faqat \"Asboblar\" varag'iga, 2-qatordan boshlab yozing. 1-qatordagi sarlavhalarni o'zgartirmang.",
    "2. Varaqlar tartibini o'zgartirmang: sayt faqat birinchi varaqni (\"Asboblar\") o'qiydi. \"Namuna\" varag'idagi qatorlar import qilinmaydi.",
    "3. Har bir sex uchun alohida nusxa to'ldirish qulay (masalan: asboblar-gaz-ajratish.xlsx). Bitta faylda bir necha sex ham bo'lishi mumkin.",
    "4. Manba: yillik qiyoslash grafigi (график поверки) yoki 1C. U yerdan nusxalaganda \"Специальная вставка → Значения\" ni ishlating, shunda sana formati va ro'yxatlar buzilmaydi.",
    "5. Nusxalab qo'yilgan qatorlar ro'yxat tekshiruvidan o'tmaydi. Tekshirish uchun: Данные → Проверка данных → Обвести неверные данные. Qizil doiradagi kataklarni to'g'rilang.",
    "6. Faylni Excel kitobi (.xlsx) sifatida saqlang. Eski .xls format qabul qilinmaydi. Fayl hajmi 10 MB gacha.",
    "7. Saytda: chap menyu → \"Excel import\" → faylni tanlang yoki tashlang → yuklang. To'g'ri qatorlar saqlanadi, xato qatorlar raqami va sababi bilan ro'yxatda chiqadi.",
    "8. Xato qatorlarni tuzatib, o'sha faylni qayta yuklasangiz bo'ladi: avval qo'shilgan asboblar (bir xil nom + zavod raqami) takror qo'shilmaydi.",
  ];
  for (const q of qadamlar) {
    qator([q]);
    ws.mergeCells(`A${ws.rowCount}:D${ws.rowCount}`);
    ws.getRow(ws.rowCount).height = 32;
  }
  qator([]);
  qator(["Ustunlar"], { bold: true, size: 12 });
  qator(["Ustun", "Majburiymi", "Nima yoziladi", "Grafik / 1C dagi nomi"], { bold: true, fill: "FFE2E8F0" });
  for (const u of SHABLON_USTUNLARI) {
    const m = u.majburiy === "ha" ? "Ha" : u.majburiy === "shartli" ? "Ha*" : "Yo'q";
    qator([u.sarlavha.replace(/ \*$/, ""), m, u.izoh, u.manba]);
  }
  qator(["* Keyingi qiyoslov bo'sh bo'lsa, Oxirgi qiyoslov va MPI ikkalasi to'ldirilgan bo'lishi shart."], { color: "FFB45309" });
  ws.mergeCells(`A${ws.rowCount}:D${ws.rowCount}`);
  qator(["Sarlavha ranglari: qizil — majburiy, sariq — shartli majburiy, ko'k — ixtiyoriy. Sarlavha ustiga sichqonchani olib borsangiz, qisqa izoh chiqadi."]);
  ws.mergeCells(`A${ws.rowCount}:D${ws.rowCount}`);
}

function namunaVaragi(wb: ExcelJS.Workbook): void {
  const ws = wb.addWorksheet("Namuna", { properties: { tabColor: { argb: "FF16A34A" } } });
  sarlavhaQatori(ws);
  for (const q of namunaQatorlari()) ws.addRow(q);
  SHABLON_USTUNLARI.forEach((u, i) => {
    if (u.tur === "sana") ws.getColumn(i + 1).numFmt = "dd.mm.yyyy";
  });
}

function sexlarVaragi(wb: ExcelJS.Workbook): void {
  const ws = wb.addWorksheet("Sexlar", { properties: { tabColor: { argb: "FF6E6E73" } } });
  ws.columns = [{ header: "Ruxsat etilgan sex nomlari", width: 48 }];
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.getCell(1).fill = ok("FF1E3A5F");
  for (const n of SEXLAR) ws.addRow([n]);
}

export function importShabloni(): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Metrologiya bo'limi sayti";
  asboblarVaragi(wb);
  korsatmaVaragi(wb);
  namunaVaragi(wb);
  sexlarVaragi(wb);
  return wb;
}
