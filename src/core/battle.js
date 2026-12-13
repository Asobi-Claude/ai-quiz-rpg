import { COMBO_FOR_SPECIAL, CRITICAL_CHANCE, CRITICAL_MULTIPLIER, DAMAGE_TO_ENEMY, DAMAGE_TO_HERO, ELIMINATE_MP_COST, MIMIC_BITE, SPECIAL_DAMAGE } from "./balance.js";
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

/**
 * `enemy.chest` = a treasure chest (one question: right opens it, wrong leaves it locked, no damage);
 * `enemy.mimic` = the chest was a mimic (wrong answers bite for MIMIC_BITE).
 */
export function startBattle(save, enemy, questions) {
  const qs = questions.slice(0, MAX_ENEMY_QUESTIONS);
  if (qs.length === 0) throw new Error("battle needs at least 1 question");
  const hp = qs.length * DAMAGE_TO_ENEMY;
  return {
    enemy: { name: enemy.name, hp, maxHp: hp, strong: qs.some((q) => q.kind === "multi"), chest: !!enemy.chest, mimic: !!enemy.mimic },
    combo: save.combo ?? 0,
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

/**
 * Combo: a correct answer adds 1, a wrong one resets it. Reaching COMBO_FOR_SPECIAL fires a companion's
 * special move (SPECIAL_DAMAGE on top of the hit) and starts the count again. A plain chest is not a foe:
 * the full gauge waits there and fires on the next monster.
 */
export function comboAfter(combo, correct, isPlainChest) {
  if (!correct) return { combo: 0, special: false };
  const n = Math.min(COMBO_FOR_SPECIAL, (combo ?? 0) + 1);
  if (n >= COMBO_FOR_SPECIAL && !isPlainChest) return { combo: 0, special: true };
  return { combo: n, special: false };
}

export function answer(state, selected, rng = Math.random) {
  const q = state.questions[state.qIdx];
  const correct = isCorrect(q, selected);
  const { damage: hit, critical } = hitDamage(correct, (state.hardIds ?? []).includes(q.id), rng);
  const plainChest = state.enemy.chest && !state.enemy.mimic;
  const { combo, special } = comboAfter(state.combo, correct, plainChest);
  const damageDealt = hit + (special ? SPECIAL_DAMAGE : 0);
  const bite = plainChest ? 0 : state.enemy.mimic ? MIMIC_BITE : DAMAGE_TO_HERO;
  const damageTaken = correct ? 0 : Math.min(bite, state.heroHp);
  const next = {
    ...state,
    combo,
    qIdx: state.qIdx + 1,
    enemy: { ...state.enemy, hp: Math.max(0, state.enemy.hp - damageDealt) },
    heroHp: state.heroHp - damageTaken,
    eliminated: [],
    detail: false,
    lastWrong: correct ? state.lastWrong : q,
    log: [...state.log, correct ? "せいかい!" : "ざんねん…"],
  };
  const finished = next.enemy.hp === 0 || next.heroHp === 0 || next.qIdx >= next.questions.length;
  return { state: next, correct, critical, special, damageDealt, damageTaken, finished };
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
