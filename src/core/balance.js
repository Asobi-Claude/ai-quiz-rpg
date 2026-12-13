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

// --- 遊び要素 (combo / boss phase 2 / chest / dex & titles) ---
export const COMBO_FOR_SPECIAL = 3; // this many correct answers in a row -> a companion's special move
export const SPECIAL_DAMAGE = 30; // added to the hit that completes the combo
export const BOSS_PHASE2_AT = 0.5; // boss turns into phase 2 once it has taken this share of its total HP
export const CHEST_CHANCE = 0.6; // chance that a normal floor has a treasure chest mid-floor
export const MIMIC_CHANCE = 0.3; // chance that the chest is a mimic
export const MIMIC_BITE = 8; // damage when the mimic's question is answered wrong (a plain chest does no damage)
export const MIMIC_GOLD = 30; // extra gold for beating a mimic
export const ELIXIR_PER_CHEST = 1; // rare item from an opened chest / beaten mimic (heals HP and MP fully)
export const MASTER_MIN_ANSWERS = 20; // "<分野>マスター": at least this many recent answers...
export const MASTER_RATE = 0.8; // ...with at least this correct rate

// --- 毎日の学習 (review dates / adventure diary / today's quest) ---
export const REVIEW_DAYS = [1, 3, 7, 14, 30]; // days until a correctly answered question comes back, by step
export const REVIEW_SHARE = 0.5; // in a normal floor, at most this share of the questions are due reviews (new ones keep coming)
export const REVIEW_QUESTIONS = 10; // questions in one "復習" run
export const REVIVED_TINT = 0x9fb4ff; // pale blue tint for a "よみがえった" monster
export const DAILY_GOAL = 3; // answers that make a day count in the adventure diary
export const DIARY_KEEP_DAYS = 400; // days of diary kept in the save
export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100]; // streak days that give a title and an elixir
export const ELIXIR_PER_MILESTONE = 1;
