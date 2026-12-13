import { RECENT_MAX, skillKey } from "../contracts.js";
import { EXP_TO_LEVEL, HERO_BASE_HP, HERO_BASE_MP, HP_PER_LEVEL, MP_EVERY_LEVELS } from "./balance.js";
import { recordGenki } from "./genki.js";
import { schedule } from "./review.js";
import { recordDiary } from "./diary.js";

export function applyAnswer(save, q, correct, now) {
  const key = skillKey(q.pool, q.group);
  const h = save.history[q.id] ?? { seen: 0, wrong: 0, lastAt: 0, lastCorrect: true };
  const next = {
    ...save,
    history: {
      ...save.history,
      [q.id]: { seen: h.seen + 1, wrong: h.wrong + (correct ? 0 : 1), lastAt: now, lastCorrect: correct, ...schedule(h, correct, now) },
    },
    recent: { ...save.recent, [key]: [...(save.recent[key] ?? []), correct].slice(-RECENT_MAX) },
    updatedAt: now,
  };
  return recordDiary(recordGenki(next, key, now), now);
}

export function gainExp(save, amount) {
  let { level, exp } = save.hero;
  exp += amount;
  while (exp >= EXP_TO_LEVEL(level)) exp -= EXP_TO_LEVEL(level++);
  return fitHero({ ...save, hero: { ...save.hero, level, exp } });
}

/** Max HP/MP follow the level. The gained amount is also added to current HP/MP. Old saves are fixed on load (Boot) and on the next exp gain. */
export function fitHero(save) {
  const h = save.hero;
  const maxHp = HERO_BASE_HP + HP_PER_LEVEL * (h.level - 1);
  const maxMp = HERO_BASE_MP + Math.floor((h.level - 1) / MP_EVERY_LEVELS);
  if (h.maxHp === maxHp && h.maxMp === maxMp) return save;
  const up = (cur, oldMax, max) => Math.min(max, cur + Math.max(0, max - oldMax));
  return { ...save, hero: { ...h, maxHp, maxMp, hp: up(h.hp, h.maxHp, maxHp), mp: up(h.mp, h.maxMp, maxMp) } };
}

/** @param {number[]} selected @returns {boolean} exact set match, no partial credit */
export function isCorrect(q, selected) {
  const a = new Set(q.answers), s = new Set(selected);
  return a.size === s.size && [...a].every((i) => s.has(i));
}
