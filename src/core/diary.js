// 冒険日誌: answers per local day, the streak of days that met the daily goal, and a weekly charm (お守り)
// that covers one missed day per week (Monday to Sunday) so one busy day does not break the streak.
import { DAILY_GOAL, DIARY_KEEP_DAYS, ELIXIR_PER_MILESTONE, STREAK_MILESTONES } from "./balance.js";

const pad = (n) => String(n).padStart(2, "0");
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (key, n) => { const d = dateOf(key); d.setDate(d.getDate() + n); return keyOf(d); };

/** The player's own calendar day ("YYYY-MM-DD" in local time). */
export const dayKey = (t) => keyOf(new Date(t));
/** Monday of the week that holds `key`. */
export const weekOf = (key) => addDays(key, -((dateOf(key).getDay() + 6) % 7));

export const diaryOf = (save) => save.diary ?? { log: {}, best: 0 };
export const todayCount = (save, now) => diaryOf(save).log[dayKey(now)] ?? 0;

/**
 * Current streak. A day counts when it has DAILY_GOAL answers. Today not done yet does not break it.
 * A missed day is covered by that week's charm when no other day of the week was covered.
 * @returns {{days:number, covered:string[], charmLeft:boolean}}
 */
export function streakOf(diary, now) {
  const log = diary.log ?? {};
  const keys = Object.keys(log).sort();
  const today = dayKey(now);
  const done = (k) => (log[k] ?? 0) >= DAILY_GOAL;
  const used = new Set();
  let covered = [], days = 0, first = null; // first: the oldest goal day of this streak
  if (keys.length) {
    for (let k = done(today) ? today : addDays(today, -1); k >= keys[0]; k = addDays(k, -1)) {
      if (done(k)) { days++; first = k; continue; }
      const w = weekOf(k);
      if (used.has(w)) break;
      used.add(w);
      covered.push(k);
    }
  }
  covered = first ? covered.filter((k) => k > first) : []; // a charm only fills a gap inside the streak
  return { days, covered, charmLeft: !covered.some((k) => weekOf(k) === weekOf(today)) };
}

/**
 * This week, Monday to Sunday: "done" (goal met), "charm" (missed, covered), "miss", "today" (not met yet) or "future".
 */
export function weekView(diary, now) {
  const today = dayKey(now), mon = weekOf(today), { covered } = streakOf(diary, now);
  return Array.from({ length: 7 }, (_, i) => {
    const k = addDays(mon, i);
    if ((diary.log?.[k] ?? 0) >= DAILY_GOAL) return "done";
    if (k === today) return "today";
    if (k > today) return "future";
    return covered.includes(k) ? "charm" : "miss";
  });
}

/** One more answer today: count it, keep ~DIARY_KEEP_DAYS days, and pay an elixir for each new streak milestone. */
export function recordDiary(save, now) {
  const d = diaryOf(save), today = dayKey(now), oldest = addDays(today, -DIARY_KEEP_DAYS);
  const log = Object.fromEntries(Object.entries({ ...d.log, [today]: (d.log[today] ?? 0) + 1 }).filter(([k]) => k >= oldest));
  const best = Math.max(d.best ?? 0, streakOf({ log }, now).days);
  const reached = STREAK_MILESTONES.filter((m) => m > (d.best ?? 0) && m <= best).length;
  const items = reached ? { ...save.items, elixir: (save.items.elixir ?? 0) + reached * ELIXIR_PER_MILESTONE } : save.items;
  return { ...save, items, diary: { log, best } };
}
