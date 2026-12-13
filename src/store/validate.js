import { SAVE_VERSION } from "../contracts.js";

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const fail = (m) => { throw new Error(`invalid save: ${m}`); };

/** Throws Error if obj is not a usable Save; returns obj otherwise. @returns {import('../contracts.js').Save} */
export function validateSave(obj) {
  if (!isObj(obj)) fail("not an object");
  if (obj.v !== SAVE_VERSION) fail(`unsupported version ${obj.v}`);
  if (!isObj(obj.hero)) fail("missing hero");
  for (const k of ["level", "exp", "hp", "maxHp", "mp", "maxMp", "gold"]) {
    if (!isNum(obj.hero[k])) fail(`hero.${k}`);
  }
  if (!isObj(obj.items) || !isNum(obj.items.potion) || !isNum(obj.items.water)) fail("items");
  if (obj.weapon !== null && typeof obj.weapon !== "string") fail("weapon");
  for (const k of ["party", "tavern"]) {
    if (!Array.isArray(obj[k]) || !obj[k].every((s) => typeof s === "string")) fail(k);
  }
  for (const k of ["history", "recent", "genki", "clears"]) if (!isObj(obj[k])) fail(k);
  if (obj.run !== null && !isObj(obj.run)) fail("run");
  if (!isObj(obj.settings)) fail("settings");
  if (!isNum(obj.updatedAt)) fail("updatedAt");
  // Added later: optional, so older saves still load; checked when present.
  if (obj.items.elixir !== undefined && !isNum(obj.items.elixir)) fail("items.elixir");
  if (obj.combo !== undefined && !isNum(obj.combo)) fail("combo");
  if (obj.titles !== undefined && !(Array.isArray(obj.titles) && obj.titles.every((s) => typeof s === "string"))) fail("titles");
  if (obj.dex !== undefined) {
    const d = obj.dex;
    if (!isObj(d) || !isObj(d.monsters) || !isObj(d.overcome) || !isNum(d.specials)) fail("dex");
  }
  if (obj.diary !== undefined) {
    const d = obj.diary;
    if (!isObj(d) || !isObj(d.log) || !Object.values(d.log).every(isNum) || !isNum(d.best)) fail("diary");
  }
  return obj;
}
