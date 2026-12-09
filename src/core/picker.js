// Stub (T0): signatures only. Implemented in T2.
/** @typedef {import('../contracts.js').Question} Question */
/** @typedef {import('../contracts.js').Save} Save */
/** @param {Question[]} bank @param {Save} save @param {number} n @param {() => number} rng @param {number} now @returns {Question[]} */
export function pickQuestions(bank, save, n, rng, now) { throw new Error("not implemented"); }
/** @param {Object<string,Question[]>} banksByGroup @param {Object<string,number>} weights @param {Save} save @param {number} n @param {() => number} rng @param {number} now @returns {Question[]} */
export function pickWeighted(banksByGroup, weights, save, n, rng, now) { throw new Error("not implemented"); }
