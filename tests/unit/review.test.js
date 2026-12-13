import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createSave } from "../../src/contracts.js";
import { DAY_MS, dueOf, schedule, isDue } from "../../src/core/review.js";
import { applyAnswer } from "../../src/core/progress.js";
import { startRun, nextBattle, finishFloor, dueCount, REVIEW } from "../../src/flow/dungeon.js";
import { weightsFromMeta } from "../../src/flow/final.js";
import { REVIEW_DAYS, REVIEW_QUESTIONS, REVIVED_TINT } from "../../src/core/balance.js";

const load = (f) => JSON.parse(readFileSync(`public/data/${f}`, "utf8"));
const data = { genai: load("genai-lv1.json"), banks: { "ccao-f": load("ccao-f.json"), "ccdv-f": load("ccdv-f.json") }, weights: weightsFromMeta(load("meta.json")) };
const rng = () => 0.37;

describe("review dates", () => {
  it("a correct answer comes back after 1, 3, 7, 14, 30 days, then stays at 30", () => {
    let h = null, now = 0;
    const gaps = [];
    for (let i = 0; i < 7; i++) {
      h = { ...h, ...schedule(h, true, now) };
      gaps.push((h.due - now) / DAY_MS);
      now = h.due;
    }
    expect(gaps).toEqual([...REVIEW_DAYS, 30, 30]);
  });
  it("a wrong answer is due right away and starts over", () => {
    expect(schedule({ step: 3, due: 0 }, false, 50)).toEqual({ step: 0, due: 50 });
  });
  it("old entries without a date: a miss is due now, a correct answer a day later", () => {
    expect(dueOf({ lastAt: 10, lastCorrect: false })).toBe(10);
    expect(dueOf({ lastAt: 10, lastCorrect: true })).toBe(10 + DAY_MS);
    expect(isDue(undefined, 99)).toBe(false);
  });
});

describe("revived monsters and the review run", () => {
  const kq = data.genai.slice(0, 12);
  let save = createSave(0);
  kq.forEach((q, i) => { save = applyAnswer(save, q, i % 2 === 0, 1000); }); // 6 right, 6 wrong at t=1000

  it("counts what is due now", () => {
    expect(dueCount(save, data, 1001)).toBe(6); // the misses
    expect(dueCount(save, data, 1000 + DAY_MS)).toBe(12); // a day later the right ones are due too
  });
  it("a review run holds only due questions (at most REVIEW_QUESTIONS), all marked as revived", () => {
    const s = startRun(save, REVIEW, "review", 1, 1000 + DAY_MS, rng, data);
    expect(s.run.qIds).toHaveLength(Math.min(12, REVIEW_QUESTIONS));
    expect(s.run.revived).toEqual(s.run.qIds);
    const b = nextBattle(s, data, rng);
    expect(b.enemy.name.startsWith("よみがえった")).toBe(true);
    expect(b.enemy.tint).toBe(REVIVED_TINT);
  });
  it("nothing due: the review run cannot start", () => {
    expect(() => startRun(createSave(0), REVIEW, "review", 1, 0, rng, data)).toThrow();
  });
  it("a review run gives no clears and no rewards", () => {
    let s = startRun(save, REVIEW, "review", 1, 1001, rng, data);
    s = { ...s, run: { ...s.run, idx: s.run.qIds.length, correct: s.run.qIds.length } };
    const r = finishFloor(s, 2000);
    expect(r.save.clears[REVIEW]).toBeUndefined();
    expect(r.rewards.exp).toBe(0);
  });
  it("a normal kingdom floor brings due questions back as revived monsters", () => {
    const s = startRun(save, "kingdom", "floor", 1, 1001, rng, data);
    expect(s.run.revived?.length).toBeGreaterThan(0);
    expect(s.run.revived.length).toBeLessThanOrEqual(5); // at most half of the floor
  });
});
