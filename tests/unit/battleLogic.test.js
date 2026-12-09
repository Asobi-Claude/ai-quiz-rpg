import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";
import { afterAnswer, withVitals } from "../../src/scenes/battleLogic.js";

const q = { id: "q1", pool: "ccao-f", group: "d1", kind: "multi", question: "?", choices: ["a", "b", "c"], answers: [0, 2], explanation: "", source: null, volatile: false };

describe("afterAnswer", () => {
  it("correct: records history and gives exp, input untouched", () => {
    const s = createSave(0);
    const r = afterAnswer(s, q, [2, 0], 5000);
    expect(r.correct).toBe(true);
    expect(r.save.history.q1.seen).toBe(1);
    expect(r.save.hero.exp).toBeGreaterThan(0);
    expect(s.history).toEqual({});
  });
  it("partial multi answer is wrong: recorded, no exp", () => {
    const r = afterAnswer(createSave(0), q, [0], 5000);
    expect(r.correct).toBe(false);
    expect(r.save.history.q1.wrong).toBe(1);
    expect(r.save.hero.exp).toBe(0);
  });
});

describe("withVitals", () => {
  it("copies hp/mp; defeat restores hp to max", () => {
    const s = createSave(0);
    expect(withVitals(s, { heroHp: 7, mp: 1 }).hero).toMatchObject({ hp: 7, mp: 1 });
    expect(withVitals(s, { heroHp: 0, mp: 1 }, true).hero.hp).toBe(s.hero.maxHp);
  });
});
