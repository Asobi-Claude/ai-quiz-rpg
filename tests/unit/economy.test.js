import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";
import { ITEMS, buy, useItem, rewardFor } from "../../src/core/economy.js";

const rich = (gold) => { const s = createSave(0); return { ...s, hero: { ...s.hero, gold } }; };

describe("economy", () => {
  it("buy fails with error when gold is short; succeeds and deducts gold", () => {
    expect(buy(rich(ITEMS.potion.price - 1), "potion").error).toBeTruthy();
    const s = buy(rich(100), "potion");
    expect(s.hero.gold).toBe(100 - ITEMS.potion.price);
    expect(s.items.potion).toBe(1);
  });
  it("buy rejects unknown item", () => {
    expect(buy(rich(999), "nope").error).toBeTruthy();
  });
  it("potion restores HP up to maxHp", () => {
    const s = createSave(0);
    const hurt = { ...s, hero: { ...s.hero, hp: s.hero.maxHp - 1 }, items: { potion: 1, water: 0 } };
    const r = useItem(hurt, "potion");
    expect(r.hero.hp).toBe(r.hero.maxHp);
    expect(r.items.potion).toBe(0);
    expect(useItem(r, "potion")).toBe(r); // none left
  });
  it("water restores MP up to maxMp", () => {
    const s = createSave(0);
    const r = useItem({ ...s, hero: { ...s.hero, mp: 0 }, items: { potion: 0, water: 1 } }, "water");
    expect(r.hero.mp).toBeGreaterThan(0);
    expect(r.hero.mp).toBeLessThanOrEqual(r.hero.maxMp);
  });
  it("rewardFor keeps part of gold on failure, items only when passing", () => {
    const low = rewardFor(0.5, "boss");
    expect(low.gold).toBeGreaterThan(0);
    expect(low.items).toEqual({});
    expect(Object.keys(rewardFor(0.9, "boss").items).length).toBeGreaterThan(0);
  });
});
