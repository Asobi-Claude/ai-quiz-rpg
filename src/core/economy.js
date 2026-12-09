// Stub (T0): signatures only. Implemented in T3.
export const ITEMS = {};
/** @returns {import('../contracts.js').Save|{error:string}} */
export function buy(save, itemId) { throw new Error("not implemented"); }
/** @returns {import('../contracts.js').Save} */
export function useItem(save, itemId) { throw new Error("not implemented"); }
/** @param {"floor"|"boss"|"final"} floorKind @returns {{gold:number,items:Object<string,number>}} */
export function rewardFor(rate, floorKind) { throw new Error("not implemented"); }
