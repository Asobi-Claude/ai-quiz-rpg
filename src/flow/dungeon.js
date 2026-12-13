import { BOSS_PHASE2_AT, CHEST_CHANCE, DAMAGE_TO_ENEMY, ELIXIR_PER_CHEST, FLOOR_BONUS_EXP, MIMIC_CHANCE, MIMIC_GOLD, REVIEW_QUESTIONS, REVIVED_TINT } from "../core/balance.js";
import { recordDefeat } from "../core/dex.js";
import { pickQuestions } from "../core/picker.js";
import { dueQuestions, isDue } from "../core/review.js";
import { gainExp } from "../core/progress.js";
import { rewardFor } from "../core/economy.js";
import { joinCompanions, COMPANIONS } from "../core/party.js";
import { BOSS_FLOOR, examUnlocked, floorPassed, floorQuestionCount, poolOf } from "../core/world.js";
import { EXAMS } from "../contracts.js";
import { finalQuestions } from "./final.js";

/** Free-practice field ("修行の野"): questions from the tavern party's domains. No clears, no rewards. */
export const FIELD = "field";
/** Review run ("ふくしゅう"): questions whose review date has come, from every unlocked exam. No clears, no rewards. */
export const REVIEW = "review";
const SPLIT = [3, 2, 3, 2, 1, 3, 2]; // questions per enemy, cycled (all within 1..3)
const NORMAL = [["スライム", "monster-slime"], ["コウモリ", "monster-bat"], ["ゴースト", "monster-ghost"], ["クモ", "monster-spider"], ["ネズミ", "monster-rat"], ["カニ", "monster-crab"]];
const STRONG = [["サイクロプス", "monster-cyclops"], ["ミミック", "monster-mimic"]];
const BOSS = { kingdom: ["王国のボス", "boss-kingdom"], "ccao-f-final": ["最終ボス", "boss-final"], "ccdv-f-final": ["CCDV-F 最終ボス", "boss-final"] };

export const kindOf = (locationId, floor) =>
  locationId.endsWith("-final") ? "final" : locationId === FIELD ? "field" : locationId === REVIEW ? "review" : floor >= BOSS_FLOOR ? "boss" : "floor";

// No new art for CCDV-F: reuse the CCAO-F backgrounds (d7/d8 wrap to d1/d2) and tell dungeons apart by a color tint.
const CCDV_TINT = { d1: 0x9fc4ff, d2: 0xffb0c8, d3: 0xb8ffb0, d4: 0xffe08a, d5: 0xd0a8ff, d6: 0x8affea, d7: 0xffa070, d8: 0xc0c0ff, final: 0xff8080 };
/** Background texture and tint (or null) for a location. */
export function lookFor(locationId) {
  if (locationId === REVIEW) return { bg: "bg-field", tint: 0x8c7cc8 }; // the field at dusk
  if (poolOf(locationId) !== "ccdv-f") return { bg: `bg-${locationId}`, tint: null };
  const part = locationId.split("ccdv-f-")[1]; // "d3" or "final"
  const bg = part === "final" ? "bg-ccao-f-final" : `bg-ccao-f-d${((Number(part.slice(1)) - 1) % 6) + 1}`;
  return { bg, tint: CCDV_TINT[part] };
}

