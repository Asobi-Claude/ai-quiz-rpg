import { FLOOR_QUESTIONS, BOSS_QUESTIONS, PASS_RATE } from "./balance.js";
import { LOCATION_IDS } from "../contracts.js";

/** Floors 1..3 are normal; floor 4 is the boss. */
export const BOSS_FLOOR = 4;
const DUNGEONS = LOCATION_IDS.filter((id) => /-d\d$/.test(id));

export const LOCATIONS = Object.fromEntries(
  LOCATION_IDS.map((id) => [id, {
    id,
    pool: id === "kingdom" ? "genai" : "ccao-f",
    floors: id.endsWith("final") ? 0 : 3, // final: boss only
    name: id === "kingdom" ? "王国" : id.endsWith("final") ? "CCAO-F 最終ボス" : `CCAO-F ダンジョン${id.slice(-1)}`,
  }]),
);

export function isUnlocked(save, locationId) {
  if (locationId === "kingdom") return true;
  if (locationId === "ccao-f-final") return DUNGEONS.every((id) => save.clears[id]?.boss === true);
  if (DUNGEONS.includes(locationId)) return save.clears.kingdom?.boss === true;
  return false;
}

export function floorQuestionCount(locationId, floor) {
  return floor >= BOSS_FLOOR || locationId === "ccao-f-final" ? BOSS_QUESTIONS : FLOOR_QUESTIONS;
}

export const floorPassed = (correct, total) => total > 0 && correct / total >= PASS_RATE;
