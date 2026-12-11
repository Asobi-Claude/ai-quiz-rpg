import { FLOOR_QUESTIONS, BOSS_QUESTIONS, PASS_RATE } from "./balance.js";
import { EXAMS, LOCATION_IDS } from "../contracts.js";

/** Floors 1..3 are normal; floor 4 is the boss. */
export const BOSS_FLOOR = 4;

/** "ccdv-f-d3" -> "ccdv-f"; "kingdom" -> "genai". */
export const poolOf = (id) => (id === "kingdom" ? "genai" : id.replace(/-(d\d+|final)$/, ""));
const code = (pool) => EXAMS.find((e) => e.id === pool)?.code;

export const LOCATIONS = Object.fromEntries(
  LOCATION_IDS.map((id) => [id, {
    id,
    pool: poolOf(id),
    floors: id.endsWith("final") ? 0 : 3, // final: boss only
    name: id === "kingdom" ? "王国" : id.endsWith("final") ? `${code(poolOf(id))} 最終ボス` : `${code(poolOf(id))} ダンジョン${id.split("-d")[1]}`,
  }]),
);

/** Dungeon ids of one exam, e.g. dungeonsOf("ccao-f") -> ["ccao-f-d1", ...]. */
export const dungeonsOf = (pool) => LOCATION_IDS.filter((id) => poolOf(id) === pool && !id.endsWith("final"));

/** Kingdom boss opens the first exam; each exam's final boss opens the next exam; a final needs all its dungeons. */
export function examUnlocked(save, pool) {
  const i = EXAMS.findIndex((e) => e.id === pool);
  if (i < 0) return false;
  return i === 0 ? save.clears.kingdom?.boss === true : save.clears[`${EXAMS[i - 1].id}-final`]?.boss === true;
}

export function isUnlocked(save, locationId) {
  if (locationId === "kingdom") return true;
  if (!LOCATION_IDS.includes(locationId)) return false;
  const pool = poolOf(locationId);
  if (!examUnlocked(save, pool)) return false;
  return !locationId.endsWith("final") || dungeonsOf(pool).every((id) => save.clears[id]?.boss === true);
}

export function floorQuestionCount(locationId, floor) {
  return floor >= BOSS_FLOOR || locationId.endsWith("-final") ? BOSS_QUESTIONS : FLOOR_QUESTIONS;
}

export const floorPassed = (correct, total) => total > 0 && correct / total >= PASS_RATE;
