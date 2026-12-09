import Phaser from "phaser";
import { scenes } from "./scenes/index.js";

export const GAME_WIDTH = 390;
export const GAME_HEIGHT = 844;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: "#222222",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: scenes,
});

if (import.meta.env.DEV) import("./debug.js").then((m) => m.installDebug(game));
if (import.meta.env.PROD && "serviceWorker" in navigator) navigator.serviceWorker.register(`./sw.js?v=${__BUILD__}`).catch(() => {}); // offline start + updates
