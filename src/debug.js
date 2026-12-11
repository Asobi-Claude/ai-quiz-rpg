// Dev-only helpers (window.__dbg). main.js imports this under `import.meta.env.DEV`, so the build drops it.
import { createSave } from "./contracts.js";
import { enter, loadData } from "./flow/launch.js";
import { startRun, kindOf } from "./flow/dungeon.js";

import { dungeonsOf } from "./core/world.js";
const D = dungeonsOf("ccao-f");
const cleared = (ids) => Object.fromEntries(ids.map((id) => [id, { floors: 3, boss: true, bestRate: [] }]));

export function installDebug(game) {
  const reg = game.registry;
  const active = () => game.scene.getScenes(true)[0];
  window.__dbg = {
    game,
    /** Replace the save (merged over a fresh one) and persist it. e.g. seed({hero:{...}}) */
    async seed(patch = {}) {
      const save = { ...createSave(Date.now()), ...patch };
      await reg.get("store").save(save);
      reg.set("save", save);
      return save;
    },
    clearedAll: () => cleared(["kingdom", ...D]),
    clearedCcao: () => cleared(["kingdom", ...D, "ccao-f-final"]),
    clearedKingdom: () => cleared(["kingdom"]),
    /** Start a floor/boss/final/field with only `left` questions still to answer. */
    async play(locationId, floor, left = 3, opts = {}) {
      const data = await loadData();
      const save = reg.get("save");
      const run = startRun(save, locationId, kindOf(locationId, floor), floor, Date.now(), Math.random, data).run;
      const idx = Math.max(0, run.qIds.length - left);
      const next = { ...save, run: { ...run, idx, correct: idx } };
      await reg.get("store").save(next);
      reg.set("save", next);
      opts.failSaves && this.failSaves(opts.failSaves);
      await enter(active(), locationId, floor);
    },
    /** Make n store.save() calls fail, after `skip` good ones (to see the retry box). */
    failSaves(n, skip = 0) {
      const store = reg.get("store"), orig = store.save.bind(store);
      store.save = async (s) => { if (skip-- > 0) return orig(s);
      if (n-- > 0) throw new Error("debug: disk full"); return orig(s); };
    },
    save: () => reg.get("save"),
    go: (name, data) => active().scene.start(name, data),
  };
}
