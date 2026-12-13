import { describe, expect, it } from "vitest";
import { keltirilganXatolikFoiz, ne43Holati, qiymatdanTok, shkalaFoizi, tokdanQiymat } from "./tok-signal";
import { diapazondami, harorat, qarshilik, ruxsatChetlanish } from "./pt100";
import { aTuri, boluvchi, budjet } from "./noaniqlik";
import { bosimniOzgartir, chiroyli, haroratniOzgartir } from "./birliklar";

describe("4–20 mA", () => {
  const s = { lo: 0, hi: 1.6 };
  it("tok va qiymat bir-biriga qaytadi", () => {
    expect(tokdanQiymat(4, s)).toBeCloseTo(0, 12);
    expect(tokdanQiymat(20, s)).toBeCloseTo(1.6, 12);
    expect(tokdanQiymat(12, s)).toBeCloseTo(0.8, 12);
    expect(qiymatdanTok(0.4, s)).toBeCloseTo(8, 12);
    expect(shkalaFoizi(0.4, s)).toBeCloseTo(25, 12);
  });
  it("manfiy shkala (−50 … 150 °C)", () => {
    expect(qiymatdanTok(0, { lo: -50, hi: 150 })).toBeCloseTo(8, 12);
  });
  it("keltirilgan xatolik", () => {
    // 0,8 MPa da 12,08 mA: (12,08 − 12) / 16 · 100 = 0,5 %
    expect(keltirilganXatolikFoiz(12.08, 0.8, s)).toBeCloseTo(0.5, 10);
  });
  it("noto'g'ri shkala rad etiladi", () => {
    expect(() => tokdanQiymat(10, { lo: 1, hi: 1 })).toThrow();
  });
  it("NAMUR NE 43", () => {
    expect(ne43Holati(3.5)).toBe("nosozlik-past");
    expect(ne43Holati(3.9)).toBe("toyingan-past");
    expect(ne43Holati(12)).toBe("normal");
    expect(ne43Holati(20.4)).toBe("toyingan-yuqori");
    expect(ne43Holati(21.5)).toBe("nosozlik-yuqori");
  });
});

describe("Pt100 (IEC 60751)", () => {
  it("jadvaldagi qiymatlar", () => {
    expect(qarshilik(0)).toBeCloseTo(100, 10);
    expect(qarshilik(100)).toBeCloseTo(138.5055, 3);
    expect(qarshilik(-100)).toBeCloseTo(60.2559, 3);
    expect(qarshilik(100, 1000)).toBeCloseTo(1385.055, 2);
  });
  it("teskari hisob", () => {
    for (const t of [-196, -100, -20, 0, 25.5, 100, 450, 600]) {
      expect(harorat(qarshilik(t))).toBeCloseTo(t, 6);
    }
  });
  it("sinf chetlanishlari", () => {
    expect(ruxsatChetlanish(100, "B")).toBeCloseTo(0.8, 10);
    expect(ruxsatChetlanish(-100, "A")).toBeCloseTo(0.35, 10);
    expect(diapazondami(200, "AA", "plyonkali")).toBe(false);
    expect(diapazondami(200, "AA", "simli")).toBe(true);
  });
});

describe("Noaniqlik byudjeti (GUM)", () => {
  it("bo'luvchilar", () => {
    expect(boluvchi({ taqsimot: "tekis" })).toBeCloseTo(Math.sqrt(3), 12);
    expect(boluvchi({ taqsimot: "normal", k: 2 })).toBe(2);
    expect(boluvchi({ taqsimot: "normal" })).toBe(1);
  });
  it("bilim bazasidagi manometr misoli bilan mos", () => {
    const r = budjet([
      { nomi: "Etalon", qiymat: 0.02, taqsimot: "normal", k: 2 },
      { nomi: "Ajratish", qiymat: 0.005, taqsimot: "tekis" },
      { nomi: "Takroriylik", qiymat: 0.0054, taqsimot: "normal", k: 1 },
    ]);
    expect(r.uc).toBeCloseTo(0.0117, 4);
    expect(r.U).toBeCloseTo(0.02345, 4);
    expect(r.qatorlar.reduce((s, q) => s + q.ulush, 0)).toBeCloseTo(100, 8);
  });
  it("manfiy qiymat rad etiladi", () => {
    expect(() => budjet([{ nomi: "x", qiymat: -1, taqsimot: "tekis" }])).toThrow();
  });
  it("A turi", () => {
    const r = aTuri([10, 12, 11, 13, 9]);
    expect(r.ortacha).toBe(11);
    expect(r.s).toBeCloseTo(Math.sqrt(2.5), 12);
    expect(r.u).toBeCloseTo(Math.sqrt(2.5) / Math.sqrt(5), 12);
    expect(() => aTuri([1])).toThrow();
  });
});

describe("Birliklar", () => {
  it("bosim", () => {
    expect(bosimniOzgartir(1, "bar", "kPa")).toBeCloseTo(100, 10);
    expect(bosimniOzgartir(1, "kgf/cm²", "MPa")).toBeCloseTo(0.0980665, 12);
    expect(bosimniOzgartir(760, "mmHg", "atm")).toBeCloseTo(1, 6);
    expect(bosimniOzgartir(1, "psi", "kPa")).toBeCloseTo(6.894757, 6);
  });
  it("harorat", () => {
    expect(haroratniOzgartir(0, "°C", "K")).toBeCloseTo(273.15, 10);
    expect(haroratniOzgartir(212, "°F", "°C")).toBeCloseTo(100, 10);
    expect(haroratniOzgartir(300, "K", "°F")).toBeCloseTo(80.33, 10);
  });
  it("chiroyli", () => {
    expect(chiroyli(0.1 + 0.2)).toBe("0,3");
    expect(chiroyli(NaN)).toBe("—");
  });
});
