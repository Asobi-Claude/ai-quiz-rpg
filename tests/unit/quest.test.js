import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";
import { recommend, weekMarks } from "../../src/scenes/questLogic.js";

describe("today's quest", () => {
  it("recommends the unfinished run first", () => {
    const r = recommend({ ...createSave(0), run: { locationId: "kingdom", floor: 2 } });
    expect(r).toMatchObject({ locationId: "kingdom", floor: 2, resume: true });
  });
  it("otherwise the next floor of the first place not cleared", () => {
    expect(recommend(createSave(0))).toMatchObject({ locationId: "kingdom", floor: 1, resume: false });
    const s = { ...createSave(0), clears: { kingdom: { floors: 3, boss: false, bestRate: [] } } };
    expect(recommend(s)).toMatchObject({ locationId: "kingdom", floor: 4 });
  });
  it("after the kingdom boss, the first CCAO-F dungeon", () => {
    const s = { ...createSave(0), clears: { kingdom: { floors: 3, boss: true, bestRate: [] } } };
    expect(recommend(s)).toMatchObject({ locationId: "ccao-f-d1", floor: 1 });
  });
  it("week marks", () => {
    expect(weekMarks(["done", "charm", "miss", "today", "future", "future", "future"]).join("")).toBe("●◎・○   ");
  });
});
