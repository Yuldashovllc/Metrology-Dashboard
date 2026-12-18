import { describe, expect, it } from "vitest";
import { addMonths, computeStatus, todayInTz } from "../src/lib/status";
import { addDays, likeNaqsh } from "../src/lib/instrument-query";
import { takrorKaliti } from "../src/lib/takror";
import { parseDate, parseHolat, parseMpi, sarlavhaXaritasi } from "../src/routes/import";
import { etalonStatusi } from "../src/lib/etalon";
import { importShabloni, SHABLON_USTUNLARI } from "../src/lib/import-shablon";
import { readFirstSheet, workbookBuffer } from "../src/lib/excel";

// Bu testlar bazasiz ishlaydi: holat qoidasi, sanalar va Excel qatorlarini o'qish.

describe("computeStatus (holat qoidasi, DUE_SOON_DAYS = 30)", () => {
  const bugun = todayInTz();
  it("bugun muddati tugaydigan asbob — yaqinlashmoqda, 0 kun", () => {
    expect(computeStatus(bugun)).toEqual({ status: "due_soon", qolganKun: 0 });
  });
  it("kecha tugagan — muddati o'tgan", () => {
    expect(computeStatus(addDays(bugun, -1))).toEqual({ status: "overdue", qolganKun: -1 });
  });
  it("30-kun hali yaqinlashmoqda, 31-kun soz", () => {
    expect(computeStatus(addDays(bugun, 30)).status).toBe("due_soon");
    expect(computeStatus(addDays(bugun, 31)).status).toBe("active");
  });
  it("konservatsiyadagi asbob muddati o'tgan bo'lsa ham konservatsiya", () => {
    expect(computeStatus(addDays(bugun, -100), "konservatsiyada")).toEqual({ status: "konservatsiya", qolganKun: -100 });
  });
});

describe("todayInTz", () => {
  it("Toshkent vaqti bilan sanani oladi (UTC 20:00 — Toshkentda ertasi kun)", () => {
    expect(todayInTz(new Date("2026-03-10T20:00:00Z"))).toBe("2026-03-11");
    expect(todayInTz(new Date("2026-03-10T18:59:00Z"))).toBe("2026-03-10");
  });
});

describe("addMonths (MPI dan keyingi sana)", () => {
  it("oddiy holat", () => expect(addMonths("2026-03-15", 12)).toBe("2027-03-15"));
  it("oy oxiri: 31-yanvar + 1 oy = 28-fevral", () => expect(addMonths("2026-01-31", 1)).toBe("2026-02-28"));
  it("kabisa yili: 29-fevral + 12 oy = 28-fevral", () => expect(addMonths("2028-02-29", 12)).toBe("2029-02-28"));
  it("yil almashishi", () => expect(addMonths("2026-11-30", 3)).toBe("2027-02-28"));
});

