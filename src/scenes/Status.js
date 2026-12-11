// T10: Status & Settings scene — hero stats, per-location skills, companion genki, sound & save I/O.
import Phaser from "phaser";
import { GAME_WIDTH, txt } from "./Boot.js";
import { mountStatusMenu } from "../ui/menus.js";

function playSfx(scene, key, save) {
  if (!save?.settings?.sound) return;
  if (!scene.cache?.audio?.exists(key)) return;
  try {
    scene.sound.play(key);
  } catch {
    // Ignore autoplay/audio-context errors
  }
}

export default class Status extends Phaser.Scene {
  constructor() {
    super("Status");
  }

  /** @param {{tab?:"status"|"settings", skillView?:"genai"|"ccao-f"|"ccdv-f"}} [data] */
  create(data) {
    const cx = GAME_WIDTH / 2;
    this.add.image(cx, 422, "bg-kingdom").setDisplaySize(GAME_WIDTH, 844);
    this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x0a0e1a, 0.58);
    this.add.image(66, 58, "hero").setScale(1.25);
    txt(this, cx + 28, 46, "ステータス・設定", 21, "#fff6d6");
    txt(this, cx + 28, 78, "つよさ・スキル・ほぞん管理", 13, "#d5e2ff");

    const menu = mountStatusMenu({
      getSave: () => this.registry.get("save"),
      setSave: (next) => this.registry.set("save", next),
      store: this.registry.get("store"),
      onSfx: (key, save) => playSfx(this, key, save),
      onBack: () => this.scene.start("Town"),
      initialTab: data?.tab,
      initialSkillView: data?.skillView,
    });

    const cleanup = () => menu.destroy();
    this.events.once("shutdown", cleanup);
    this.events.once("destroy", cleanup);
  }
}
