// 遊び要素: combo & special moves, boss phase 2, treasure chests & mimics, monster dex & titles.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createSave } from "../../src/contracts.js";
import { answer, comboAfter, startBattle } from "../../src/core/battle.js";
import { COMBO_FOR_SPECIAL, DAMAGE_TO_ENEMY, DAMAGE_TO_HERO, MIMIC_BITE, MIMIC_GOLD, SPECIAL_DAMAGE } from "../../src/core/balance.js";
import { startRun, nextBattle, advance, finishFloor, phase2Line } from "../../src/flow/dungeon.js";
import { weightsFromMeta } from "../../src/flow/final.js";
import { DEX_KEYS, dexOf, recordDefeat, recordOvercome, overcomeCount, seenCount } from "../../src/core/dex.js";
import { awardTitles, TITLES } from "../../src/core/titles.js";
import { pickSpecial, HERO_SPECIAL } from "../../src/core/specials.js";
import { useItem } from "../../src/core/economy.js";
import { validateSave } from "../../src/store/validate.js";
import { afterAnswer, withVitals } from "../../src/scenes/battleLogic.js";

const load = (f) => JSON.parse(readFileSync(`public/data/${f}`, "utf8"));
const data = { genai: load("genai-lv1.json"), banks: { "ccao-f": load("ccao-f.json"), "ccdv-f": load("ccdv-f.json") }, weights: weightsFromMeta(load("meta.json")) };
const byId = new Map([data.genai, ...Object.values(data.banks)].flat().map((q) => [q.id, q]));
const q = (id, kind = "single") => ({ id, pool: "ccao-f", group: "d1", kind, question: "?", choices: ["a", "b", "c"], answers: kind === "multi" ? [0, 1] : [1], explanation: "", source: null, volatile: false });
const right = (x) => x.answers;
const noCrit = () => 0.99; // hitDamage: no random critical

describe("combo and special move", () => {
  it(`${COMBO_FOR_SPECIAL} correct in a row fire the special; a wrong answer resets the gauge`, () => {
    expect(comboAfter(0, true, false)).toEqual({ combo: 1, special: false });
    expect(comboAfter(COMBO_FOR_SPECIAL - 1, true, false)).toEqual({ combo: 0, special: true });
    expect(comboAfter(2, false, false)).toEqual({ combo: 0, special: false });
  });

  it("the special adds its damage to the hit that completes the combo", () => {
    const s = startBattle({ ...createSave(0), combo: COMBO_FOR_SPECIAL - 1 }, { name: "スライム" }, [q("a"), q("b")]);
    const r = answer(s, right(s.questions[0]), noCrit);
    expect(r.special).toBe(true);
    expect(r.damageDealt).toBe(DAMAGE_TO_ENEMY + SPECIAL_DAMAGE);
    expect(r.state.combo).toBe(0);
  });

  it("a plain chest keeps a full gauge for the next monster", () => {
    const s = startBattle({ ...createSave(0), combo: COMBO_FOR_SPECIAL - 1 }, { name: "たからばこ", chest: true }, [q("a")]);
    const r = answer(s, right(s.questions[0]), noCrit);
    expect(r.special).toBe(false);
    expect(r.state.combo).toBe(COMBO_FOR_SPECIAL);
  });

  it("withVitals carries the combo into the save; a defeat ends it", () => {
    const s = createSave(0);
    expect(withVitals(s, { heroHp: 9, mp: 1, combo: 2 }).combo).toBe(2);
    expect(withVitals(s, { heroHp: 0, mp: 1, combo: 2 }, true).combo).toBe(0);
  });

  it("the special comes from the tavern party, else any companion, else the hero", () => {
    const s = createSave(0);
    expect(pickSpecial(s)).toBe(HERO_SPECIAL);
    expect(pickSpecial({ ...s, party: ["mate-d2"] }).id).toBe("mate-d2");
    expect(pickSpecial({ ...s, party: ["mate-d2", "mate-d4"], tavern: ["mate-d4"] }).id).toBe("mate-d4");
  });
});

