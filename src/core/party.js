import { COMPANION_IDS, TAVERN_MAX } from "../contracts.js";
import { skillKey } from "../contracts.js";
import { skillRate } from "./skills.js";
import { genkiValue } from "./genki.js";

export const COMPANIONS = Object.fromEntries(
  COMPANION_IDS.map((id) => {
    const d = id.slice(-2); // "d1".."d6"
    return [id, { id, name: `なかま${d.slice(1)}`, dungeon: `ccao-f-${d}`, skillKey: skillKey("ccao-f", d) }];
  }),
);

/** Adds every companion whose dungeon boss is cleared (no duplicates). */
export function joinCompanions(save) {
  const joined = Object.values(COMPANIONS)
    .filter((c) => save.clears[c.dungeon]?.boss && !save.party.includes(c.id))
    .map((c) => c.id);
  return joined.length ? { ...save, party: [...save.party, ...joined] } : save;
}

/** 0..100: skill rate scaled by genki (same numbers the player sees). */
export function companionPower(save, id, now) {
  const key = COMPANIONS[id].skillKey;
  return Math.round(skillRate(save, key) * genkiValue(save, key, now));
}

/** Needs 2+ companions in the party; 1..3 unique members. Otherwise `{error}`. */
export function tavernPick(save, ids) {
  if (save.party.length < 2) return { error: "なかまが2人以上いないと酒場は使えません" };
  if (ids.length < 1 || ids.length > TAVERN_MAX || new Set(ids).size !== ids.length) {
    return { error: `なかまは1〜${TAVERN_MAX}人えらんでください` };
  }
  if (!ids.every((id) => save.party.includes(id))) return { error: "まだ仲間になっていません" };
  return { ...save, tavern: [...ids] };
}
