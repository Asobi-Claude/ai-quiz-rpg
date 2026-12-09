import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";
import { isUnlocked, floorPassed, floorQuestionCount, BOSS_FLOOR } from "../../src/core/world.js";

const clear = (...ids) => ({
  ...createSave(0),
  clears: Object.fromEntries(ids.map((id) => [id, { floors: 3, boss: true, bestRate: [] }])),
});
const D = [1, 2, 3, 4, 5, 6].map((i) => `ccao-f-d${i}`);

describe("world", () => {
  it("kingdom unlocked at start; d1..d6 locked until kingdom boss; final only after all six bosses", () => {
    const s = createSave(0);
    expect(isUnlocked(s, "kingdom")).toBe(true);
    D.forEach((id) => expect(isUnlocked(s, id)).toBe(false));
    D.forEach((id) => expect(isUnlocked(clear("kingdom"), id)).toBe(true));
    expect(isUnlocked(clear("kingdom"), "ccao-f-final")).toBe(false);
    expect(isUnlocked(clear("kingdom", ...D.slice(0, 5)), "ccao-f-final")).toBe(false);
    expect(isUnlocked(clear("kingdom", ...D), "ccao-f-final")).toBe(true);
  });
  it("floor clear without boss does not count", () => {
    const s = { ...createSave(0), clears: { kingdom: { floors: 3, boss: false, bestRate: [] } } };
    expect(isUnlocked(s, "ccao-f-d1")).toBe(false);
  });
  it("floorPassed is true at 7 of 10 and false at 6 of 10", () => {
    expect(floorPassed(7, 10)).toBe(true);
    expect(floorPassed(6, 10)).toBe(false);
    expect(floorPassed(0, 0)).toBe(false);
  });
  it("floorQuestionCount is 10 for floors, 15 for boss", () => {
    expect(floorQuestionCount("ccao-f-d1", 1)).toBe(10);
    expect(floorQuestionCount("ccao-f-d1", 3)).toBe(10);
    expect(floorQuestionCount("ccao-f-d1", BOSS_FLOOR)).toBe(15);
    expect(floorQuestionCount("ccao-f-final", 1)).toBe(15);
  });
});
