import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";

describe("createSave", () => {
  it("matches the Save contract", () => {
    const s = createSave(1000);
    expect(s.v).toBe(1);
    expect(s.hero.level).toBe(1);
    expect(s.party).toEqual([]);
    expect(s.tavern).toEqual([]);
    expect(s.run).toBeNull();
    expect(s.settings.sound).toBe(false);
    expect(s.updatedAt).toBe(1000);
    for (const k of ["hero", "items", "weapon", "history", "recent", "genki", "clears"]) expect(s).toHaveProperty(k);
    expect(Object.keys(s.hero).sort()).toEqual(["exp", "gold", "hp", "level", "maxHp", "maxMp", "mp"]);
  });
  it("returns independent objects", () => {
    const a = createSave(1), b = createSave(1);
    a.history.x = {};
    expect(b.history).toEqual({});
  });
});
