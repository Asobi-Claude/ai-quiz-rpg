// T10: Shop scene — buy and use items backed by core/economy and store.
import Phaser from "phaser";
import { GAME_WIDTH, txt } from "./Boot.js";
import { mountShopMenu } from "../ui/menus.js";

function playSfx(scene, key, save) {
  if (!save?.settings?.sound) return;
  if (!scene.cache?.audio?.exists(key)) return;
  try {
    scene.sound.play(key);
  } catch {
    // Ignore autoplay/audio-context errors
  }
}

export default class Shop extends Phaser.Scene {
  constructor() {
    super("Shop");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    this.add.image(cx, 422, "bg-town").setDisplaySize(GAME_WIDTH, 844);
    this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x0a0e1a, 0.55);
    this.add.image(68, 58, "building-shop").setScale(1.1);
    txt(this, cx + 28, 46, "どうぐや", 24, "#fff6d6");
    txt(this, cx + 28, 78, "いらっしゃいませ！", 13, "#d5e2ff");

    const menu = mountShopMenu({
      getSave: () => this.registry.get("save"),
      setSave: (next) => this.registry.set("save", next),
      store: this.registry.get("store"),
      onSfx: (key, save) => playSfx(this, key, save),
      onBack: () => this.scene.start("Town"),
    });

    const cleanup = () => menu.destroy();
    this.events.once("shutdown", cleanup);
    this.events.once("destroy", cleanup);
  }
}
