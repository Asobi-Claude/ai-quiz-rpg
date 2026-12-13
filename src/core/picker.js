import { REVIEW_SHARE } from "./balance.js";
import { dueOf, dueQuestions, isDue } from "./review.js";

const shuffle = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Priority: due reviews (longest waiting first, at most REVIEW_SHARE of n) -> unseen -> the other due ones
 * -> the rest (soonest due first). Repeats to fill n; [] if bank is empty.
 */
export function pickQuestions(bank, save, n, rng, now) {
  if (!bank.length || n <= 0) return [];
  const h = (q) => save.history[q.id];
  const due = dueQuestions(bank, save, now);
  const head = due.slice(0, Math.ceil(n * REVIEW_SHARE));
  const unseen = shuffle(bank.filter((q) => !h(q)), rng);
  const later = bank.filter((q) => h(q) && !isDue(h(q), now)).sort((a, b) => dueOf(h(a)) - dueOf(h(b)));
  const order = [...head, ...unseen, ...due.slice(head.length), ...later];
  return Array.from({ length: n }, (_, i) => order[i % order.length]);
}

/** Largest-remainder split of n by weights, then pick per group; total is exactly n unless a group is empty. */
export function pickWeighted(banksByGroup, weights, save, n, rng, now) {
  const groups = Object.keys(weights).filter((g) => banksByGroup[g]?.length && weights[g] > 0);
  const total = groups.reduce((s, g) => s + weights[g], 0);
  if (!total) return [];
  const exact = groups.map((g) => ({ g, x: (weights[g] / total) * n }));
  const counts = Object.fromEntries(exact.map(({ g, x }) => [g, Math.floor(x)]));
  let left = n - Object.values(counts).reduce((s, c) => s + c, 0);
  exact.sort((a, b) => (b.x % 1) - (a.x % 1)).slice(0, left).forEach(({ g }) => counts[g]++);
  return shuffle(groups.flatMap((g) => pickQuestions(banksByGroup[g], save, counts[g], rng, now)), rng);
}
