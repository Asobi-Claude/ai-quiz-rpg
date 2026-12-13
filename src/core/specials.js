// Companion special moves (必殺技), fired by a full combo gauge. Names only: the damage is SPECIAL_DAMAGE.
import { COMPANIONS } from "./party.js";

export const SPECIAL_MOVES = {
  "mate-d1": "プロンプト・スラッシュ",
  "mate-d2": "クオリティ・ジャッジ",
  "mate-d3": "コンテキスト・バースト",
  "mate-d4": "ワークフロー・チェイン",
  "mate-d5": "ナレッジ・ストーム",
  "mate-d6": "ガーディアン・ブレイク",
};
export const HERO_SPECIAL = { id: null, name: "ゆうしゃ", move: "ブレイブ・スラッシュ", face: "hero" };

/** Who fires the special: someone from the tavern party, else any companion, else the hero alone. */
export function pickSpecial(save, rng = Math.random) {
  const pool = (save.tavern?.length ? save.tavern : save.party ?? []).filter((id) => COMPANIONS[id]);
  if (!pool.length) return HERO_SPECIAL;
  const id = pool[Math.floor(rng() * pool.length)];
  return { id, name: COMPANIONS[id].name, move: SPECIAL_MOVES[id] ?? "ひっさつわざ", face: `${id}-face` };
}
