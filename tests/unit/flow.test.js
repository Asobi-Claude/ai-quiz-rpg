import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createSave } from "../../src/contracts.js";
import { startRun, nextBattle, advance, finishFloor, canResume, FIELD } from "../../src/flow/dungeon.js";
import { weightsFromMeta } from "../../src/flow/final.js";
import { isUnlocked } from "../../src/core/world.js";

const load = (f) => JSON.parse(readFileSync(`public/data/${f}`, "utf8"));
const data = { genai: load("genai-lv1.json"), banks: { "ccao-f": load("ccao-f.json"), "ccdv-f": load("ccdv-f.json") }, weights: weightsFromMeta(load("meta.json")) };
data.ccaoF = data.banks["ccao-f"]; // shorthand for the CCAO-F tests below
const rng = () => 0.37;
const ids = (save, loc, kind, floor) => startRun(save, loc, kind, floor, 1, rng, data);

/** Play the whole run, answering `right` questions correctly (first ones). */
function play(save, right) {
  let s = save, done = 0, enemies = [];
  for (let b; (b = nextBattle(s, data, rng)); ) {
    enemies.push(b.questions.length);
    for (const q of b.questions) s = advance(s, q, done++ < right);
  }
  return { save: s, enemies };
}

describe("flow", () => {
  it("floor has 10 questions split into 1-3 per enemy", () => {
    const { enemies } = play(ids(createSave(0), "ccao-f-d1", "floor", 1), 10);
    expect(enemies.reduce((a, b) => a + b)).toBe(10);
    expect(enemies.every((n) => n >= 1 && n <= 3)).toBe(true);
  });

  it("boss has 15 questions with at least half multi when the bank has enough", () => {
    const run = ids(createSave(0), "ccao-f-d1", "boss", 4).run;
    const m = new Map(data.ccaoF.map((q) => [q.id, q]));
    expect(run.qIds).toHaveLength(15);
    // the real d1 bank has only 4 multi: all of them are used
    expect(run.qIds.filter((id) => m.get(id).kind === "multi")).toHaveLength(4);
    expect(run.qIds.every((id) => m.get(id).group === "d1")).toBe(true);
  });

  it("boss draws at least half multi when the bank has enough", () => {
    const mk = (i, kind) => ({ id: `x${i}`, pool: "ccao-f", group: "d1", kind, question: "q", choices: ["a", "b"], answers: [0], explanation: "", source: null, volatile: false });
    const bank = Array.from({ length: 40 }, (_, i) => mk(i, i < 20 ? "multi" : "single"));
    const run = startRun(createSave(0), "ccao-f-d1", "boss", 4, 1, rng, { ...data, banks: { ...data.banks, "ccao-f": bank } }).run;
    expect(run.qIds.filter((id) => Number(id.slice(1)) < 20).length).toBeGreaterThanOrEqual(8);
    expect(new Set(run.qIds).size).toBe(15);
  });

  it("below 70% fails the floor but keeps exp and part of the rewards", () => {
    const s0 = ids(createSave(0), "ccao-f-d1", "floor", 1);
    const r = finishFloor(play(s0, 5).save, 2);
    expect(r.passed).toBe(false);
    expect(r.save.run).toBeNull();
    expect(r.rewards.exp).toBe(15);
    expect(r.save.hero.gold).toBe(10);
    expect(r.save.clears["ccao-f-d1"].floors).toBe(0);
    expect(r.save.clears["ccao-f-d1"].bestRate).toEqual([0.5]);
  });

  it("3 floors then boss clears the dungeon and adds mate-dN", () => {
    let s = createSave(0);
    for (const f of [1, 2, 3, 4]) {
      s = ids(s, "ccao-f-d3", f === 4 ? "boss" : "floor", f);
      const r = finishFloor(play(s, 99).save, 2);
      expect(r.passed).toBe(true);
      s = r.save;
      expect(s.party).toEqual(f === 4 ? ["mate-d3"] : []);
    }
    expect(s.clears["ccao-f-d3"]).toMatchObject({ floors: 3, boss: true });
    expect(s.items.potion).toBeGreaterThan(0);
  });

  it("run saved mid-floor resumes at the same idx with the same qIds", () => {
    const s0 = ids(createSave(0), "ccao-f-d2", "floor", 1);
    let s = s0;
    const b = nextBattle(s, data, rng);
    s = advance(s, b.questions[0], true);
    const saved = JSON.parse(JSON.stringify(s)); // through storage
    expect(canResume(saved, data)).toBe(true);
    const again = nextBattle(saved, data, rng);
    expect(saved.run.qIds).toEqual(s0.run.qIds);
    expect(saved.run.idx).toBe(1);
    expect(again.questions[0].id).toBe(s0.run.qIds[1]);
  });

  it("a retried question does not advance the run twice", () => {
    let s = ids(createSave(0), "ccao-f-d2", "floor", 1);
    const b = nextBattle(s, data, rng);
    s = advance(s, b.questions[0], false);
    const after = advance(s, b.questions[0], true); // retry of the same question
    expect(after.run.idx).toBe(1);
    expect(after.run.correct).toBe(0);
  });

  it("after six bosses the final is unlocked and draws 15 by weights", () => {
    let s = createSave(0);
    s.clears = Object.fromEntries(["kingdom", ...[1, 2, 3, 4, 5, 6].map((i) => `ccao-f-d${i}`)].map((id) => [id, { floors: 3, boss: true, bestRate: [] }]));
    expect(isUnlocked(s, "ccao-f-final")).toBe(true);
    const run = ids(s, "ccao-f-final", "final", 4).run;
    expect(run.qIds).toHaveLength(15);
    const m = new Map(data.ccaoF.map((q) => [q.id, q]));
    const n = {};
    run.qIds.forEach((id) => (n[m.get(id).group] = (n[m.get(id).group] ?? 0) + 1));
    expect(n.d2).toBe(3); // 20% of 15
    expect(Object.keys(n).sort()).toEqual(["d1", "d2", "d3", "d4", "d5", "d6"]);
  });

  it("tavern party (field) draws only from the chosen three domains", () => {
    const s = { ...createSave(0), party: ["mate-d1", "mate-d4", "mate-d6"], tavern: ["mate-d1", "mate-d4", "mate-d6"] };
    const run = ids(s, FIELD, "field", 1).run;
    const m = new Map(data.ccaoF.map((q) => [q.id, q]));
    expect(new Set(run.qIds.map((id) => m.get(id).group))).toEqual(new Set(["d1", "d4", "d6"]));
    expect(finishFloor(play(startRun(s, FIELD, "field", 1, 1, rng, data), 99).save, 2).save.clears[FIELD]).toBeUndefined();
  });

  it("kingdom boss unlocks the dungeons", () => {
    let s = ids(createSave(0), "kingdom", "boss", 4);
    s = finishFloor(play(s, 99).save, 2).save;
    expect(isUnlocked(s, "ccao-f-d1")).toBe(true);
  });

  it("CCDV-F: locked until the CCAO-F final, 8 dungeons + final, boss adds no companion", () => {
    const all = (ids) => Object.fromEntries(ids.map((id) => [id, { floors: 3, boss: true, bestRate: [] }]));
    const ccao = ["kingdom", ...[1, 2, 3, 4, 5, 6].map((i) => `ccao-f-d${i}`)];
    let s = { ...createSave(0), clears: all(ccao) };
    expect(isUnlocked(s, "ccdv-f-d1")).toBe(false);
    s = { ...s, clears: all([...ccao, "ccao-f-final"]), party: [1, 2, 3, 4, 5, 6].map((i) => `mate-d${i}`) };
    for (let i = 1; i <= 8; i++) expect(isUnlocked(s, `ccdv-f-d${i}`)).toBe(true);
    expect(isUnlocked(s, "ccdv-f-final")).toBe(false);
    s = ids(s, "ccdv-f-d8", "boss", 4);
    const m = new Map(data.banks["ccdv-f"].map((q) => [q.id, q]));
    expect(s.run.qIds.every((id) => m.get(id).group === "d8")).toBe(true);
    const b = nextBattle(s, data, rng);
    expect(b.enemy.tint).toBeTruthy();
    const r = finishFloor(play(s, 99).save, 2);
    expect(r.save.clears["ccdv-f-d8"].boss).toBe(true);
    expect(r.rewards.joined).toEqual([]);
  });

  it("CCDV-F final draws 15 across its 8 domains by weight and opens after all 8 bosses", () => {
    const ids8 = ["kingdom", ...[1, 2, 3, 4, 5, 6].map((i) => `ccao-f-d${i}`), "ccao-f-final", ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `ccdv-f-d${i}`)];
    const s = { ...createSave(0), clears: Object.fromEntries(ids8.map((id) => [id, { floors: 3, boss: true, bestRate: [] }])) };
    expect(isUnlocked(s, "ccdv-f-final")).toBe(true);
    const run = ids(s, "ccdv-f-final", "final", 4).run;
    const m = new Map(data.banks["ccdv-f"].map((q) => [q.id, q]));
    expect(run.qIds).toHaveLength(15);
    expect(run.qIds.every((id) => m.has(id))).toBe(true);
    expect(new Set(run.qIds.map((id) => m.get(id).group)).size).toBeGreaterThanOrEqual(6);
  });

  it("an old save (no CCDV-F clears) still resumes its CCAO-F run", () => {
    const s0 = JSON.parse(JSON.stringify(ids(createSave(0), "ccao-f-d1", "floor", 1)));
    expect(canResume(s0, data)).toBe(true);
    expect(nextBattle(s0, data, rng).questions[0].id).toBe(s0.run.qIds[0]);
  });
});
