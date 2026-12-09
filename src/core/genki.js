import { GENKI_STEPS, GENKI_RESTORE_ANSWERS } from "./balance.js";

const DAY = 86400000;

/** @returns {number} 0..100. No record, or a clock that went backwards, counts as 100. */
export function genkiValue(save, key, now) {
  const g = save.genki[key];
  if (!g || !Number.isFinite(g.since) || !Number.isFinite(now)) return 100;
  const days = Math.max(0, Math.floor((now - g.since) / DAY));
  const step = GENKI_STEPS.find((s) => days >= s.days);
  return step ? step.value : 100;
}

/** Answering while at 100 restarts the clock; while dropped, N answers restore it. */
export function recordGenki(save, key, now) {
  const n = genkiValue(save, key, now) < 100 ? (save.genki[key]?.n ?? 0) + 1 : 0;
  const entry = n >= GENKI_RESTORE_ANSWERS || n === 0 ? { since: now, n: 0 } : { since: save.genki[key].since, n };
  return { ...save, genki: { ...save.genki, [key]: entry } };
}
