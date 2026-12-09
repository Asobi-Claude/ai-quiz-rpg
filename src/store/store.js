// Stub (T0): signatures only. Implemented in T4.
/** @typedef {{load():Promise<import('../contracts.js').Save|null>,save(s:import('../contracts.js').Save):Promise<void>,exportJson():Promise<string>,importJson(text:string):Promise<import('../contracts.js').Save>,status():{backend:"indexeddb"|"localstorage",persisted:boolean,error:string|null}}} Store */
/** @returns {Promise<Store>} */
export async function openStore() { throw new Error("not implemented"); }
