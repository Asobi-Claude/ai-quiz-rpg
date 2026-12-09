// Stub (T0): signatures only. Implemented in T3.
/** @returns {import('../contracts.js').BattleState} */
export function startBattle(save, enemy, questions) { throw new Error("not implemented"); }
/** @param {number[]} selected @returns {{state:import('../contracts.js').BattleState,correct:boolean,damageDealt:number,damageTaken:number,finished:boolean}} */
export function answer(state, selected, skillEffect) { throw new Error("not implemented"); }
/** @param {"eliminate"|"detail"|"retry"} skillId @returns {import('../contracts.js').BattleState} */
export function useSkill(state, skillId, party, save) { throw new Error("not implemented"); }
