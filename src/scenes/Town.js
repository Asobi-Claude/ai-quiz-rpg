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
    const { hero } = this.registry.get("save");
    txt(this, cx, 105, `Lv${hero.level}  HP ${hero.hp}/${hero.maxHp}  ${hero.gold}G`, 16);
    this.add.image(100, 230, "building-shop").setScale(1.5);
    this.add.image(290, 230, "building-tavern").setScale(1.5);
    [["店", "Shop"], ["酒場", "Tavern"], ["ステータス", "Status"]].forEach(([label, scene], i) =>
      button(this, cx, 400 + i * 80, label, () => this.scene.start(scene)));
    button(this, cx, 660, "出発する", () => this.scene.start("World"), { key: "ui-button-blue" });
  }
}
