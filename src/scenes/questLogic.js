// Pure helpers for the "きょうのクエスト" screen (kept out of the Phaser scene so they can be tested).
import { LOCATION_IDS, EXAMS } from "../contracts.js";
import { BOSS_FLOOR, LOCATIONS, isUnlocked } from "../core/world.js";
import { FIELD, REVIEW } from "../flow/dungeon.js";

const WEEK_MARKS = { done: "●", charm: "◎", miss: "・", today: "○", future: " " };
export const WEEKDAYS = ["月", "火", "水", "木", "金", "土", "日"];
export const weekMarks = (view) => view.map((v) => WEEK_MARKS[v]);

const placeName = (id) => (id === FIELD ? "修行の野" : id === REVIEW ? "ふくしゅう" : LOCATIONS[id]?.name ?? id);
const floorName = (id, floor) => (id === FIELD || id === REVIEW || id.endsWith("-final") ? "" : floor >= BOSS_FLOOR ? " ボス" : ` ${floor}かいそう`);

/**
 * The one place to go next: the unfinished run if there is one; otherwise the first unlocked place
 * whose boss is not beaten yet, at its next floor (or its boss). null when everything is cleared.
 * @returns {null|{locationId:string, floor:number, label:string, resume:boolean}}
 */
export function recommend(save) {
  const r = save.run;
  if (r) return { locationId: r.locationId, floor: r.floor, label: `つづきから: ${placeName(r.locationId)}${floorName(r.locationId, r.floor)}`, resume: true };
  const order = ["kingdom", ...EXAMS.flatMap((e) => LOCATION_IDS.filter((id) => id.startsWith(`${e.id}-`)))];
  for (const id of order) {
    if (!isUnlocked(save, id) || save.clears[id]?.boss) continue;
    const floors = LOCATIONS[id].floors, done = save.clears[id]?.floors ?? 0;
    const floor = floors === 0 || done >= floors ? BOSS_FLOOR : done + 1;
    return { locationId: id, floor, label: `${placeName(id)}${floorName(id, floor)}`, resume: false };
  }
  return null;
}
