// Title screen: companions on the road, monsters crossing behind, tap-anywhere start.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createSave, COMPANION_IDS } from "../../src/contracts.js";
import {
  BUTTON_TOP, FRONT_Y, LAYOUTS, titleParty, mateLineup, primaryAction,
  CROSSERS, pickCrosser, crosserPath, nextGap, CROSS_GAP_MS,
} from "../../src/scenes/titleLogic.js";

const manifest = JSON.parse(readFileSync("assets/manifest.json", "utf8"));
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

describe("companions on the title screen", () => {
  it("a new save shows nobody yet", () => {
    expect(mateLineup(createSave(0))).toEqual([]);
  });

  it("an old save without a party still opens", () => {
    const { party, ...old } = createSave(0);
    expect(titleParty(old)).toEqual([]);
    expect(titleParty(null)).toEqual([]);
  });

  it("companions stand in the order they joined, closest first", () => {
    const save = { ...createSave(0), party: ["mate-d3", "mate-d1"] };
    const line = mateLineup(save);
    expect(line.map((m) => m.id)).toEqual(["mate-d3", "mate-d1"]);
    expect(line[0]).toMatchObject(LAYOUTS[2][0]);
    expect(line[1]).toMatchObject(LAYOUTS[2][1]);
  });

  it("ignores unknown ids and duplicates", () => {
    const save = { ...createSave(0), party: ["mate-d2", "nobody", "mate-d2", "mate-d5"] };
    expect(titleParty(save)).toEqual(["mate-d2", "mate-d5"]);
  });

  it("every group size fits on the screen, above the buttons, centred, first one in front", () => {
    for (let n = 1; n <= COMPANION_IDS.length; n++) {
      const line = mateLineup({ ...createSave(0), party: COMPANION_IDS.slice(0, n) });
      expect(line).toHaveLength(n);
      for (const m of line) {
        const half = 32 * m.scale;
        expect(m.x - half).toBeGreaterThanOrEqual(-2);
        expect(m.x + half).toBeLessThanOrEqual(392);
        expect(m.y + half).toBeLessThan(BUTTON_TOP);
        expect(m.depth).toBeLessThanOrEqual(line[0].depth);
      }
      expect(line[0].y).toBe(FRONT_Y);
      const mid = line.reduce((a, m) => a + m.x, 0) / n;
      expect(Math.abs(mid - 195)).toBeLessThanOrEqual(1); // balanced around the middle of the road
      expect(new Set(line.map((m) => `${m.x},${m.y}`)).size).toBe(n);
      for (const m of line) if (m.y < FRONT_Y) expect(m.scale).toBeLessThan(line[0].scale); // further back = smaller
    }
  });
});

describe("tap anywhere to start", () => {
  it("continues an unfinished run, otherwise opens today's quest", () => {
    expect(primaryAction(createSave(0))).toBe("quest");
    expect(primaryAction({ ...createSave(0), run: { locationId: "kingdom", floor: 1 } })).toBe("continue");
  });
});

describe("monsters crossing the background", () => {
  it("only uses monster art that is already in the game", () => {
    for (const c of Object.values(CROSSERS)) expect(manifest.images[c.key]).toBeTruthy();
        for (const id of COMPANION_IDS) expect(manifest.images[id]).toBeTruthy();
  });

  it("never sends the same monster twice in a row", () => {
    for (const r of [0, 0.3, 0.6, 0.999]) {
      for (const last of Object.keys(CROSSERS)) expect(pickCrosser(() => r, last)).not.toBe(last);
    }
    expect(Object.keys(CROSSERS)).toContain(pickCrosser(() => 0.999));
  });

  it("walks from off screen to off screen, facing the way it goes", () => {
    const toRight = crosserPath("rat", seq(0.1, 0.5, 0.5));
    expect(toRight.fromX).toBeLessThan(0);
    expect(toRight.toX).toBeGreaterThan(390);
    expect(toRight.flipX).toBe(false); // the rat art already faces right
    const toLeft = crosserPath("rat", seq(0.9, 0.5, 0.5));
    expect(toLeft.fromX).toBeGreaterThan(390);
    expect(toLeft.toX).toBeLessThan(0);
    expect(toLeft.flipX).toBe(true);
    expect(crosserPath("slime", seq(0.9, 0.5, 0.5)).flipX).toBe(false); // faces the viewer
    expect(crosserPath("ghost", seq(0.1, 0.5, 0.5)).flipX).toBe(true); // ghost art faces left
  });

  it("stays behind the characters and takes a few seconds", () => {
    for (const kind of Object.keys(CROSSERS)) {
      for (const r of [0, 0.999]) {
        const p = crosserPath(kind, () => r);
        expect(p.y).toBeLessThan(FRONT_Y);
        expect(p.duration).toBeGreaterThanOrEqual(6000);
        expect(p.duration).toBeLessThanOrEqual(9000);
      }
    }
    expect(nextGap(() => 0)).toBe(CROSS_GAP_MS[0]);
    expect(nextGap(() => 1)).toBe(CROSS_GAP_MS[1]);
  });
});
