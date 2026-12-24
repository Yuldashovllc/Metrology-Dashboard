import { describe, expect, it } from "vitest";
import {
  keltirilganXatolikFoiz, mutlaqXatolik, ne43Holati, olchashSignalimi, qiymatdanTok, shkalaFoizi, tokdanQiymat,
  type SignalHolati,
} from "./tok-signal";
import {
  diapazondami, harorat, qarshilik, qarshilikChegarasi, ruxsatChetlanish, sinfDiapazoni, type EgriChiziq,
} from "./pt100";
import namuna from "./kipia-signal-namuna.json";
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
  it("mutlaq xatolik o'lchov birligida", () => {
    // −50 … 150 °C, etalon 50 °C (kutilgan 12 mA), o'lchangan 12,08 mA: 0,08 / 16 · 200 = 1 °C
    expect(mutlaqXatolik(12.08, 50, { lo: -50, hi: 150 })).toBeCloseTo(1, 10);
  });
  it("noto'g'ri shkala rad etiladi", () => {
    expect(() => tokdanQiymat(10, { lo: 1, hi: 1 })).toThrow();
  });
  it("NAMUR NE 43 chegaralari", () => {
    const kutilgan: [number, SignalHolati][] = [
      [3.5, "nosozlik-past"], [3.6, "nosozlik-past"],
      [3.7, "noaniq-past"], [3.8, "noaniq-past"],
      [3.9, "toyingan-past"],
      [4, "normal"], [12, "normal"], [20, "normal"],
      [20.4, "toyingan-yuqori"],
      [20.5, "noaniq-yuqori"], [20.9, "noaniq-yuqori"],
      [21, "nosozlik-yuqori"], [21.5, "nosozlik-yuqori"],
    ];
    for (const [tok, holat] of kutilgan) expect(ne43Holati(tok), `${tok} mA`).toBe(holat);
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

describe("Pt100 va 100П egri chiziqlari", () => {
  it("ma'lum nuqtalar", () => {
    expect(harorat(138.51, 100, "pt385")).toBeCloseTo(100.012, 3);
    expect(harorat(119.4, 100, "pt385")).toBeCloseTo(50.01, 2);
    expect(harorat(139.11, 100, "pt391")).toBeCloseTo(100.011, 3);
  });
  it("100П: ГОСТ 6651-2009, A.2-jadval", () => {
    const jadval = [[-200, 17.24], [-100, 59.64], [-50, 80], [0, 100], [50, 119.7], [100, 139.11], [200, 177.04], [500, 283.85], [850, 395.16]];
    for (const [t, r] of jadval) expect(Math.abs(qarshilik(t, 100, "pt391") - r), `${t} °C`).toBeLessThanOrEqual(0.005 + 1e-9);
  });
  it("noto'g'ri egri chiziq 500 °C da 8,6 °C xato beradi", () => {
    expect(harorat(283.85, 100, "pt391")).toBeCloseTo(500, 1);
    expect(harorat(283.85, 100, "pt385")).toBeCloseTo(508.6, 1);
  });
  it("teskari hisob butun diapazonda", () => {
    for (const egri of ["pt385", "pt391"] as EgriChiziq[]) {
      for (const r0 of [50, 100, 1000]) {
        for (let t = -200; t <= 850; t += 0.5) {
          expect(Math.abs(harorat(qarshilik(t, r0, egri), r0, egri) - t)).toBeLessThan(1e-8);
        }
      }
    }
  });
  it("diapazondan tashqari (uzilgan yoki qisqa tutashgan datchik) rad etiladi", () => {
    for (const r of [0, 5, 18.51, 390.49, 1e6, NaN]) expect(() => harorat(r, 100, "pt385"), `${r}`).toThrow();
    for (const t of [-201, 851, NaN]) expect(() => qarshilik(t, 100, "pt391"), `${t}`).toThrow();
    expect(() => harorat(100, 0)).toThrow();
    const [a, b] = qarshilikChegarasi(100, "pt385");
    expect(a).toBeCloseTo(18.52, 2);
    expect(b).toBeCloseTo(390.48, 2);
  });
  it("B va C sinf diapazoni: IEC 600 °C, ГОСТ 660 °C (simli)", () => {
    expect(sinfDiapazoni("B", "simli", "pt385")).toEqual([-196, 600]);
    expect(sinfDiapazoni("B", "simli", "pt391")).toEqual([-196, 660]);
    expect(sinfDiapazoni("C", "plyonkali", "pt391")).toEqual([-50, 600]);
    expect(diapazondami(630, "C", "simli", "pt385")).toBe(false);
    expect(diapazondami(630, "C", "simli", "pt391")).toBe(true);
  });
});

// Namuna qiymatlarni Python kutubxonasi hisoblagan: scripts/kipia-signal-namuna.py.
describe(`${namuna.manba} bilan solishtirish`, () => {
  for (const egri of ["pt385", "pt391"] as EgriChiziq[]) {
    it(`${egri}: qarshilik va harorat`, () => {
      for (const [t, r] of namuna.rtd[egri].tdanR) expect(qarshilik(t, 100, egri), `${t} °C`).toBeCloseTo(r, 9);
      for (const [r, t] of namuna.rtd[egri].rdanT) expect(harorat(r, 100, egri), `${r} Ω`).toBeCloseTo(t, 9);
    });
  }
  it("4–20 mA qiymati va NE 43 holati", () => {
    const [lo, hi] = namuna.tok.shkala;
    const mos: Record<SignalHolati, string> = {
      "nosozlik-past": "failure_low",
      "noaniq-past": "undefined_low",
      "toyingan-past": "measurement",
      normal: "measurement",
      "toyingan-yuqori": "measurement",
      "noaniq-yuqori": "undefined_high",
      "nosozlik-yuqori": "failure_high",
    };
    for (const [tok, qiymat, holat] of namuna.tok.qiymatlar as [number, number, string][]) {
      expect(tokdanQiymat(tok, { lo, hi }), `${tok} mA`).toBeCloseTo(qiymat, 9);
      expect(mos[ne43Holati(tok)], `${tok} mA`).toBe(holat);
      expect(olchashSignalimi(tok), `${tok} mA`).toBe(holat === "measurement");
    }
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
