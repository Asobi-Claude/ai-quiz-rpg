import { PRICES, POTION_HEAL, WATER_MP } from "./balance.js";

/** Rare items: not sold in the shop, only found in treasure chests. */
export const RARE_ITEMS = {
  elixir: { name: "エリクサー", desc: "HPと MPを ぜんぶ かいふくする" },
};

export const ITEMS = {
  potion: { name: "ポーション", price: PRICES.potion },
  water: { name: "まほうの水", price: PRICES.water },
};

// Placeholder reward numbers (tune in T12; kept here because balance.js is T0's file).
const BASE_GOLD = { floor: 20, boss: 60, final: 150 };
const ITEM_REWARD = { boss: { potion: 1 }, final: { potion: 2, water: 1 } };
const REWARD_MIN_RATE = 0.7;

export function buy(save, itemId) {
  const item = ITEMS[itemId];
  if (!item) return { error: "そんなアイテムはありません" };
  if (save.hero.gold < item.price) return { error: "おかねがたりません" };
  return {
    ...save,
    hero: { ...save.hero, gold: save.hero.gold - item.price },
    items: { ...save.items, [itemId]: save.items[itemId] + 1 },
  };
}

/** No stock (or unknown item) returns the save unchanged. */
export function useItem(save, itemId) {
  if (!(save.items[itemId] > 0)) return save;
  const hero = { ...save.hero };
  if (itemId === "potion") hero.hp = Math.min(hero.maxHp, hero.hp + POTION_HEAL);
  else if (itemId === "water") hero.mp = Math.min(hero.maxMp, hero.mp + WATER_MP);
  else if (itemId === "elixir") Object.assign(hero, { hp: hero.maxHp, mp: hero.maxMp });
  else return save;
  return { ...save, hero, items: { ...save.items, [itemId]: save.items[itemId] - 1 } };
}

/** Failing a floor still pays part of the gold (rate-scaled); items only at 70%+. */
export function rewardFor(rate, floorKind) {
  const gold = Math.round(BASE_GOLD[floorKind] * Math.max(0, Math.min(1, rate)));
  const items = rate >= REWARD_MIN_RATE ? { ...(ITEM_REWARD[floorKind] ?? {}) } : {};
  return { gold, items };
}
