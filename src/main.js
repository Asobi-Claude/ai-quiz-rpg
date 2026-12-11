import Phaser from "phaser";
import { scenes } from "./scenes/index.js";

export const GAME_WIDTH = 390;
export const GAME_HEIGHT = 844;

// Draw at the screen's real pixel density: the game keeps its 390x844 layout, but the canvas has
// R times more pixels and every camera zooms by R. Otherwise the browser stretches a 390x844 canvas ~3x on phones and text looks coarse.
// Capped at 3 to stay light.
const R = Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio * Math.min(innerWidth / GAME_WIDTH, innerHeight / GAME_HEIGHT) - 0.01)));

// Every text gets drawn at R too (smooth filter: text is not pixel art).
const factory = Phaser.GameObjects.GameObjectFactory.prototype;
const addText = factory.text;
factory.text = function (x, y, s, style = {}) {
  const t = addText.call(this, x, y, s, { resolution: R, ...style });
  t.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return t;
};

const fit = (scene) => scene.cameras.main?.setZoom(R).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_WIDTH * R,
  height: GAME_HEIGHT * R,
  pixelArt: true, // dot art scales with sharp pixels, never blurred
  backgroundColor: "#222222",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: scenes,
});
game.events.once("ready", () => game.scene.scenes.forEach((s) => {
  s.sys.events.on("start", () => fit(s)); // cameras are rebuilt on every scene start
  if (s.cameras?.main) fit(s);
}));

if (import.meta.env.DEV) import("./debug.js").then((m) => m.installDebug(game));
if (import.meta.env.PROD && "serviceWorker" in navigator) navigator.serviceWorker.register(`./sw.js?v=${__BUILD__}`).catch(() => {}); // offline start + updates
