// T8: location list (locked / cleared) and floor picker. Starts Battle {locationId, kind, floor}.
import Phaser from "phaser";
import { LOCATIONS, isUnlocked, BOSS_FLOOR, dungeonsOf, examUnlocked, poolOf } from "../core/world.js";
import { EXAMS } from "../contracts.js";
import { txt, button, GAME_WIDTH } from "./Boot.js";
import { enter } from "../flow/launch.js";
import { FIELD } from "../flow/dungeon.js";

/** floor 1-3 = "floor", BOSS_FLOOR = "boss"; the final boss is always "final". */
export const kindFor = (locationId, floor) =>
  locationId.endsWith("-final") ? "final" : floor >= BOSS_FLOOR ? "boss" : "floor";

export default class World extends Phaser.Scene {
  constructor() {
    super("World");
  }

  create() {
    this.add.image(GAME_WIDTH / 2, 422, "bg-field").setDisplaySize(GAME_WIDTH, 844);
    this.layer = this.add.container(0, 0);
    this.list();
  }

  /** Redraw the screen: location list, or the floors of one location. */
  clear() { this.layer.removeAll(true); }
  put(objs) { this.layer.add(objs.flat()); }

  list() {
    this.clear();
    const save = this.registry.get("save");
    const cx = GAME_WIDTH / 2;
    this.put([txt(this, cx, 40, "どこへ行く？", 24)]);
    this.row(save, LOCATIONS.kingdom, 160); // covers faint text baked into bg-field-v2.png (around y 140-175)
    EXAMS.forEach((ex, i) => { // one entry per exam; its dungeons are listed on the next screen
      const y = 250 + i * 90, open = examUnlocked(save, ex.id), done = save.clears[`${ex.id}-final`]?.boss;
      this.put(button(this, cx, y, `${ex.code} のダンジョン`, () => open && this.exam(ex), { h: 64, key: open ? "ui-button" : "ui-button-blue", size: 18 }));
      this.put([this.mark(open, done ? null : `${dungeonsOf(ex.id).filter((id) => save.clears[id]?.boss).length}/${dungeonsOf(ex.id).length}`, done, y)]);
    });
    const party = save.tavern.length > 0; // 修行の野: questions from the tavern party's domains
    this.put(button(this, cx, 722, party ? "修行の野" : "修行の野 (酒場で仲間をえらぶ)", () => party && enter(this, FIELD, 1), { w: 280, h: 48, key: party ? "ui-button" : "ui-button-blue", size: 15 }));
    this.put(button(this, cx, 780, "町にもどる", () => this.scene.start("Town"), { w: 200, h: 48, size: 16 }));
  }

  /** Lock / check icon, or a small progress label, at the right end of a row. */
  mark(open, label, done, y) {
    const x = GAME_WIDTH / 2 + 120;
    if (!open) return this.add.image(x, y, "ui-icon-lock").setDisplaySize(28, 28);
    if (done) return this.add.image(x, y, "ui-icon-check").setDisplaySize(28, 28);
    return txt(this, x - 8, y, label ?? "", 14, "#444444");
  }

  row(save, loc, y, h = 60) {
    const open = isUnlocked(save, loc.id), c = save.clears[loc.id];
    this.put(button(this, GAME_WIDTH / 2, y, loc.name, () => open && this.pick(loc), { h, key: open ? "ui-button" : "ui-button-blue", size: 17 }));
    this.put([this.mark(open, c?.floors && !c.boss ? `${c.floors}/3` : null, c?.boss, y)]);
  }

  /** Dungeons + final boss of one exam. */
  exam(ex) {
    this.clear();
    const save = this.registry.get("save");
    const ids = [...dungeonsOf(ex.id), `${ex.id}-final`];
    this.put([txt(this, GAME_WIDTH / 2, 40, `${ex.code} のダンジョン`, 24)]);
    ids.forEach((id, i) => this.row(save, LOCATIONS[id], 110 + i * 68, 56));
    this.put(button(this, GAME_WIDTH / 2, 780, "もどる", () => this.list(), { w: 200, h: 48, size: 16 }));
  }

  pick(loc) {
    const save = this.registry.get("save");
    const cx = GAME_WIDTH / 2;
    const go = (floor) => enter(this, loc.id, floor);
    if (loc.floors === 0) return go(BOSS_FLOOR); // final: boss only
    this.clear();
    const done = save.clears[loc.id]?.floors ?? 0;
    this.put([txt(this, cx, 60, loc.name, 24)]);
    for (let f = 1; f <= loc.floors; f++) {
      const open = f <= done + 1;
      this.put(button(this, cx, 150 + (f - 1) * 80, `${f}かいそう${f <= done ? "  ✓" : ""}`, () => open && go(f), { key: open ? "ui-button" : "ui-button-blue" }));
    }
    const bossOpen = done >= loc.floors;
    this.put(button(this, cx, 150 + loc.floors * 80, `ボス${save.clears[loc.id]?.boss ? "  ✓" : ""}${bossOpen ? "" : "  (鍵)"}`, () => bossOpen && go(BOSS_FLOOR), { key: bossOpen ? "ui-button" : "ui-button-blue" }));
    const ex = EXAMS.find((e) => e.id === poolOf(loc.id));
    this.put(button(this, cx, 700, "もどる", () => (ex ? this.exam(ex) : this.list()), { w: 200, h: 48, size: 16 }));
  }
}