describe("treasure chest and mimic", () => {
  const rng = () => 0.37; // chest yes (< 0.6), not a mimic (>= 0.3)
  it("a floor can hide one chest: it is a single-question enemy in the middle of the floor", () => {
    let s = startRun(createSave(0), "ccao-f-d1", "floor", 1, 1, rng, data);
    expect(s.run.chest).toMatchObject({ mimic: false, result: null });
    const chunks = [];
    for (let b; (b = nextBattle(s, data, rng)); ) {
      chunks.push({ n: b.questions.length, chest: !!b.enemy.chest, at: b.chunk[0] });
      for (const x of b.questions) s = advance(s, x, true);
    }
    expect(chunks.reduce((a, c) => a + c.n, 0)).toBe(10);
    const chest = chunks.filter((c) => c.chest);
    expect(chest).toEqual([{ n: 1, chest: true, at: s.run.chest.at }]);
    expect(chest[0].at).toBeGreaterThanOrEqual(3);
    expect(chest[0].at).toBeLessThanOrEqual(7);
    expect(s.items.elixir).toBe(1);
    expect(s.run.chest.result).toBe("open");
  });

  it("boss floors and the practice field have no chest", () => {
    expect(startRun(createSave(0), "ccao-f-d1", "boss", 4, 1, rng, data).run.chest).toBeUndefined();
  });

  it("a beaten mimic also pays gold; a wrong answer leaves the chest locked", () => {
    const s0 = startRun(createSave(0), "ccao-f-d1", "floor", 1, 1, rng, data);
    const at = s0.run.chest.at;
    const there = { ...s0, run: { ...s0.run, idx: at, chest: { ...s0.run.chest, mimic: true } } };
    const won = advance(there, byId.get(there.run.qIds[at]), true);
    expect(won.hero.gold).toBe(MIMIC_GOLD);
    expect(won.items.elixir).toBe(1);
    const lost = advance(there, byId.get(there.run.qIds[at]), false);
    expect(lost.run.chest.result).toBe("locked");
    expect(lost.items.elixir ?? 0).toBe(0);
  });

  it("a plain chest does not hit back; a mimic bites", () => {
    const chest = startBattle(createSave(0), { name: "たからばこ", chest: true }, [q("a")]);
    expect(answer(chest, [0]).damageTaken).toBe(0);
    const mimic = startBattle(createSave(0), { name: "ミミック", chest: true, mimic: true }, [q("a")]);
    expect(answer(mimic, [0]).damageTaken).toBe(MIMIC_BITE);
    expect(answer(startBattle(createSave(0), { name: "スライム" }, [q("a")]), [0]).damageTaken).toBe(DAMAGE_TO_HERO);
  });

  it("the elixir (rare, chest only) heals HP and MP fully", () => {
    const s = { ...createSave(0), hero: { ...createSave(0).hero, hp: 3, mp: 0 }, items: { potion: 0, water: 0, elixir: 1 } };
    const u = useItem(s, "elixir");
    expect(u.hero).toMatchObject({ hp: s.hero.maxHp, mp: s.hero.maxMp });
    expect(u.items.elixir).toBe(0);
  });
});

describe("boss phase 2", () => {
  const rng = () => 0.37;
  it("after half of its total HP the boss changes form and its multi-select questions come first", () => {
    let s = startRun(createSave(0), "ccao-f-d2", "boss", 4, 1, rng, data);
    const n = s.run.qIds.length, half = (n * DAMAGE_TO_ENEMY) / 2;
    expect(nextBattle(s, data, rng).enemy.phase2).toBeUndefined();
    let flippedAt = -1;
    for (let b; !s.run.phase2 && (b = nextBattle(s, data, rng)); ) {
      for (const x of b.questions) {
        s = advance(s, x, true, DAMAGE_TO_ENEMY);
        if (s.run.phase2 && flippedAt < 0) flippedAt = s.run.idx;
      }
    }
    expect(s.run.dmg).toBeGreaterThanOrEqual(half);
    const rest = s.run.qIds.slice(s.run.idx).map((id) => byId.get(id).kind);
    const firstSingle = rest.indexOf("single");
    expect(rest.slice(firstSingle).includes("multi")).toBe(false); // multi first, then singles
    const b = nextBattle(s, data, rng);
    expect(b.enemy.phase2).toBe(true);
    expect(b.enemy.name).toContain("しんのすがた");
    expect(phase2Line("ccao-f-d2")).toBeTruthy();
  });

  it("beating the boss in its true form fills that dex entry", () => {
    let s = startRun(createSave(0), "ccao-f-d2", "boss", 4, 1, rng, data);
    for (let b; (b = nextBattle(s, data, rng)); ) for (const x of b.questions) s = advance(s, x, true, DAMAGE_TO_ENEMY);
    const r = finishFloor(s, 2);
    expect(r.passed).toBe(true);
    expect(dexOf(r.save).monsters["boss-dungeon-2"]).toBe(1);
  });

  it("a weak boss run stays in phase 1", () => {
    let s = startRun(createSave(0), "kingdom", "boss", 4, 1, rng, data);
    for (let b; (b = nextBattle(s, data, rng)); ) for (const x of b.questions) s = advance(s, x, false, 0);
    expect(s.run.phase2).toBe(false);
  });
});