/** data = { genai: Question[], banks: {"ccao-f": Question[], ...}, weights: {"ccao-f": {d1:..}, ...} } */
function pickFor(save, locationId, kind, floor, data, now, rng) {
  if (kind === "review") {
    const due = dueQuestions(reviewBank(save, data), save, now).slice(0, REVIEW_QUESTIONS);
    if (!due.length) throw new Error("いまは ふくしゅうする もんだいが ありません");
    return due;
  }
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

/** Every question the player can meet now: the kingdom's, plus each unlocked exam's. */
export const reviewBank = (save, data) => [data.genai ?? [], ...EXAMS.filter((e) => examUnlocked(save, e.id)).map((e) => data.banks[e.id] ?? [])].flat();

/** How many questions are due for review now (the "よみがえった魔物" count on the quest screen). */
export const dueCount = (save, data, now) => reviewBank(save, data).filter((q) => isDue(save.history[q.id], now)).length;

/** Boss phase-2 lines, shown when the boss changes form. */
export const PHASE2_LINES = {
  kingdom: "ふふふ… ここからが ほんきだ!",
  final: "わが しんの ちから… みせてやろう!",
  boss: "まだ おわらんぞ! ふくすうの こたえを みぬいてみよ!",
};
export const phase2Line = (locationId) => PHASE2_LINES[locationId === "kingdom" ? "kingdom" : locationId.endsWith("-final") ? "final" : "boss"];

/** Normal floors may hide one treasure chest (maybe a mimic) around the middle; it takes one of the floor's questions. */
function rollChest(kind, n, rng) {
  if (kind !== "floor" || n < 4 || rng() >= CHEST_CHANCE) return null;
  const at = Math.floor(n * 0.4) + Math.floor(rng() * Math.max(1, Math.floor(n * 0.3)));
  return { at: Math.min(n - 2, at), mimic: rng() < MIMIC_CHANCE, result: null };
}

export function startRun(save, locationId, kind, floor, now, rng, data) {
  const qs = pickFor(save, locationId, kind, floor, data, now, rng);
  const run = { locationId, floor, qIds: qs.map((q) => q.id), idx: 0, correct: 0, enemyHp: 0, heroHp: save.hero.hp, dmg: 0 };
  if (kind === "boss" || kind === "final") Object.assign(run, { phase2: false, multi: qs.filter((q) => q.kind === "multi").map((q) => q.id) });
  const chest = rollChest(kind, qs.length, rng);
  if (chest) run.chest = chest;
  const revived = qs.filter((q) => isDue(save.history[q.id], now)).map((q) => q.id); // questions coming back for review
  if (revived.length) run.revived = [...new Set(revived)];
  return { ...save, updatedAt: now, combo: 0, run };
}

/** [start, end) of the enemy chunk that contains idx. The chest question (index `cut`) is a chunk of its own. */
function chunkAt(idx, total, cut = -1) {
  for (let s = 0, i = 0; s < total; i++) {
    let e = Math.min(total, s + SPLIT[i % SPLIT.length]);
    if (cut >= s && cut < e) e = cut > s ? cut : cut + 1;
    if (idx < e) return [s, e];
    s = e;
  }
  return [total, total];
}
const chunkOf = (r) => chunkAt(r.idx, r.qIds.length, r.chest ? r.chest.at : -1);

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
  const [s, e] = chunkOf(r);
  const m = byId(data);
  const questions = r.qIds.slice(r.idx, e).map((id) => m.get(id));
  const kind = kindOf(r.locationId, r.floor);
  const isBoss = kind === "boss" || kind === "final";
  const tint = lookFor(r.locationId).tint;
  if (r.chest && s === r.chest.at && r.chest.result === null) { // treasure chest (or a mimic in disguise)
    const { mimic } = r.chest;
    return { enemy: { name: mimic ? "ミミック" : "たからばこ", sprite: "chest-closed", chest: true, mimic, dexKey: mimic ? "monster-mimic" : null }, questions, chunk: [s, e] };
  }
  if (isBoss) {
    const [name, sprite] = bossOf(r.locationId);
    return { enemy: r.phase2 ? { name: `${name}・しんのすがた`, sprite, tint, phase2: true } : { name, sprite, tint }, questions, chunk: [s, e] };
  }
  const pool = questions.some((q) => q.kind === "multi") ? STRONG : NORMAL;
  const [name, sprite] = pool[Math.floor(rng() * pool.length)];
  if (questions.some((q) => r.revived?.includes(q.id))) { // a monster beaten before, back for its review day
    return { enemy: { name: `よみがえった${name}`, sprite, tint: REVIVED_TINT, revived: true, dexKey: sprite }, questions, chunk: [s, e] };
  }
  return { enemy: { name, sprite, tint, dexKey: sprite }, questions, chunk: [s, e] };
}

const bossOf = (locationId) => BOSS[locationId] ?? ["ダンジョンのボス", "boss-dungeon"];

/**
 * Battle's onAnswered hook: advance idx once per run question (retried questions don't count twice).
 * Also: the boss turns into phase 2 once it has taken BOSS_PHASE2_AT of its total HP (questions x hit),
 * and from the next enemy on its multi-select questions come first; the chest pays out when opened.
 */
export function advance(save, q, correct, damage = 0) {
  const r = save.run;
  if (!r || r.qIds[r.idx] !== q.id) return save;
  const [, e] = chunkOf(r);
  let next = { ...r, idx: Math.min(e, r.idx + 1), correct: r.correct + (correct ? 1 : 0), heroHp: save.hero.hp, dmg: (r.dmg ?? 0) + damage };
  let out = save;
  if (r.phase2 === false && next.dmg >= r.qIds.length * DAMAGE_TO_ENEMY * BOSS_PHASE2_AT) {
    const multi = new Set(r.multi ?? []), rest = r.qIds.slice(e);
    next = { ...next, phase2: true, qIds: [...r.qIds.slice(0, e), ...rest.filter((id) => multi.has(id)), ...rest.filter((id) => !multi.has(id))] };
  }
  if (r.chest && r.chest.result === null && r.idx === r.chest.at) {
    next = { ...next, chest: { ...r.chest, result: correct ? "open" : "locked" } };
    if (correct) {
      out = {
        ...out,
        items: { ...out.items, elixir: (out.items.elixir ?? 0) + ELIXIR_PER_CHEST },
        hero: r.chest.mimic ? { ...out.hero, gold: out.hero.gold + MIMIC_GOLD } : out.hero,
      };
    }
  }
  return { ...out, run: next };
}

/** Run over (all questions answered): pay out, record the clear, add companions after a boss. */
export function finishFloor(save, now) {
  const { locationId, floor, qIds, correct } = save.run;
  const kind = kindOf(locationId, floor);
  const rate = correct / qIds.length;
  const passed = floorPassed(correct, qIds.length);
  let next = { ...save, run: null, updatedAt: now };
  if (kind === "field" || kind === "review") return { save: next, passed, rewards: { gold: 0, items: {}, exp: 0, joined: [] } };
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
  if (passed && isBoss) next = recordDefeat(next, `${bossOf(locationId)[1]}${save.run.phase2 ? "-2" : ""}`);
  const before = next.party;
  next = joinCompanions(next);
  return { save: next, passed, rewards: { gold, items, exp, joined: next.party.filter((id) => !before.includes(id)) } };
}
