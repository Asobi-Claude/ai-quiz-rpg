// Treasure chest art, drawn in code (no new image files to license). 16x14 pixel maps, 4x scaled.
const PALETTE = { k: 0x3a1f0a, b: 0x8b4a1c, l: 0xb8692a, g: 0xffd23f, G: 0xc99a1a, d: 0x2a1405, y: 0xfff27a };
const CLOSED = [
  "..kkkkkkkkkkkk..",
  ".kllllllllllllk.",
  "kbbbbbbbbbbbbbbk",
  "kbbbbbbbbbbbbbbk",
  "kggggggggggggggk",
  "kbbbbbbGGbbbbbbk",
  "kkkkkkkgGkkkkkkk",
  "kbbbbbbgGbbbbbbk",
  "kllllllGGllllllk",
  "kbbbbbbbbbbbbbbk",
  "kggggggggggggggk",
  "kbbbbbbbbbbbbbbk",
  "kbbbbbbbbbbbbbbk",
  "kkkkkkkkkkkkkkkk",
];
const OPEN = [
  "..kkkkkkkkkkkk..",
  ".kllllllllllllk.",
  "kggggggggggggggk",
  "kkkkkkkkkkkkkkkk",
  "kdydddyddydddydk",
  "kyyydyyydyyydyyk",
  "kkkkkkkkkkkkkkkk",
  "kbbbbbbgGbbbbbbk",
  "kllllllGGllllllk",
  "kbbbbbbbbbbbbbbk",
  "kggggggggggggggk",
  "kbbbbbbbbbbbbbbk",
  "kbbbbbbbbbbbbbbk",
  "kkkkkkkkkkkkkkkk",
];
const PX = 4;

function draw(scene, key, rows) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (PALETTE[c] === undefined) return;
    g.fillStyle(PALETTE[c], 1).fillRect(x * PX, y * PX, PX, PX);
  }));
  g.generateTexture(key, 16 * PX, rows.length * PX);
  g.destroy();
}

/** Adds the "chest-closed" / "chest-open" textures once (safe to call from any scene). */
export function ensureChestTextures(scene) {
  draw(scene, "chest-closed", CLOSED);
  draw(scene, "chest-open", OPEN);
}
