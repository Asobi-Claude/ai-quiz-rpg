/**
 * Shared contracts. All tasks follow these; change only via the coordinator.
 * Times are Date.now() ms numbers. Pure functions take `now` and `rng: () => number`
 * and return a NEW Save (never mutate the input).
 */

/**
 * @typedef {Object} Question
 * @property {string} id
 * @property {"genai"|"ccao-f"|"ccdv-f"} pool
 * @property {string} group  genai: "c1".."c6"; exam: "d1".."d6"
 * @property {"single"|"multi"} kind
 * @property {string} question
 * @property {string[]} choices
 * @property {number[]} answers  indices into the ORIGINAL choice order
 * @property {string} explanation
 * @property {string|null} source
 * @property {boolean} volatile
 */

/**
 * @typedef {Object} Save
 * @property {1} v
 * @property {{level:number,exp:number,hp:number,maxHp:number,mp:number,maxMp:number,gold:number}} hero
 * @property {{potion:number,water:number,elixir?:number}} items  elixir: rare, from chests only
 * @property {string|null} weapon
 * @property {string[]} party  companion ids
 * @property {string[]} tavern  up to 3
 * @property {Object<string,{seen:number,wrong:number,lastAt:number,lastCorrect:boolean,step?:number,due?:number}>} history  by question id; step/due: review schedule (older entries have none)
 * @property {Object<string,boolean[]>} recent  by skill key, last 30
 * @property {Object<string,{since:number,n:number}>} genki  by skill key
 * @property {Object<string,{floors:number,boss:boolean,bestRate:number[]}>} clears  by location id
 * @property {null|{locationId:string,floor:number,qIds:string[],idx:number,correct:number,enemyHp:number,heroHp:number,dmg?:number,phase2?:boolean,chest?:{at:number,mimic:boolean,result:null|"open"|"locked"},revived?:string[]}} run
 * @property {number} [combo]  correct answers in a row (resets on a wrong answer and at the start of a run)
 * @property {{monsters:Object<string,number>,overcome:Object<string,string[]>,specials:number}} [dex]  defeated monsters by dex key; by skill key, ids of questions answered right after a past miss; special moves used
 * @property {string[]} [titles]  earned title ids
 * @property {{log:Object<string,number>,best:number}} [diary]  answers per local day ("YYYY-MM-DD"), best streak of days
 * Optional fields are missing in saves made before they existed; read them with a default.
 * @property {{sound:boolean}} settings
 * @property {number} updatedAt
 */

/**
 * @typedef {Object} BattleState
 * @property {{name:string,hp:number,maxHp:number,strong:boolean}} enemy
 * @property {number} qIdx
 * @property {Question[]} questions
 * @property {number} heroHp
 * @property {number} mp
 * @property {number[]} eliminated
 * @property {string[]} log
 */

/** Skill key: "<pool>:<group>", e.g. "ccao-f:d3", "genai:c1". */
export const skillKey = (pool, group) => `${pool}:${group}`;

export const LOCATION_IDS = [
  "kingdom",
  "ccao-f-d1", "ccao-f-d2", "ccao-f-d3", "ccao-f-d4", "ccao-f-d5", "ccao-f-d6",
  "ccao-f-final",
  "ccdv-f-d1", "ccdv-f-d2", "ccdv-f-d3", "ccdv-f-d4", "ccdv-f-d5", "ccdv-f-d6", "ccdv-f-d7", "ccdv-f-d8",
  "ccdv-f-final",
];
/** Certification exams in unlock order: each one opens after the previous exam's final boss. */
export const EXAMS = [{ id: "ccao-f", code: "CCAO-F" }, { id: "ccdv-f", code: "CCDV-F" }];
export const COMPANION_IDS = ["mate-d1", "mate-d2", "mate-d3", "mate-d4", "mate-d5", "mate-d6"];

export const SAVE_VERSION = 1;
export const RECENT_MAX = 30;
export const TAVERN_MAX = 3;

/** @param {number} now @returns {Save} */
export function createSave(now) {
  return {
    v: SAVE_VERSION,
    hero: { level: 1, exp: 0, hp: 30, maxHp: 30, mp: 5, maxMp: 5, gold: 0 },
    items: { potion: 0, water: 0, elixir: 0 },
    weapon: null,
    party: [],
    tavern: [],
    history: {},
    recent: {},
    genki: {},
    clears: {},
    run: null,
    settings: { sound: false },
    combo: 0,
    dex: { monsters: {}, overcome: {}, specials: 0 },
    titles: [],
    diary: { log: {}, best: 0 },
    updatedAt: now,
  };
}
