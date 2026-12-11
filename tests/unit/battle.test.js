import { describe, it, expect, vi } from "vitest";
import { createSave } from "../../src/contracts.js";

vi.mock("../../src/core/progress.js", () => ({
  isCorrect: (q, sel) => sel.length === q.answers.length && sel.every((i) => q.answers.includes(i)),
}));
const { startBattle, answer, useSkill, isHard, hitDamage } = await import("../../src/core/battle.js");
const { DAMAGE_TO_ENEMY } = await import("../../src/core/balance.js");

const q = (id, kind = "single", answers = [1]) => ({
  id, pool: "ccao-f", group: "d1", kind, question: "?", choices: ["a", "b", "c", "d"],
  answers, explanation: "e", source: "http://x", volatile: false,
});
const save = createSave(0);
const enemy = { name: "スライム" };

describe("battle", () => {
  it("correct answer damages enemy, wrong answer damages hero", () => {
    const s = startBattle(save, enemy, [q(1), q(2)]);
    const ok = answer(s, [1]);
    expect(ok.correct).toBe(true);
    expect(ok.damageDealt).toBeGreaterThan(0);
    expect(ok.state.enemy.hp).toBeLessThan(s.enemy.hp);
    const ng = answer(s, [0]);
    expect(ng.damageTaken).toBeGreaterThan(0);
    expect(ng.state.heroHp).toBeLessThan(s.heroHp);
    expect(s.heroHp).toBe(save.hero.hp); // input not mutated
  });
  it("multi question marks the enemy strong", () => {
    expect(startBattle(save, enemy, [q(1, "multi", [0, 1])]).enemy.strong).toBe(true);
    expect(startBattle(save, enemy, [q(1)]).enemy.strong).toBe(false);
  });
  it("multi is exact set match, no partial credit", () => {
    const s = startBattle(save, enemy, [q(1, "multi", [0, 1])]);
    expect(answer(s, [1, 0]).correct).toBe(true);
    expect(answer(s, [0]).correct).toBe(false);
    expect(answer(s, [0, 1, 2]).correct).toBe(false);
  });
  it("enemy has 1-3 questions", () => {
    expect(startBattle(save, enemy, [1, 2, 3, 4, 5].map((i) => q(i))).questions).toHaveLength(3);
    expect(() => startBattle(save, enemy, [])).toThrow();
  });
  it("all correct defeats the enemy and finishes", () => {
    let s = startBattle(save, enemy, [q(1), q(2), q(3)]);
    let r;
    for (let i = 0; i < 3; i++) { r = answer(s, [1]); s = r.state; }
    expect(s.enemy.hp).toBe(0);
    expect(r.finished).toBe(true);
  });
  it("hero hp 0 finishes without losing exp or history", () => {
    const hurt = { ...save, hero: { ...save.hero, hp: 3, exp: 50 }, history: { 9: { seen: 1 } } };
    const s = startBattle(hurt, enemy, [q(1), q(2)]);
    const r = answer(s, [0]);
    expect(r.state.heroHp).toBe(0);
    expect(r.damageTaken).toBe(3);
    expect(r.finished).toBe(true);
    expect(hurt.hero.exp).toBe(50);
    expect(hurt.history[9]).toBeDefined();
  });
  it("eliminate removes exactly one wrong choice and costs MP", () => {
    const s = startBattle(save, enemy, [q(1)]);
    const e = useSkill(s, "eliminate");
    expect(e.eliminated).toHaveLength(1);
    expect(q(1).answers).not.toContain(e.eliminated[0]);
    expect(e.mp).toBeLessThan(s.mp);
  });
  it("eliminate with 0 MP is refused", () => {
    const s = startBattle({ ...save, hero: { ...save.hero, mp: 0 } }, enemy, [q(1)]);
    expect(useSkill(s, "eliminate")).toBe(s);
  });
  it("retry re-queues the last wrong question", () => {
    const s = startBattle(save, enemy, [q(1), q(2)]);
    const w = answer(s, [0]).state;
    const r = useSkill(w, "retry");
    expect(r.questions[r.qIdx].id).toBe(1);
    expect(r.mp).toBeLessThan(w.mp);
    expect(useSkill(s, "retry")).toBe(s); // nothing wrong yet
  });
  it("detail flags source link", () => {
    const s = startBattle(save, enemy, [q(1)]);
    expect(useSkill(s, "detail").detail).toBe(true);
  });
});

describe("critical hit (会心の一撃)", () => {
  const multi = { id: "m", kind: "multi", choices: ["a", "b", "c"], answers: [0, 2] };
  const single = { id: "s", kind: "single", choices: ["a", "b"], answers: [1] };
  it("isHard: multi-select, or a question the player missed before", () => {
    const s = createSave(0);
    expect(isHard(multi, s)).toBe(true);
    expect(isHard(single, s)).toBe(false);
    expect(isHard(single, { ...s, history: { s: { seen: 1, wrong: 1, lastAt: 0, lastCorrect: false } } })).toBe(true);
  });
  it("hitDamage: critical doubles damage, wrong does none", () => {
    expect(hitDamage(true, true)).toEqual({ damage: DAMAGE_TO_ENEMY * 2, critical: true });
    expect(hitDamage(true, false, () => 0.99)).toEqual({ damage: DAMAGE_TO_ENEMY, critical: false });
    expect(hitDamage(true, false, () => 0.1)).toEqual({ damage: DAMAGE_TO_ENEMY * 2, critical: true }); // lucky roll (< 1/6)
    expect(hitDamage(true, true, () => 0.99).critical).toBe(true); // hard: always
    expect(hitDamage(false, true)).toEqual({ damage: 0, critical: false });
  });
  it("answer: correct on a hard question is a critical, normal otherwise", () => {
    const st = startBattle(createSave(0), { name: "x" }, [multi, single]);
    const r1 = answer(st, [0, 2]);
    expect(r1).toMatchObject({ correct: true, critical: true, damageDealt: DAMAGE_TO_ENEMY * 2 });
    const r2 = answer(r1.state, [1], () => 0.99);
    expect(r2).toMatchObject({ correct: true, critical: false, damageDealt: DAMAGE_TO_ENEMY });
  });
});

describe("critical chance", () => {
  it("about 1/6 of normal correct answers are critical", () => {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const n = 6000, hits = Array.from({ length: n }, () => hitDamage(true, false, rng).critical).filter(Boolean).length;
    expect(hits / n).toBeGreaterThan(0.14);
    expect(hits / n).toBeLessThan(0.19);
  });
});
