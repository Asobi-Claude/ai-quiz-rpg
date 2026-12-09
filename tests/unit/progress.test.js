import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";
import { applyAnswer, gainExp, isCorrect } from "../../src/core/progress.js";

const q = { id: "x", pool: "ccao-f", group: "d3", answers: [0, 2] };

describe("progress", () => {
  it("applyAnswer: updates history, recent, genki and does not mutate the input save", () => {
    const s = createSave(0);
    const frozen = JSON.stringify(s);
    const n = applyAnswer(s, q, false, 99);
    expect(JSON.stringify(s)).toBe(frozen);
    expect(n.history.x).toEqual({ seen: 1, wrong: 1, lastAt: 99, lastCorrect: false });
    expect(n.recent["ccao-f:d3"]).toEqual([false]);
    expect(n.genki["ccao-f:d3"].since).toBe(99);
  });
  it("applyAnswer: recent keeps the last 30", () => {
    let s = createSave(0);
    for (let i = 0; i < 35; i++) s = applyAnswer(s, q, true, i);
    expect(s.recent["ccao-f:d3"]).toHaveLength(30);
  });
  it("gainExp: levels up at threshold and carries the remainder", () => {
    const s = gainExp(createSave(0), 25); // level 1 needs 20
    expect(s.hero.level).toBe(2);
    expect(s.hero.exp).toBe(5);
  });
  it("isCorrect: multi needs exact set", () => {
    expect(isCorrect(q, [0])).toBe(false);
    expect(isCorrect(q, [0, 1, 2])).toBe(false);
    expect(isCorrect(q, [2, 0])).toBe(true);
  });
});
