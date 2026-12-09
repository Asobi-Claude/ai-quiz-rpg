import { openDb, idbGet, idbPut } from "./idb.js";
import { validateSave } from "./validate.js";

const LS_KEY = "ai-quiz-rpg:save";

/**
 * @typedef {{load():Promise<import('../contracts.js').Save|null>,save(s:import('../contracts.js').Save):Promise<void>,exportJson():Promise<string>,importJson(text:string):Promise<import('../contracts.js').Save>,status():{backend:"indexeddb"|"localstorage",persisted:boolean,error:string|null}}} Store
 */
/**
 * Rejects if IndexedDB exists but cannot be opened within timeoutMs (no silent empty fallback).
 * localStorage is used only when IndexedDB is absent.
 * @returns {Promise<Store>}
 */
export async function openStore({
  idb = globalThis.indexedDB, ls = globalThis.localStorage,
  storage = globalThis.navigator?.storage, timeoutMs = 20000,
} = {}) {
  let get, put, backend;
  if (idb) {
    const db = await openDb(idb, timeoutMs);
    backend = "indexeddb";
    get = () => idbGet(db);
    put = (s) => idbPut(db, s);
  } else if (ls) {
    backend = "localstorage";
    get = async () => { const t = ls.getItem(LS_KEY); return t === null ? null : JSON.parse(t); };
    put = async (s) => ls.setItem(LS_KEY, JSON.stringify(s));
  } else {
    throw new Error("no browser storage available (IndexedDB and localStorage)");
  }

  let persisted = false, error = null;
  try { persisted = (await storage?.persist?.()) === true; } catch { /* best effort */ }

  let queue = Promise.resolve(); // serialize writes: called once per question
  const save = (s) => {
    const p = queue.then(async () => {
      try { await put(validateSave(s)); error = null; }
      catch (e) { error = e?.message || String(e); throw e; }
    });
    queue = p.catch(() => {});
    return p;
  };

  return {
    async load() {
      const v = await get();
      return v === null ? null : validateSave(v);
    },
    save,
    async exportJson() {
      const v = await get();
      if (v === null) throw new Error("nothing saved yet");
      return JSON.stringify(v);
    },
    async importJson(text) {
      let obj;
      try { obj = JSON.parse(text); } catch { throw new Error("invalid save: not valid JSON"); }
      validateSave(obj); // throws before anything is written
      await save(obj);
      return obj;
    },
    status: () => ({ backend, persisted, error }),
  };
}
