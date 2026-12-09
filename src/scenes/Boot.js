// T8: load assets, open the store, wait for the font. Never starts with an empty save on failure.
import Phaser from "phaser";
import manifest from "../../assets/manifest.json";
import { openStore } from "../store/store.js";
import { createSave } from "../contracts.js";
import { fitHero } from "../core/progress.js";

// same as main.js (importing main.js here would be circular)
export const GAME_WIDTH = 390;
// Dot font only for big headings; everything else uses the device gothic font for readability.
export const FONT = `"${manifest.font.family}", sans-serif`;
export const UI_FONT = "'Noto Sans JP', 'Noto Sans CJK JP', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'BIZ UDPGothic', 'Meiryo', system-ui, sans-serif";
export const txt = (scene, x, y, s, size = 16, color = "#ffffff") =>
  scene.add.text(x, y, s, {
    fontFamily: size >= 24 ? FONT : UI_FONT, fontSize: `${size}px`, color, align: "center", wordWrap: { width: GAME_WIDTH - 40 },
    // white text sits on a dark band so it reads over any background; dark text (on buttons) is bold
    ...(color === "#ffffff" ? { backgroundColor: "rgba(10,14,28,0.78)", padding: { x: 10, y: 5 } } : { fontStyle: "bold" }),
  }).setOrigin(0.5);

/** Button from the manifest image + label. */
export function button(scene, x, y, label, onClick, { w = 280, h = 56, key = "ui-button", size = 18, tint } = {}) {
  const img = scene.add.image(x, y, key).setDisplaySize(w, h).setInteractive({ useHandCursor: true });
  if (tint) img.setTint(tint); // recolor the existing parchment art (no new images)
  const t = txt(scene, x, y, label, size, "#222222");
  img.on("pointerdown", () => { img.setTexture(`${key}-pressed`); });
  img.on("pointerout", () => { img.setTexture(key); });
  img.on("pointerup", () => { img.setTexture(key); onClick(); });
  return [img, t];
}

export default class Boot extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload() {
    this.msg = txt(this, GAME_WIDTH / 2, 400, "よみこみ中...", 18);
    const { images, sprites, sfx } = manifest;
    for (const [k, p] of Object.entries(images)) this.load.image(k, p);
    for (const [k, s] of Object.entries(sprites)) this.load.spritesheet(k, s.path, { frameWidth: s.frameWidth, frameHeight: s.frameHeight });
    for (const [k, p] of Object.entries(sfx)) this.load.audio(k, p);
  }

  create() {
    this.start();
  }

  async start() {
    this.retryUi?.forEach((o) => o.destroy());
    this.msg.setText("よみこみ中...");
    try {
      const f = new FontFace(manifest.font.family, `url(${manifest.font.path})`);
      document.fonts.add(await f.load());
    } catch { /* fall back to system font; not fatal */ }
    try {
      const store = await openStore();
      const save = fitHero((await store.load()) ?? createSave(Date.now())); // raises max HP/MP of old saves to the level formula
      this.registry.set("store", store);
      this.registry.set("save", save);
      this.scene.start("Title");
    } catch (e) {
      this.msg.setText(`ほぞんデータを\nひらけませんでした\n\n${e?.message || e}`).setPosition(GAME_WIDTH / 2, 340);
      this.retryUi = button(this, GAME_WIDTH / 2, 560, "もういちど", () => this.start());
    }
  }
}
