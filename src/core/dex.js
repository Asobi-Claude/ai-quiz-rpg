// モンスター図鑑: defeated monsters, questions overcome (right after a past miss), special moves used.
import { skillKey } from "../contracts.js";

/** Every dex entry, in display order. `sprite` is the texture key; phase-2 bosses reuse their sprite with a tint. */
export const DEX = [
  { key: "monster-slime", name: "スライム", sprite: "monster-slime" },
  { key: "monster-bat", name: "コウモリ", sprite: "monster-bat" },
  { key: "monster-ghost", name: "ゴースト", sprite: "monster-ghost" },
  { key: "monster-spider", name: "クモ", sprite: "monster-spider" },
  { key: "monster-rat", name: "ネズミ", sprite: "monster-rat" },
  { key: "monster-crab", name: "カニ", sprite: "monster-crab" },
  { key: "monster-cyclops", name: "サイクロプス", sprite: "monster-cyclops" },
  { key: "monster-mimic", name: "ミミック", sprite: "monster-mimic" },
  { key: "boss-kingdom", name: "王国のボス", sprite: "boss-kingdom" },
  { key: "boss-kingdom-2", name: "王国のボス・しんのすがた", sprite: "boss-kingdom", phase2: true },
  { key: "boss-dungeon", name: "ダンジョンのボス", sprite: "boss-dungeon" },
  { key: "boss-dungeon-2", name: "ダンジョンのボス・しんのすがた", sprite: "boss-dungeon", phase2: true },
  { key: "boss-final", name: "最終ボス", sprite: "boss-final" },
  { key: "boss-final-2", name: "最終ボス・しんのすがた", sprite: "boss-final", phase2: true },
];
export const DEX_KEYS = DEX.map((d) => d.key);

/** The dex of a save; older saves have none yet. */
export const dexOf = (save) => ({ monsters: {}, overcome: {}, specials: 0, ...(save.dex ?? {}) });

export function recordDefeat(save, key) {
  if (!DEX_KEYS.includes(key)) return save;
  const d = dexOf(save);
  return { ...save, dex: { ...d, monsters: { ...d.monsters, [key]: (d.monsters[key] ?? 0) + 1 } } };
}

/** A question missed before and answered right now joins its field's "overcome" list (once). */
export function recordOvercome(save, q) {
  const d = dexOf(save), key = skillKey(q.pool, q.group), ids = d.overcome[key] ?? [];
  if (ids.includes(q.id)) return save;
  return { ...save, dex: { ...d, overcome: { ...d.overcome, [key]: [...ids, q.id] } } };
}

export function recordSpecial(save) {
  const d = dexOf(save);
  return { ...save, dex: { ...d, specials: d.specials + 1 } };
}

export const totalDefeats = (save) => Object.values(dexOf(save).monsters).reduce((a, b) => a + b, 0);
export const seenCount = (save) => DEX_KEYS.filter((k) => dexOf(save).monsters[k] > 0).length;
export const overcomeCount = (save, key) =>
  key ? (dexOf(save).overcome[key] ?? []).length : Object.values(dexOf(save).overcome).reduce((a, ids) => a + ids.length, 0);
