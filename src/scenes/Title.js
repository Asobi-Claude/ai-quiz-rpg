// T8: title. "つづきから" only when an unfinished run exists.
import Phaser from "phaser";
import { button, GAME_WIDTH, FONT } from "./Boot.js";
import { enter } from "../flow/launch.js";

export default class Title extends Phaser.Scene {
  constructor() {
    super("Title");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    this.add.image(cx, 422, "bg-kingdom").setDisplaySize(GAME_WIDTH, 844);
    this.add.image(cx, 250, "hero").setScale(2);
    this.logo();
    const run = this.registry.get("save").run;
    let y = 480;
    if (run) {
      button(this, cx, y, "つづきから", () => enter(this, run.locationId, run.floor), { key: "ui-button-blue" });
      y += 80;
    }
    button(this, cx, y, "町へ", () => this.scene.start("Town"));
  }

  /**
   * Title as HTML over the canvas: the canvas is only 390x844 pixels and is stretched to the
   * phone's screen (about 3x), so canvas text looks coarse; HTML text is drawn at the device's full resolution.
   */
  logo() {
    const ui = document.getElementById("ui");
    const el = Object.assign(document.createElement("div"), { className: "title-logo", textContent: "AIクイズRPG" });
    el.style.cssText = `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;pointer-events:none;font-family:${FONT};color:#fff6d0;letter-spacing:.04em;`
      + "text-shadow:0 0 0 #3b2408,-2px 0 #3b2408,2px 0 #3b2408,0 -2px #3b2408,0 2px #3b2408,-2px -2px #3b2408,2px -2px #3b2408,-2px 2px #3b2408,2px 2px #3b2408,0 4px 0 #b8741a,0 6px 10px rgba(0,0,0,.55);";
    ui.append(el);
    const place = () => { // follow the letterboxed canvas
      const r = this.game.canvas.getBoundingClientRect(), k = r.height / 844;
      Object.assign(el.style, { left: `${r.left + r.width / 2 - ui.getBoundingClientRect().left}px`, top: `${r.top + 130 * k - ui.getBoundingClientRect().top}px`, fontSize: `${44 * k}px` });
    };
    place();
    window.addEventListener("resize", place);
    this.events.once("shutdown", () => { el.remove(); window.removeEventListener("resize", place); });
  }
}
