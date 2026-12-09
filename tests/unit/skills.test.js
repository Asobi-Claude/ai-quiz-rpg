import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";
import { skillRate, skillLevel } from "../../src/core/skills.js";

const withRecent = (r) => ({ ...createSave(0), recent: { k: r } });

describe("skills", () => {
  it("skillRate: last 30 only", () => {
    expect(skillRate(withRecent([...Array(5).fill(false), ...Array(30).fill(true)]), "k")).toBe(1);
  });
  it("skillRate: no record is 0", () => {
    expect(skillRate(createSave(0), "k")).toBe(0);
  });
  it("skillLevel maps 0..1 to 1..10", () => {
    expect(skillLevel(0)).toBe(1);
    expect(skillLevel(1)).toBe(10);
  });
});