describe("monster dex and titles", () => {
  it("records defeats and questions overcome (once each)", () => {
    let s = recordDefeat(createSave(0), "monster-slime");
    s = recordDefeat(s, "monster-slime");
    s = recordDefeat(s, "not-a-monster");
    expect(dexOf(s).monsters).toEqual({ "monster-slime": 2 });
    expect(seenCount(s)).toBe(1);
    const x = q("q9");
    s = recordOvercome(recordOvercome(s, x), x);
    expect(overcomeCount(s)).toBe(1);
    expect(overcomeCount(s, "ccao-f:d1")).toBe(1);
  });

  it("answering right a question missed before counts as overcome", () => {
    const x = q("q1");
    const missed = afterAnswer(createSave(0), x, [0], 1).save;
    expect(overcomeCount(missed)).toBe(0);
    expect(overcomeCount(afterAnswer(missed, x, [1], 2).save)).toBe(1);
  });

  it("titles are given once and kept", () => {
    const s = recordDefeat(createSave(0), "monster-mimic");
    const a = awardTitles(s);
    expect(a.gained.map((t) => t.id)).toEqual(expect.arrayContaining(["first-win", "mimic"]));
    expect(awardTitles(a.save).gained).toEqual([]);
    expect(awardTitles(createSave(0)).gained).toEqual([]);
  });

  it("field master: 20+ recent answers at 80%+", () => {
    const recent = { "genai:c4": [...Array(16).fill(true), ...Array(4).fill(false)] };
    const got = awardTitles({ ...createSave(0), recent }).gained.map((t) => t.name);
    expect(got).toContain("RAG・エージェントマスター");
    const fewer = { "genai:c4": Array(19).fill(true) };
    expect(awardTitles({ ...createSave(0), recent: fewer }).gained).toEqual([]);
    expect(TITLES.every((t) => t.name && t.desc)).toBe(true);
    expect(new Set(TITLES.map((t) => t.id)).size).toBe(TITLES.length);
  });

  it("every dex entry has art in the manifest", () => {
    const manifest = JSON.parse(readFileSync("assets/manifest.json", "utf8"));
    for (const k of DEX_KEYS) expect(manifest.images[k.replace(/-2$/, "")]).toBeTruthy();
  });
});

describe("save compatibility", () => {
  it("a save made before these features still loads, and new saves validate", () => {
    const old = createSave(0);
    delete old.combo; delete old.dex; delete old.titles; delete old.items.elixir;
    expect(validateSave(old)).toBe(old);
    expect(validateSave(createSave(0))).toBeTruthy();
    // old saves work with the new code: no dex yet, no elixir yet
    expect(dexOf(old)).toEqual({ monsters: {}, overcome: {}, specials: 0 });
    expect(useItem(old, "elixir")).toBe(old);
    expect(awardTitles(recordDefeat(old, "monster-bat")).save.titles).toEqual(["first-win"]);
  });

  it("broken new fields are refused", () => {
    expect(() => validateSave({ ...createSave(0), dex: { monsters: [] } })).toThrow(/dex/);
    expect(() => validateSave({ ...createSave(0), titles: [1] })).toThrow(/titles/);
    expect(() => validateSave({ ...createSave(0), combo: "3" })).toThrow(/combo/);
  });

  it("an old run without the new run fields still advances", () => {
    let s = startRun(createSave(0), "ccao-f-d1", "floor", 1, 1, () => 0.9, data); // 0.9: no chest
    const { dmg, ...oldRun } = s.run;
    s = { ...s, run: oldRun };
    const b = nextBattle(s, data, () => 0.9);
    s = advance(s, b.questions[0], true);
    expect(s.run.idx).toBe(1);
    expect(s.run.dmg).toBe(0);
  });
});
