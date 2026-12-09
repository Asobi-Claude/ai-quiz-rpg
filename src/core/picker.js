const shuffle = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Priority: unseen -> wrong last time -> stale (oldest first). Repeats to fill n; [] if bank is empty. */
export function pickQuestions(bank, save, n, rng, now) {
  if (!bank.length || n <= 0) return [];
  const h = (q) => save.history[q.id];
  const unseen = shuffle(bank.filter((q) => !h(q)), rng);
  const byAge = (a, b) => h(a).lastAt - h(b).lastAt;
  const wrong = bank.filter((q) => h(q) && !h(q).lastCorrect).sort(byAge);
  const stale = bank.filter((q) => h(q) && h(q).lastCorrect).sort(byAge);
  const order = [...unseen, ...wrong, ...stale];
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
