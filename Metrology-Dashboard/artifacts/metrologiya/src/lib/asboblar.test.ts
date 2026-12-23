import { describe, expect, it } from "vitest";
import { BOSH_FILTR, filtrniOqi, filtrniYoz, jadvalHavolasi, serverParametrlari } from "./asboblar";

describe("asboblar jadvali filtrlari", () => {
  it("standart filtr bo'sh manzil beradi", () => {
    expect(filtrniYoz(BOSH_FILTR)).toBe("");
    expect(jadvalHavolasi({})).toBe("/asboblar");
  });

  it("manzilga yozilgan filtr o'qilganda o'zgarmaydi", () => {
    const f = { ...BOSH_FILTR, search: "manometr", status: "overdue", dan: "2026-12-01", gacha: "2026-12-31", hajm: 100, sahifa: 2, tartib: "-nomi" };
    expect(filtrniOqi(filtrniYoz(f))).toEqual(f);
  });

  it("noto'g'ri hajm va sahifa standartga qaytadi", () => {
    const f = filtrniOqi("hajm=7&sahifa=abc");
    expect(f.hajm).toBe(50);
    expect(f.sahifa).toBe(0);
  });

  it("server parametrlari bo'sh qiymatlarni yubormaydi", () => {
    expect(serverParametrlari({ ...BOSH_FILTR, search: "  " }).toString()).toBe("");
    expect(serverParametrlari({ ...BOSH_FILTR, sex: "Sex 1", tartib: "nomi" }).toString()).toBe("sex=Sex+1&tartib=nomi");
  });

  it("bosh paneldagi havola holat filtrini saqlaydi", () => {
    expect(jadvalHavolasi({ status: "overdue" })).toBe("/asboblar?status=overdue");
  });
});
