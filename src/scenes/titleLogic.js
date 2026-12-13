// Title screen: the companions won so far, and the monsters that wander past behind them.
// Pure (no Phaser) so it can be unit tested; Title.js only draws what these return.
import { COMPANION_IDS } from "../contracts.js";

/** Top edge of the first button (y 480, 56px tall): nobody stands lower than this. */
export const BUTTON_TOP = 452;
/** The front of the group stands here; monsters cross further back (higher on screen). */
export const FRONT_Y = 352;
export const MAX_MATES = 6;

const F = (x) => ({ x, y: FRONT_Y, scale: 1.6 });
const M = (x) => ({ x, y: 330, scale: 1.35 });
const B = (x) => ({ x, y: 300, scale: 1.15 });
/**
 * Where n companions stand, centred on the road; the first one listed is the first to have joined
 * and stands in front, later ones further back (smaller, higher, drawn behind).
 */
export const LAYOUTS = [
  [],
  [F(195)],
  [F(145), F(245)],
  [F(195), M(112), M(278)],
  [F(150), F(240), M(68), M(322)],
  [F(195), M(118), M(272), B(48), B(342)],
  [F(150), F(240), M(70), M(320), B(110), B(280)],
];

/** Companions in the party, in the order they joined; ignores unknown ids and duplicates (old or edited saves). */
export function titleParty(save) {
  const party = Array.isArray(save?.party) ? save.party : [];
  return [...new Set(party)].filter((id) => COMPANION_IDS.includes(id)).slice(0, MAX_MATES);
}

/** Where each companion stands on the title screen. Empty for a new save. Depth: front rows are drawn over back rows. */
export function mateLineup(save) {
  const ids = titleParty(save);
  const slots = LAYOUTS[ids.length];
  return ids.map((id, i) => ({ id, ...slots[i], depth: slots[i].y === FRONT_Y ? 9 : slots[i].y >= 330 ? 8 : 7 }));
}

/** What a tap on the empty screen does: continue an unfinished run, otherwise open today's quest. */
export const primaryAction = (save) => (save?.run ? "continue" : "quest");

/**
 * Monsters that cross the background. lane: ground = walk along the far grass, sky = flap across the sky,
 * float = drift (ghost). facesRight: which way the art looks (null = faces the viewer, never flipped).
 */
export const CROSSERS = {
  slime: { key: "monster-slime", lane: "ground", facesRight: null },
  rat: { key: "monster-rat", lane: "ground", facesRight: true },
  crab: { key: "monster-crab", lane: "ground", facesRight: null },
  spider: { key: "monster-spider", lane: "ground", facesRight: null },
  bat: { key: "monster-bat", lane: "sky", facesRight: null },
  ghost: { key: "monster-ghost", lane: "float", facesRight: false },
};
const KINDS = Object.keys(CROSSERS);
const LANE_Y = { ground: [300, 316], sky: [175, 235], float: [250, 280] };
const SCALE = { ground: 0.55, sky: 0.6, float: 0.6 };
/** Seconds between two crossers, and how many may be on screen at once. */
export const CROSS_GAP_MS = [2600, 4800];
export const CROSS_MAX = 2;

/** A different kind from the last one, so the same monster never walks by twice in a row. */
export function pickCrosser(rng, last = null) {
  const pool = KINDS.filter((k) => k !== last);
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

/** Start and end just off screen, a random height in the lane, 6-9 s to cross; flipped to face the way it walks. */
export function crosserPath(kind, rng, width = 390) {
  const c = CROSSERS[kind];
  const right = rng() < 0.5;
  const [y0, y1] = LANE_Y[c.lane];
  const scale = SCALE[c.lane];
  const half = 32 * scale + 4;
  return {
    key: c.key,
    lane: c.lane,
    scale,
    fromX: right ? -half : width + half,
    toX: right ? width + half : -half,
    y: Math.round(y0 + rng() * (y1 - y0)),
    duration: Math.round(6000 + rng() * 3000),
    flipX: c.facesRight !== null && c.facesRight !== right,
  };
}

/** Delay before the next crosser. */
export const nextGap = (rng) => Math.round(CROSS_GAP_MS[0] + rng() * (CROSS_GAP_MS[1] - CROSS_GAP_MS[0]));
