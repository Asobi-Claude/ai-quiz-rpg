// Stub (T0): signatures only. Implemented in T7.
/** @param {import('../contracts.js').Question} q @param {{shuffleSeed?:number,eliminated?:number[],strong?:boolean}} [opts] @returns {Promise<{selected:number[]}>} selected = ORIGINAL indices */
export async function showQuestion(q, opts) { throw new Error("not implemented"); }
/** @param {{correct:boolean,wrongSelected:number[],detail?:boolean}} opts @returns {Promise<void>} */
export async function showExplanation(q, opts) { throw new Error("not implemented"); }
