const DB = "ai-quiz-rpg", KV = "kv", KEY = "save";
const wrap = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

/** Opens the DB; rejects (never resolves empty) on error, block or timeout. */
export function openDb(idb, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`IndexedDB open timed out after ${timeoutMs}ms`)), timeoutMs);
    const done = (fn, v) => { clearTimeout(timer); fn(v); };
    let req;
    try { req = idb.open(DB, 1); } catch (e) { return done(reject, e); }
    req.onupgradeneeded = () => req.result.createObjectStore(KV);
    req.onsuccess = () => done(resolve, req.result);
    req.onerror = () => done(reject, req.error);
    req.onblocked = () => done(reject, new Error("IndexedDB open blocked by another tab"));
  });
}

export const idbGet = (db) => wrap(db.transaction(KV).objectStore(KV).get(KEY)).then((v) => v ?? null);
export function idbPut(db, value) {
  return new Promise((res, rej) => {
    const tx = db.transaction(KV, "readwrite");
    tx.objectStore(KV).put(value, KEY);
    tx.oncomplete = () => res();
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
}
