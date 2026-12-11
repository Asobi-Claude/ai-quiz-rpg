import { FLOOR_BONUS_EXP } from "../core/balance.js";
import { pickQuestions } from "../core/picker.js";
import { gainExp } from "../core/progress.js";
import { rewardFor } from "../core/economy.js";
import { joinCompanions, COMPANIONS } from "../core/party.js";
import { BOSS_FLOOR, floorPassed, floorQuestionCount, poolOf } from "../core/world.js";
import { finalQuestions } from "./final.js";

/** Free-practice field ("修行の野"): questions from the tavern party's domains. No clears, no rewards. */
export const FIELD = "field";
const SPLIT = [3, 2, 3, 2, 1, 3, 2]; // questions per enemy, cycled (all within 1..3)
const NORMAL = [["スライム", "monster-slime"], ["コウモリ", "monster-bat"], ["ゴースト", "monster-ghost"], ["クモ", "monster-spider"], ["ネズミ", "monster-rat"], ["カニ", "monster-crab"]];
const STRONG = [["サイクロプス", "monster-cyclops"], ["ミミック", "monster-mimic"]];
const BOSS = { kingdom: ["王国のボス", "boss-kingdom"], "ccao-f-final": ["最終ボス", "boss-final"], "ccdv-f-final": ["CCDV-F 最終ボス", "boss-final"] };

export const kindOf = (locationId, floor) =>
  locationId.endsWith("-final") ? "final" : locationId === FIELD ? "field" : floor >= BOSS_FLOOR ? "boss" : "floor";

// No new art for CCDV-F: reuse the CCAO-F backgrounds (d7/d8 wrap to d1/d2) and tell dungeons apart by a color tint.
const CCDV_TINT = { d1: 0x9fc4ff, d2: 0xffb0c8, d3: 0xb8ffb0, d4: 0xffe08a, d5: 0xd0a8ff, d6: 0x8affea, d7: 0xffa070, d8: 0xc0c0ff, final: 0xff8080 };
/** Background texture and tint (or null) for a location. */
export function lookFor(locationId) {
  if (poolOf(locationId) !== "ccdv-f") return { bg: `bg-${locationId}`, tint: null };
  const part = locationId.split("ccdv-f-")[1]; // "d3" or "final"
  const bg = part === "final" ? "bg-ccao-f-final" : `bg-ccao-f-d${((Number(part.slice(1)) - 1) % 6) + 1}`;
  return { bg, tint: CCDV_TINT[part] };
}

/** data = { genai: Question[], banks: {"ccao-f": Question[], ...}, weights: {"ccao-f": {d1:..}, ...} } */
function pickFor(save, locationId, kind, floor, data, now, rng) {
  const n = locationId === FIELD ? 10 : floorQuestionCount(locationId, floor);
  const pool = poolOf(locationId);
  if (kind === "final") return finalQuestions(save, data.banks[pool], data.weights[pool], n, rng, now);
  let bank;
  if (locationId === "kingdom") bank = data.genai;
  else if (locationId === FIELD) { // companions are CCAO-F only
    const groups = save.tavern.map((id) => COMPANIONS[id].skillKey.split(":")[1]);
    bank = data.banks["ccao-f"].filter((q) => groups.includes(q.group));
  } else bank = (data.banks[pool] ?? []).filter((q) => q.group === locationId.split("-").pop());
  if (!bank.length) throw new Error("この場所の問題データがありません");
  if (kind !== "boss") return pickQuestions(bank, save, n, rng, now);
  const multi = bank.filter((q) => q.kind === "multi");
  const m = pickQuestions(multi, save, Math.min(multi.length, Math.ceil(n / 2)), rng, now); // at least half, when available
  const rest = bank.filter((q) => !m.includes(q));
  return [...m, ...pickQuestions(rest.length ? rest : bank, save, n - m.length, rng, now)]
    .sort(() => rng() - 0.5);
}

export function startRun(save, locationId, kind, floor, now, rng, data) {
  const qs = pickFor(save, locationId, kind, floor, data, now, rng);
  return { ...save, updatedAt: now, run: { locationId, floor, qIds: qs.map((q) => q.id), idx: 0, correct: 0, enemyHp: 0, heroHp: save.hero.hp } };
}

/** [start, end) of the enemy chunk that contains idx. */
function chunkAt(idx, total) {
  for (let s = 0, i = 0; s < total; i++) {
    const e = Math.min(total, s + SPLIT[i % SPLIT.length]);
    if (idx < e) return [s, e];
    s = e;
  }
  return [total, total];
}

const byId = (data) => new Map([data.genai, ...Object.values(data.banks)].flat().map((q) => [q.id, q]));

/** True when the run's questions can all be found (data may have changed since it was saved). */
export const canResume = (save, data) => {
  const m = byId(data);
  return !!save.run && save.run.qIds.every((id) => m.has(id));
};

/** Next enemy of the run (resumes mid-enemy with the rest of its questions), or null when the run is over. */
export function nextBattle(save, data, rng) {
  const r = save.run;
  if (!r || r.idx >= r.qIds.length) return null;
  const [s, e] = chunkAt(r.idx, r.qIds.length);
  const m = byId(data);
  const questions = r.qIds.slice(r.idx, e).map((id) => m.get(id));
  const kind = kindOf(r.locationId, r.floor);
  const isBoss = kind === "boss" || kind === "final";
  const pool = questions.some((q) => q.kind === "multi") ? STRONG : NORMAL;
  const [name, sprite] = isBoss ? (BOSS[r.locationId] ?? ["ダンジョンのボス", "boss-dungeon"]) : pool[Math.floor(rng() * pool.length)];
  return { enemy: { name, sprite, tint: lookFor(r.locationId).tint }, questions, chunk: [s, e] };
}

/** Battle's onAnswered hook: advance idx once per run question (retried questions don't count twice). */
export function advance(save, q, correct) {
  const r = save.run;
  if (!r || r.qIds[r.idx] !== q.id) return save;
  const [, e] = chunkAt(r.idx, r.qIds.length);
  return { ...save, run: { ...r, idx: Math.min(e, r.idx + 1), correct: r.correct + (correct ? 1 : 0), heroHp: save.hero.hp } };
}

/** Run over (all questions answered): pay out, record the clear, add companions after a boss. */
export function finishFloor(save, now) {
  const { locationId, floor, qIds, correct } = save.run;
  const kind = kindOf(locationId, floor);
  const rate = correct / qIds.length;
  const passed = floorPassed(correct, qIds.length);
  let next = { ...save, run: null, updatedAt: now };
  if (kind === "field") return { save: next, passed, rewards: { gold: 0, items: {}, exp: 0, joined: [] } };
  const exp = Math.round(FLOOR_BONUS_EXP * rate);
  next = gainExp(next, exp);
  const { gold, items } = rewardFor(rate, kind);
  next = {
    ...next,
    hero: { ...next.hero, gold: next.hero.gold + gold },
    items: Object.fromEntries(Object.entries(next.items).map(([k, v]) => [k, v + (items[k] ?? 0)])),
  };
  const c = next.clears[locationId] ?? { floors: 0, boss: false, bestRate: [] };
  const isBoss = kind !== "floor";
  next.clears = {
    ...next.clears,
    [locationId]: {
      floors: passed ? (isBoss ? 3 : Math.max(c.floors, floor)) : c.floors,
      boss: c.boss || (passed && isBoss),
      bestRate: [...c.bestRate, rate].slice(-10),
    },
  };
  const before = next.party;
  next = joinCompanions(next);
  return { save: next, passed, rewards: { gold, items, exp, joined: next.party.filter((id) => !before.includes(id)) } };
}
