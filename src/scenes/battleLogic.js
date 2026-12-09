import { EXP_PER_CORRECT } from "../core/balance.js";
import { applyAnswer, gainExp, isCorrect } from "../core/progress.js";

/** One answered question -> the Save to persist right away (history, genki, exp). Never mutates `save`. */
export function afterAnswer(save, q, selected, now) {
  const correct = isCorrect(q, selected);
  let next = applyAnswer(save, q, correct, now);
  if (correct) next = gainExp(next, EXP_PER_CORRECT);
  return { save: next, correct };
}

/** Copy the battle's HP/MP into the Save. `defeated` brings the hero back at full HP (town recovery). */
export function withVitals(save, state, defeated = false) {
  const { maxHp } = save.hero;
  return { ...save, hero: { ...save.hero, hp: defeated ? maxHp : state.heroHp, mp: state.mp } };
}
