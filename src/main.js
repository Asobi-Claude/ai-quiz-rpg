import Phaser from "phaser";
import { scenes } from "./scenes/index.js";

export const GAME_WIDTH = 390;
export const GAME_HEIGHT = 844;

new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: "#222222",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: scenes,
});
