import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";
import { applyAnswer, fitHero, gainExp, isCorrect } from "../../src/core/progress.js";

const q = { id: "x", pool: "ccao-f", group: "d3", answers: [0, 2] };

describe("progress", () => {
  it("applyAnswer: updates history, recent, genki and does not mutate the input save", () => {
    const s = createSave(0);
    const frozen = JSON.stringify(s);
    const n = applyAnswer(s, q, false, 99);
    expect(JSON.stringify(s)).toBe(frozen);
    expect(n.history.x).toEqual({ seen: 1, wrong: 1, lastAt: 99, lastCorrect: false, step: 0, due: 99 }); // a miss is due again right away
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

  it("fitHero: old Lv11 save with 30/30 gets level-based max HP/MP, keeps everything else", () => {
    const old = { ...createSave(0), hero: { level: 11, exp: 5, hp: 20, maxHp: 30, mp: 5, maxMp: 5, gold: 470 } };
    const s = fitHero(old);
    expect(s.hero).toMatchObject({ maxHp: 50, maxMp: 8, hp: 40, mp: 8, gold: 470, exp: 5, level: 11 });
    expect(fitHero(s)).toBe(s);
    expect(old.hero.maxHp).toBe(30);
  });

  it("gainExp: leveling up raises max HP/MP", () => {
    const s = gainExp(createSave(0), 20);
    expect(s.hero).toMatchObject({ level: 2, maxHp: 32, hp: 32 });
  });
});