describe("addDays", () => {
  it("oy va yil chegarasidan o'tadi", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("takrorKaliti", () => {
  it("katta-kichik harf va chetdagi bo'shliqlarni hisobga olmaydi, kirillda ham", () => {
    expect(takrorKaliti(" МАНОМЕТР ДМ ", "Z-1 ")).toBe(takrorKaliti("манометр дм", "z-1"));
  });
  it("nom va raqam qo'shilib, boshqa juftlik bilan aralashmaydi", () => {
    expect(takrorKaliti("ab", "c")).not.toBe(takrorKaliti("a", "bc"));
  });
});

describe("likeNaqsh (qidiruv)", () => {
  it("% va _ belgilarini oddiy belgi qiladi", () => {
    expect(likeNaqsh("50%_A")).toBe("%50\\%\\_a%");
  });
});

describe("parseDate (Excel kataklari)", () => {
  it("YYYY-MM-DD va DD.MM.YYYY", () => {
    expect(parseDate("2027-06-01")).toBe("2027-06-01");
    expect(parseDate("01.06.2027")).toBe("2027-06-01");
    expect(parseDate("01/06/2027")).toBe("2027-06-01");
  });
  it("mavjud bo'lmagan sanani rad etadi", () => {
    expect(parseDate("2027-02-30")).toBeNull();
    expect(parseDate("31.04.2027")).toBeNull();
    expect(parseDate("ertaga")).toBeNull();
  });
  it("Excel seriya raqami va Date obyekti", () => {
    expect(parseDate(46174)).toBe("2026-06-01");
    expect(parseDate(new Date(Date.UTC(2027, 0, 5)))).toBe("2027-01-05");
  });
});

describe("parseMpi", () => {
  it("son, '12 oy', '24 мес'", () => {
    expect(parseMpi(12)).toBe(12);
    expect(parseMpi("12 oy")).toBe(12);
    expect(parseMpi("24 мес.")).toBe(24);
  });
  it("bo'sh — null, chegaradan tashqari — xato", () => {
    expect(parseMpi("")).toBeNull();
    expect(parseMpi(0)).toBe("xato");
    expect(parseMpi(241)).toBe("xato");
    expect(parseMpi(1.5)).toBe("xato");
  });
});

describe("parseHolat", () => {
  it("o'zbekcha va ruscha yozuvlar", () => {
    expect(parseHolat("")).toBeNull();
    expect(parseHolat("Ishlatilmoqda")).toBeNull();
    expect(parseHolat("Ta'mirda")).toBe("tamirda");
    expect(parseHolat("В ремонте")).toBe("tamirda");
    expect(parseHolat("Konservatsiyada")).toBe("konservatsiyada");
    expect(parseHolat("buzilgan")).toBe("xato");
  });
});

describe("sarlavhaXaritasi (shablon sarlavhalari)", () => {
  it("shablon ustunlarini to'g'ri maydonga bog'laydi", () => {
    const h = [
      "asbob nomi", "zavod raqami", "sex / bo'lim", "keyingi qiyoslov (yyyy-mm-dd)", "izoh",
      "turi", "diapazon", "aniqlik sinfi", "oxirgi qiyoslov (yyyy-mm-dd)", "mpi (oy)", "guvohnoma raqami", "tashkilot", "asbob holati",
    ];
    expect(sarlavhaXaritasi(h)).toEqual({
      nomi: 0, zavodRaqami: 1, sex: 2, keyingiQiyoslov: 3, izoh: 4, turi: 5, diapazon: 6,
      aniqlikSinfi: 7, oxirgiQiyoslov: 8, mpiOy: 9, guvohnomaRaqami: 10, tashkilot: 11, holat: 12,
    });
  });
  it("ruscha sarlavhalar", () => {
    const m = sarlavhaXaritasi(["наименование", "заводской номер", "цех", "дата следующей поверки"]);
    expect(m).toMatchObject({ nomi: 0, zavodRaqami: 1, sex: 2, keyingiQiyoslov: 3 });
  });
});

describe("etalon holati", () => {
  const bugun = todayInTz();
  it("yaroqsiz natija muddatdan ustun turadi", () => {
    expect(etalonStatusi({ keyingiQiyoslov: addDays(bugun, 200), holat: "ishlatilmoqda", oxirgiNatija: "yaroqsiz" }).status).toBe("yaroqsiz");
  });
  it("konservatsiyadagi etalon yaroqsiz yoki muddati o'tgan deb ko'rsatilmaydi", () => {
    expect(etalonStatusi({ keyingiQiyoslov: addDays(bugun, -5), holat: "konservatsiyada", oxirgiNatija: "yaroqsiz" }).status).toBe("konservatsiya");
  });
  it("yaroqli etalon asbob bilan bir xil chegaralarda", () => {
    expect(etalonStatusi({ keyingiQiyoslov: bugun, holat: "ishlatilmoqda", oxirgiNatija: "yaroqli" })).toEqual({ status: "due_soon", qolganKun: 0 });
    expect(etalonStatusi({ keyingiQiyoslov: addDays(bugun, -1), holat: "tamirda", oxirgiNatija: "yaroqli" }).status).toBe("overdue");
    expect(etalonStatusi({ keyingiQiyoslov: addDays(bugun, 31), holat: "ishlatilmoqda", oxirgiNatija: "yaroqli" }).status).toBe("active");
  });
});

describe("Excel import shabloni", () => {
  it("shablon sarlavhalari 13 ta maydonning har biriga bittadan tushadi", () => {
    const m = sarlavhaXaritasi(SHABLON_USTUNLARI.map((u) => u.sarlavha.trim().toLowerCase()));
    expect(m).toEqual({
      nomi: 0, zavodRaqami: 1, sex: 2, keyingiQiyoslov: 3, oxirgiQiyoslov: 4, mpiOy: 5, holat: 6,
      turi: 7, diapazon: 8, aniqlikSinfi: 9, guvohnomaRaqami: 10, tashkilot: 11, izoh: 12,
    });
  });

  it("birinchi varaqda faqat sarlavha bor, namuna qatorlar import qilinmaydi", async () => {
    const buf = await workbookBuffer(importShabloni());
    const raw = await readFirstSheet(buf);
    expect(raw).toHaveLength(1);
    expect(raw[0]).toEqual(SHABLON_USTUNLARI.map((u) => u.sarlavha));
  });

  it("varaqlar tartibi: Asboblar birinchi, Sexlar varag'i ro'yxat uchun bor", () => {
    expect(importShabloni().worksheets.map((w) => w.name)).toEqual(["Asboblar", "Ko'rsatma", "Namuna", "Sexlar"]);
  });
});
