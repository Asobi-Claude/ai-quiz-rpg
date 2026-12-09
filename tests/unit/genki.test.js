import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";
import { genkiValue, recordGenki } from "../../src/core/genki.js";

const DAY = 86400000;
const at = (since, n = 0) => ({ ...createSave(0), genki: { k: { since, n } } });

describe("genki", () => {
  it("100 within 2 days, drops at 3 and 7 days", () => {
    const s = at(0);
    expect([2.9, 3, 6.9, 7, 30].map((d) => genkiValue(s, "k", d * DAY))).toEqual([100, 80, 80, 40, 40]);
  });
  it("no record is 100", () => {
    expect(genkiValue(createSave(0), "k", 5)).toBe(100);
  });
  it("clock going backwards never below 0 or above 100, never NaN", () => {
    for (const now of [-5 * DAY, NaN, undefined]) {
      const v = genkiValue(at(10 * DAY), "k", now);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });
  it("five answers after a drop restores to 100", () => {
    let s = at(0);
    let now = 10 * DAY;
    for (let i = 0; i < 4; i++) { s = recordGenki(s, "k", now); expect(genkiValue(s, "k", now)).toBe(40); }
    s = recordGenki(s, "k", now);
    expect(genkiValue(s, "k", now)).toBe(100);
  });
  it("answering at 100 restarts the clock", () => {
    const s = recordGenki(at(0), "k", DAY);
    expect(s.genki.k).toEqual({ since: DAY, n: 0 });
  });
});
