// T8: town hub. Button targets are T10 scenes.
import Phaser from "phaser";
import { txt, button, GAME_WIDTH } from "./Boot.js";

export default class Town extends Phaser.Scene {
  constructor() {
    super("Town");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    this.add.image(cx, 422, "bg-town").setDisplaySize(GAME_WIDTH, 844);
    txt(this, cx, 60, "町", 28);
    let save = this.registry.get("save");
    if (save.hero.hp < save.hero.maxHp || save.hero.mp < save.hero.maxMp) { // resting in town restores HP/MP
      save = { ...save, hero: { ...save.hero, hp: save.hero.maxHp, mp: save.hero.maxMp } };
      this.registry.set("save", save);
      this.registry.get("store").save(save).catch(() => {}); // not critical: the next answer saves vitals again
    }
    const { hero } = save;
    txt(this, cx, 105, `Lv${hero.level}  HP ${hero.hp}/${hero.maxHp}  ${hero.gold}G`, 16);
    this.add.image(100, 230, "building-shop").setScale(1.5);
    this.add.image(290, 230, "building-tavern").setScale(1.5);
    [["店", "Shop"], ["酒場", "Tavern"], ["ステータス", "Status"]].forEach(([label, scene], i) =>
      button(this, cx, 400 + i * 80, label, () => this.scene.start(scene)));
    const go = button(this, cx, 660, "▶ 出発する ◀", () => this.scene.start("World"), { w: 300, h: 64, size: 22, tint: 0xff8a2a });
    this.tweens.add({ targets: go, scaleX: "*=1.05", scaleY: "*=1.05", yoyo: true, repeat: -1, duration: 700, ease: "Sine.easeInOut" });
  }
}
