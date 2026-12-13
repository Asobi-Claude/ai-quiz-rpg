import { REVIEW_DAYS } from "./balance.js";

export const DAY_MS = 24 * 60 * 60 * 1000;

/** When a question is next due. Old entries (before review dates existed): a miss is due now, a correct answer a day later. */
export function dueOf(h) {
  if (!h) return Infinity;
  if (typeof h.due === "number") return h.due;
  return h.lastCorrect ? h.lastAt + DAY_MS : h.lastAt;
}

/** Next review date after an answer: correct -> 1, 3, 7, 14, 30 days; wrong -> due again right away, back to step 0. */
export function schedule(h, correct, now) {
  if (!correct) return { step: 0, due: now };
  const step = Math.min(h?.step ?? 0, REVIEW_DAYS.length - 1);
  return { step: Math.min(step + 1, REVIEW_DAYS.length - 1), due: now + REVIEW_DAYS[step] * DAY_MS };
}

export const isDue = (h, now) => !!h && dueOf(h) <= now;

/** Questions of `bank` that are due now, the longest-waiting first. */
export function dueQuestions(bank, save, now) {
  return bank.filter((q) => isDue(save.history[q.id], now)).sort((a, b) => dueOf(save.history[a.id]) - dueOf(save.history[b.id]));
}
