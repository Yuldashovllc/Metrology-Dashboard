import { describe, expect, it } from "vitest";
import { sekinlash, sonniFormatla } from "./kirish";

describe("kirish sahifasi yordamchilari", () => {
  it("sonlarni minglar bo'yicha ajratadi", () => {
    expect(sonniFormatla(0)).toBe("0");
    expect(sonniFormatla(999)).toBe("999");
    expect(sonniFormatla(15000)).toBe("15 000");
    expect(sonniFormatla(1234567)).toBe("1 234 567");
    expect(sonniFormatla(-5)).toBe("0");
  });

  it("sanash egri chizig'i 0 dan boshlanib 1 da tugaydi", () => {
    expect(sekinlash(0)).toBe(0);
    expect(sekinlash(1)).toBe(1);
    expect(sekinlash(2)).toBe(1);
    expect(sekinlash(0.5)).toBeGreaterThan(0.5);
  });
});
