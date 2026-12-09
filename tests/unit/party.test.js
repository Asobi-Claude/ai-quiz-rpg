import { describe, it, expect, vi } from "vitest";
import { createSave } from "../../src/contracts.js";

let rate = 0.5, genki = 100;
vi.mock("../../src/core/skills.js", () => ({ skillRate: () => rate }));
vi.mock("../../src/core/genki.js", () => ({ genkiValue: () => genki }));
const { COMPANIONS, joinCompanions, companionPower, tavernPick } = await import("../../src/core/party.js");

const withClears = (...ids) => ({
  ...createSave(0),
  clears: Object.fromEntries(ids.map((id) => [id, { floors: 3, boss: true, bestRate: [] }])),
});

describe("party", () => {
  it("mate joins when its dungeon boss cleared", () => {
    expect(joinCompanions(createSave(0)).party).toEqual([]);
    const s = joinCompanions(withClears("ccao-f-d3"));
    expect(s.party).toEqual(["mate-d3"]);
    expect(joinCompanions(s)).toBe(s); // no duplicates
    expect(Object.keys(COMPANIONS)).toHaveLength(6);
  });
  it("tavernPick needs 2+ companions and at most 3 ids", () => {
    const two = { ...createSave(0), party: ["mate-d1", "mate-d2"] };
    const four = { ...createSave(0), party: ["mate-d1", "mate-d2", "mate-d3", "mate-d4"] };
    expect(tavernPick({ ...createSave(0), party: ["mate-d1"] }, ["mate-d1"]).error).toBeTruthy();
    expect(tavernPick(two, ["mate-d1", "mate-d2"]).tavern).toEqual(["mate-d1", "mate-d2"]);
    expect(tavernPick(four, ["mate-d1", "mate-d2", "mate-d3"]).tavern).toHaveLength(3);
    expect(tavernPick(four, four.party).error).toBeTruthy();
    expect(tavernPick(two, ["mate-d1", "mate-d5"]).error).toBeTruthy();
    expect(tavernPick(two, ["mate-d1", "mate-d1"]).error).toBeTruthy();
  });
  it("companionPower scales with skillRate and genki", () => {
    const s = createSave(0);
    rate = 0.5; genki = 100;
    const base = companionPower(s, "mate-d1", 0);
    rate = 1;
    expect(companionPower(s, "mate-d1", 0)).toBeGreaterThan(base);
    rate = 0.5; genki = 40;
    expect(companionPower(s, "mate-d1", 0)).toBeLessThan(base);
  });
});
