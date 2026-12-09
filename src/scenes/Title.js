// T8: title. "つづきから" only when an unfinished run exists.
import Phaser from "phaser";
import { txt, button, GAME_WIDTH } from "./Boot.js";
import { kindFor } from "./World.js";

export default class Title extends Phaser.Scene {
  constructor() {
    super("Title");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    this.add.image(cx, 422, "bg-kingdom").setDisplaySize(GAME_WIDTH, 844);
    this.add.image(cx, 250, "hero").setScale(2);
    txt(this, cx, 130, "AIクイズRPG", 32);
    const run = this.registry.get("save").run;
    let y = 480;
    if (run) {
      button(this, cx, y, "つづきから", () => this.scene.start("Battle", { locationId: run.locationId, floor: run.floor, kind: kindFor(run.locationId, run.floor) }), { key: "ui-button-blue" });
      y += 80;
    }
    button(this, cx, y, "町へ", () => this.scene.start("Town"));
  }
}
