import { CRITICAL_CHANCE, CRITICAL_MULTIPLIER, DAMAGE_TO_ENEMY, DAMAGE_TO_HERO, ELIMINATE_MP_COST } from "./balance.js";
import { isCorrect } from "./progress.js";

export const MAX_ENEMY_QUESTIONS = 3;
// Enemy names; picked by the caller (scenes) via enemyName(rng, strong).
const ENEMIES = ["スライム", "ゴブリン", "コウモリ", "ガイコツ"];
const STRONG_ENEMIES = ["オーガ", "ドラゴン", "ゴーレム"];
export const enemyName = (rng, strong) => {
  const names = strong ? STRONG_ENEMIES : ENEMIES;
  return names[Math.floor(rng() * names.length)];
};

/**
 * `enemy` = { name }. Uses the first 1-3 questions; one correct answer = one hit,
 * so answering all of them correctly always defeats the enemy.
 * @returns {import('../contracts.js').BattleState & {detail:boolean, lastWrong:object|null}}
 */
/**
 * "Hard" question: the data has no difficulty field, so hard = multi-select (exact set needed)
 * or a question this player got wrong before (answering it now is beating a weak spot).
 */
export const isHard = (q, save) => q.kind === "multi" || (save.history[q.id]?.wrong ?? 0) > 0;

/** Damage for one answer: 0 if wrong; doubled (critical) always for a hard question, else with CRITICAL_CHANCE. */
export function hitDamage(correct, hard, rng = Math.random) {
  if (!correct) return { damage: 0, critical: false };
  return hard || rng() < CRITICAL_CHANCE ? { damage: DAMAGE_TO_ENEMY * CRITICAL_MULTIPLIER, critical: true } : { damage: DAMAGE_TO_ENEMY, critical: false };
}

export function startBattle(save, enemy, questions) {
  const qs = questions.slice(0, MAX_ENEMY_QUESTIONS);
  if (qs.length === 0) throw new Error("battle needs at least 1 question");
  const hp = qs.length * DAMAGE_TO_ENEMY;
  return {
    enemy: { name: enemy.name, hp, maxHp: hp, strong: qs.some((q) => q.kind === "multi") },
    qIdx: 0,
    questions: qs,
    heroHp: save.hero.hp,
    mp: save.hero.mp,
    eliminated: [],
    log: [],
    detail: false,
    lastWrong: null,
    hardIds: qs.filter((q) => isHard(q, save)).map((q) => q.id),
  };
}

export function answer(state, selected, rng = Math.random) {
  const q = state.questions[state.qIdx];
  const correct = isCorrect(q, selected);
  const { damage: damageDealt, critical } = hitDamage(correct, (state.hardIds ?? []).includes(q.id), rng);
  const damageTaken = correct ? 0 : Math.min(DAMAGE_TO_HERO, state.heroHp);
  const next = {
    ...state,
    qIdx: state.qIdx + 1,
    enemy: { ...state.enemy, hp: Math.max(0, state.enemy.hp - damageDealt) },
    heroHp: state.heroHp - damageTaken,
    eliminated: [],
    detail: false,
    lastWrong: correct ? state.lastWrong : q,
    log: [...state.log, correct ? "せいかい!" : "ざんねん…"],
  };
  const finished = next.enemy.hp === 0 || next.heroHp === 0 || next.qIdx >= next.questions.length;
  return { state: next, correct, critical, damageDealt, damageTaken, finished };
}

/** Refused skills (no MP, nothing to do) return the same state object unchanged. */
export function useSkill(state, skillId) {
  const q = state.questions[state.qIdx];
  if (skillId === "detail") return { ...state, detail: true };
  if (state.mp < ELIMINATE_MP_COST) return state;
  if (skillId === "eliminate") {
    if (!q) return state;
    const target = q.choices.findIndex((_, i) => !q.answers.includes(i) && !state.eliminated.includes(i));
    if (target < 0) return state;
    return { ...state, mp: state.mp - ELIMINATE_MP_COST, eliminated: [...state.eliminated, target] };
  }
  if (skillId === "retry") {
    if (!state.lastWrong) return state;
    const questions = [...state.questions];
    questions.splice(state.qIdx, 0, state.lastWrong);
    return { ...state, mp: state.mp - ELIMINATE_MP_COST, questions, lastWrong: null };
  }
  throw new Error(`unknown skill: ${skillId}`);
}
