import { pickWeighted } from "../core/picker.js";

/** Exam weights from meta.json: {"ccao-f": {d1:15,...}, "ccdv-f": {...}}. */
export const weightsFromMeta = (meta) =>
  Object.fromEntries(Object.entries(meta.exams).map(([ex, e]) => [ex, Object.fromEntries(e.domains.map((d) => [`d${d.domain}`, d.weight]))]));

/** n questions across all domains by exam weight. `bank` = the whole exam bank. */
export function finalQuestions(save, bank, weights, n, rng, now) {
  const byGroup = {};
  for (const q of bank) (byGroup[q.group] ??= []).push(q);
  return pickWeighted(byGroup, weights, save, n, rng, now);
}
