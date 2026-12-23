import { describe, expect, it } from "vitest";
import { MUDDAT_RANGLARI, MUDDAT_TARTIBI, kunMatni, muddatMatni, muddatRangi } from "./muddat";

describe("poverka muddati ranglari", () => {
  it("qizil, sariq, yashil holatlarga to'g'ri biriktirilgan", () => {
    expect(muddatRangi("overdue").toq).toBe("--c-dc2626");
    expect(muddatRangi("due_soon").toq).toBe("--c-d97706");
    expect(muddatRangi("active").toq).toBe("--c-16a34a");
  });

  it("noma'lum holat kulrang (konservatsiya) ko'rinishida chiqadi", () => {
    expect(muddatRangi("boshqa")).toEqual(MUDDAT_RANGLARI.konservatsiya);
  });

  it("har bir holatning rangi boshqasidan farq qiladi", () => {
    const toqlar = MUDDAT_TARTIBI.map((s) => MUDDAT_RANGLARI[s].toq);
    expect(new Set(toqlar).size).toBe(toqlar.length);
  });

  it("matnlar kun sonini to'g'ri yozadi", () => {
    expect(muddatMatni("overdue", -12)).toBe("Muddati o'tgan, 12 kun");
    expect(muddatMatni("due_soon", 5)).toBe("Yaqinlashmoqda, 5 kun qoldi");
    expect(muddatMatni("due_soon", 0)).toBe("Yaqinlashmoqda, bugun");
    expect(muddatMatni("active", 120)).toBe("Soz, 120 kun qoldi");
    expect(muddatMatni("konservatsiya", -40)).toBe("Konservatsiyada");
    expect(kunMatni("overdue", -3)).toBe("3 kun o'tdi");
    expect(kunMatni("active", 0)).toBe("bugun");
    expect(kunMatni("konservatsiya", 10)).toBe("—");
  });
});
