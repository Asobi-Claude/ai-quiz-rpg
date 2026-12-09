import { RECENT_MAX, skillKey } from "../contracts.js";
import { EXP_TO_LEVEL } from "./balance.js";
import { recordGenki } from "./genki.js";

export function applyAnswer(save, q, correct, now) {
  const key = skillKey(q.pool, q.group);
  const h = save.history[q.id] ?? { seen: 0, wrong: 0, lastAt: 0, lastCorrect: true };
  const next = {
    ...save,
    history: {
      ...save.history,
      [q.id]: { seen: h.seen + 1, wrong: h.wrong + (correct ? 0 : 1), lastAt: now, lastCorrect: correct },
    },
    recent: { ...save.recent, [key]: [...(save.recent[key] ?? []), correct].slice(-RECENT_MAX) },
    updatedAt: now,
  };
  return recordGenki(next, key, now);
}

export function gainExp(save, amount) {
  let { level, exp } = save.hero;
  exp += amount;
  while (exp >= EXP_TO_LEVEL(level)) exp -= EXP_TO_LEVEL(level++);
  return { ...save, hero: { ...save.hero, level, exp } };
}

/** @param {number[]} selected @returns {boolean} exact set match, no partial credit */
export function isCorrect(q, selected) {
  const a = new Set(q.answers), s = new Set(selected);
  return a.size === s.size && [...a].every((i) => s.has(i));
}
