import { EXP_PER_CORRECT } from "../core/balance.js";
import { applyAnswer, gainExp, isCorrect } from "../core/progress.js";
import { recordOvercome } from "../core/dex.js";

/** One answered question -> the Save to persist right away (history, genki, exp). Never mutates `save`. */
export function afterAnswer(save, q, selected, now) {
  const correct = isCorrect(q, selected);
  const missedBefore = (save.history[q.id]?.wrong ?? 0) > 0;
  let next = applyAnswer(save, q, correct, now);
  if (correct && missedBefore) next = recordOvercome(next, q); // 図鑑: a weak spot beaten
  if (correct) next = gainExp(next, EXP_PER_CORRECT);
  return { save: next, correct };
}

/** Copy the battle's HP/MP (and combo) into the Save. `defeated` brings the hero back at full HP (town recovery) and ends the combo. */
export function withVitals(save, state, defeated = false) {
  const { maxHp } = save.hero;
  const out = { ...save, hero: { ...save.hero, hp: defeated ? maxHp : state.heroHp, mp: state.mp } };
  if (state.combo !== undefined) out.combo = defeated ? 0 : state.combo;
  return out;
}
