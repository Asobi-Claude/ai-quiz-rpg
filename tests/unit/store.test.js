import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { describe, it, expect, vi } from "vitest";
import { openStore } from "../../src/store/store.js";
import { createSave } from "../../src/contracts.js";

const fresh = (o = {}) => openStore({ idb: new IDBFactory(), ...o });
const lsStub = (setItem) => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: setItem ?? ((k, v) => m.set(k, v)) };
};

describe("store", () => {
  it("save then load returns the same save", async () => {
    const s = await fresh();
    expect(await s.load()).toBeNull();
    const save = createSave(123);
    await s.save(save);
    expect(await s.load()).toEqual(save);
  });

  it("open waits up to 20s, then reports error (does not silently switch to an empty store)", async () => {
    vi.useFakeTimers();
    const hang = { open: () => ({}) }; // never fires any event
    const p = openStore({ idb: hang, ls: lsStub() });
    const assertion = expect(p).rejects.toThrow(/timed out after 20000ms/);
    await vi.advanceTimersByTimeAsync(19999);
    let settled = false; p.catch(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    await assertion;
    vi.useRealTimers();
  });

  it("indexeddb unavailable falls back to localStorage and status().backend says so", async () => {
    const s = await openStore({ idb: null, ls: lsStub() });
    expect(s.status().backend).toBe("localstorage");
    const save = createSave(1);
    await s.save(save);
    expect(await s.load()).toEqual(save);
  });

  it("quota error is surfaced in status().error and save() rejects", async () => {
    const s = await openStore({ idb: null, ls: lsStub(() => { throw new Error("QuotaExceededError"); }) });
    await expect(s.save(createSave(1))).rejects.toThrow(/Quota/);
    expect(s.status().error).toMatch(/Quota/);
  });

  it("importJson rejects corrupt json, wrong v, missing hero, without touching the current save", async () => {
    const s = await fresh();
    const cur = createSave(5);
    await s.save(cur);
    const bad = [
      "{not json",
      JSON.stringify({ ...createSave(1), v: 2 }),
      JSON.stringify((({ hero, ...r }) => r)(createSave(1))),
    ];
    for (const t of bad) await expect(s.importJson(t)).rejects.toThrow(/invalid save/);
    expect(await s.load()).toEqual(cur);
  });

  it("exportJson then importJson round-trips", async () => {
    const a = await fresh(), b = await fresh();
    const save = { ...createSave(9), weapon: "sword" };
    await a.save(save);
    expect(await b.importJson(await a.exportJson())).toEqual(save);
    expect(await b.load()).toEqual(save);
  });

  it("requests persistent storage and status().persisted reflects it", async () => {
    const persist = vi.fn(async () => true);
    expect((await fresh({ storage: { persist } })).status().persisted).toBe(true);
    expect(persist).toHaveBeenCalled();
    expect((await fresh({ storage: { persist: async () => false } })).status().persisted).toBe(false);
  });

  it("serializes rapid writes: last save wins", async () => {
    const s = await fresh();
    await Promise.all([1, 2, 3, 4, 5].map((n) => s.save(createSave(n))));
    expect((await s.load()).updatedAt).toBe(5);
  });
});
