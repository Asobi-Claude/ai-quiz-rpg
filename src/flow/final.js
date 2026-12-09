import { pickWeighted } from "../core/picker.js";

/** CCAO-F weights from meta.json: {d1:15,...}. */
export const weightsFromMeta = (meta) =>
  Object.fromEntries(meta.exams["ccao-f"].domains.map((d) => [`d${d.domain}`, d.weight]));

/** n questions across all domains by exam weight. `bank` = whole ccao-f bank. */
export function finalQuestions(save, bank, weights, n, rng, now) {
  const byGroup = {};
  for (const q of bank) (byGroup[q.group] ??= []).push(q);
  return pickWeighted(byGroup, weights, save, n, rng, now);
}
