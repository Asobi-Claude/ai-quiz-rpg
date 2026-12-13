// T8: title. "つづきから" only when an unfinished run exists; "ぼうけんへ" opens today's quest screen.
// The logo drops in, the companions the player has won stand on the road (none in a new game),
// and monsters wander past behind them. Buttons work from the first frame; nothing here delays the start.
import Phaser from "phaser";
import { button, txt, GAME_WIDTH, FONT } from "./Boot.js";
import { enter } from "../flow/launch.js";
import { mateLineup, primaryAction, pickCrosser, crosserPath, nextGap, CROSS_MAX } from "./titleLogic.js";

const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export default class Title extends Phaser.Scene {
  constructor() {
    super("Title");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    const save = this.registry.get("save");
    const run = save.run;
    this.calm = calm();
    this.add.image(cx, 422, "bg-kingdom").setDisplaySize(GAME_WIDTH, 844);
    this.mates(save);
    this.logo();
    if (!this.calm) this.crossers();

    const toRun = () => enter(this, run.locationId, run.floor, "Quest");
    const toQuest = () => this.scene.start("Quest");
    let y = 480;
    if (run) {
      button(this, cx, y, "つづきから", toRun, { key: "ui-button-blue" });
      y += 80;
    }
    button(this, cx, y, "ぼうけんへ", toQuest);
    this.tapAnywhere(primaryAction(save) === "continue" ? toRun : toQuest);
  }

  /** Companions won so far stand together on the road, hop in one by one, then sway a little. */
  mates(save) {
    mateLineup(save).forEach((m, i) => {
      const s = this.add.image(m.x, m.y, m.id).setScale(m.scale).setDepth(m.depth);
      if (this.calm) return;
      s.setAlpha(0).setY(m.y - 26);
      this.tweens.add({ targets: s, y: m.y, alpha: 1, delay: 350 + i * 90, duration: 320, ease: "Back.easeOut" });
      this.tweens.add({ targets: s, y: m.y - 2, delay: 800 + i * 170, duration: 750 + (i % 3) * 120, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });
  }

  /** Monsters cross the far background one or two at a time, never the same kind twice in a row. */
  crossers() {
    let last = null, live = 0;
    const spawn = () => {
      if (live < CROSS_MAX) {
        last = pickCrosser(Math.random, last);
        const p = crosserPath(last, Math.random);
        const m = this.add.image(p.fromX, p.y, p.key).setScale(p.scale).setFlipX(p.flipX).setDepth(2);
        if (p.lane === "float") m.setAlpha(0.85);
        live += 1;
        const bob = p.lane === "sky" ? { y: p.y - 14, duration: 420 } // flapping
          : p.lane === "float" ? { y: p.y - 8, duration: 1100 }
          : last === "slime" ? { y: p.y - 6, duration: 260 } : { y: p.y - 2, duration: 160 };
        this.tweens.add({ targets: m, ...bob, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        this.tweens.add({ targets: m, x: p.toX, duration: p.duration, onComplete: () => { live -= 1; this.tweens.killTweensOf(m); m.destroy(); } });
      }
      this.time.delayedCall(nextGap(Math.random), spawn);
    };
    this.time.delayedCall(700, spawn);
  }

  /** "タップしてはじめる" blinks at the bottom; a tap on empty space does what the top button does. */
  tapAnywhere(go) {
    const hint = txt(this, GAME_WIDTH / 2, 780, "タップしてはじめる", 18).setDepth(20);
    if (!this.calm) this.tweens.add({ targets: hint, alpha: 0.25, duration: 750, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    let downOnEmpty = false, done = false;
    this.input.on("pointerdown", (_p, over) => { downOnEmpty = over.length === 0; });
    this.input.on("pointerup", (_p, over) => {
      if (done || !downOnEmpty || over.length > 0) return; // buttons handle their own taps
      done = true;
      go();
    });
  }

  /**
   * Title as HTML over the canvas: the canvas is only 390x844 pixels and is stretched to the
   * phone's screen (about 3x), so canvas text looks coarse; HTML text is drawn at the device's full resolution.
   * It drops in from above and bounces once (under a second; skipped when the phone asks for less motion).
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
    if (!this.calm && el.animate) {
      const at = (dy) => `translate(-50%,-50%) translateY(${dy})`;
      el.animate([
        { transform: at("-30vh"), opacity: 0, easing: "cubic-bezier(.5,0,1,1)" },
        { transform: at("0"), opacity: 1, offset: 0.55, easing: "ease-out" },
        { transform: at("-2.2vh"), offset: 0.72, easing: "ease-in" },
        { transform: at("0"), offset: 0.86, easing: "ease-out" },
        { transform: at("-0.6vh"), offset: 0.93, easing: "ease-in" },
        { transform: at("0"), opacity: 1 },
      ], { duration: 850 });
    }
    window.addEventListener("resize", place);
    this.events.once("shutdown", () => { el.remove(); window.removeEventListener("resize", place); });
  }
}
