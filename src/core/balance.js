// All tunable numbers live here (placeholder values; tuned in T12).
export const HERO_BASE_HP = 30;
export const HERO_BASE_MP = 5;
export const HP_PER_LEVEL = 2; // max HP gained per level above 1
export const MP_EVERY_LEVELS = 3; // +1 max MP every this many levels
export const EXP_PER_CORRECT = 10;
export const EXP_TO_LEVEL = (level) => 20 * level; // exp needed to leave `level`
export const FLOOR_BONUS_EXP = 30; // scaled by floor correct rate
export const DAMAGE_TO_ENEMY = 10;
export const CRITICAL_MULTIPLIER = 2; // "会心の一撃": always on a hard question
export const CRITICAL_CHANCE = 1 / 6; // ...and this chance on any other correct answer
export const DAMAGE_TO_HERO = 5;
export const PASS_RATE = 0.7;
export const FLOOR_QUESTIONS = 10;
export const BOSS_QUESTIONS = 15;
export const ELIMINATE_MP_COST = 2;
// Genki: days since last answer -> value. Checked from the largest day down.
export const GENKI_STEPS = [
  { days: 7, value: 40 },
  { days: 3, value: 80 },
  { days: 0, value: 100 },
];
export const GENKI_RESTORE_ANSWERS = 5;
export const PRICES = { potion: 20, water: 30 };
export const POTION_HEAL = 20;
export const WATER_MP = 3;
