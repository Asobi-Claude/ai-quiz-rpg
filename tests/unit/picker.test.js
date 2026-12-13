import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";
import { pickQuestions, pickWeighted } from "../../src/core/picker.js";

const q = (id, group = "d1") => ({ id, pool: "ccao-f", group });
const rng = () => 0.5;
const save = (history) => ({ ...createSave(0), history });
const H = (lastAt, lastCorrect) => ({ seen: 1, wrong: lastCorrect ? 0 : 1, lastAt, lastCorrect });

describe("picker", () => {
  it("due reviews first, then unseen, then the rest by review date", () => {
    const bank = [q("old"), q("new"), q("wrong"), q("older")];
    const s = save({ old: H(5, true), older: H(1, true), wrong: H(9, false) }); // old entries: a miss is due now, a correct one a day later
    expect(pickQuestions(bank, s, 4, rng, 10).map((x) => x.id)).toEqual(["wrong", "new", "older", "old"]);
  });
  it("due reviews take at most half of a floor, so new questions keep coming", () => {
    const bank = [q("a"), q("b"), q("c"), q("n1"), q("n2")];
    const s = save({ a: { ...H(1, true), due: 3 }, b: { ...H(1, true), due: 2 }, c: { ...H(1, true), due: 4 } });
    const got = pickQuestions(bank, s, 4, rng, 10).map((x) => x.id);
    expect(got.slice(0, 2)).toEqual(["b", "a"]); // longest waiting first
    expect(new Set(got.slice(2))).toEqual(new Set(["n1", "n2"]));
  });
  it("bank smaller than n repeats questions to fill n", () => {
    expect(pickQuestions([q("a"), q("b")], save({}), 5, rng, 0)).toHaveLength(5);
  });
  it("all solved still fills n", () => {
    const s = save({ a: H(1, true), b: H(2, true) });
    expect(pickQuestions([q("a"), q("b")], s, 10, rng, 0)).toHaveLength(10);
  });
  it("empty bank returns []", () => {
    expect(pickQuestions([], save({}), 3, rng, 0)).toEqual([]);
  });
});

describe("pickWeighted", () => {
  it("counts follow weights over 15", () => {
    const w = { d1: 15, d2: 20, d3: 15, d4: 18, d5: 15, d6: 17 };
    const banks = Object.fromEntries(Object.keys(w).map((g) => [g, [1, 2, 3, 4, 5].map((i) => q(`${g}-${i}`, g))]));
    const out = pickWeighted(banks, w, save({}), 15, rng, 0);
    expect(out).toHaveLength(15);
    const c = (g) => out.filter((x) => x.group === g).length;
    expect(["d1", "d2", "d3", "d4", "d5", "d6"].map(c)).toEqual([2, 3, 2, 3, 2, 3]);
  });
});
