import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const PUBLIC_DIR = path.join(ROOT, "public");
const MANIFEST_PATH = path.join(ROOT, "assets", "manifest.json");
const CREDITS_PATH = path.join(ROOT, "CREDITS.md");

function loadManifest() {
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
}

/** Collect every { kind, key, assetPath } entry declared in manifest.json. */
function collectEntries(manifest) {
  const entries = [];
  for (const [key, assetPath] of Object.entries(manifest.images ?? {})) {
    entries.push({ kind: "image", key, assetPath });
  }
  for (const [key, spec] of Object.entries(manifest.sprites ?? {})) {
    entries.push({ kind: "sprite", key, assetPath: spec?.path, spec });
  }
  for (const [key, assetPath] of Object.entries(manifest.sfx ?? {})) {
    entries.push({ kind: "sfx", key, assetPath });
  }
  entries.push({
    kind: "font",
    key: "font",
    assetPath: manifest.font?.path,
    family: manifest.font?.family,
  });
  return entries;
}

/** Resolve a manifest path ("./assets/..." or "assets/...") to public/. */
function resolvePublicPath(assetPath) {
  const clean = assetPath.replace(/^\.\//, "");
  return path.join(PUBLIC_DIR, clean);
}

describe("assets manifest and CREDITS", () => {
  it("has the required contract shape and required keys", () => {
    const m = loadManifest();
    expect(m).toHaveProperty("images");
    expect(m).toHaveProperty("sprites");
    expect(m).toHaveProperty("sfx");
    expect(m).toHaveProperty("font");
    expect(typeof m.font.family).toBe("string");
    expect(m.font.family.length).toBeGreaterThan(0);
    expect(typeof m.font.path).toBe("string");
    expect(m.font.path.length).toBeGreaterThan(0);

    const imageKeys = Object.keys(m.images);
    // Backgrounds: kingdom, field, town, 6 dungeons, final boss
    const requiredBgs = [
      "bg-kingdom",
      "bg-field",
      "bg-town",
      "bg-ccao-f-d1",
      "bg-ccao-f-d2",
      "bg-ccao-f-d3",
      "bg-ccao-f-d4",
      "bg-ccao-f-d5",
      "bg-ccao-f-d6",
      "bg-ccao-f-final",
    ];
    for (const k of requiredBgs) {
      expect(imageKeys, `missing background key ${k}`).toContain(k);
    }

    // Monsters: at least 6 total including at least 2 bosses
    const monsterKeys = imageKeys.filter((k) => k.startsWith("monster-"));
    const bossKeys = imageKeys.filter((k) => k.startsWith("boss-"));
    expect(bossKeys.length).toBeGreaterThanOrEqual(2);
    expect(monsterKeys.length + bossKeys.length).toBeGreaterThanOrEqual(6);

    // Hero & town buildings & UI
    const requiredImages = [
      "hero",
      "building-shop",
      "building-tavern",
      "building-dungeon",
      "ui-bar-bg",
      "ui-hp-fill",
      "ui-mp-fill",
      "ui-button",
      "ui-panel",
    ];
    for (const k of requiredImages) {
      expect(imageKeys, `missing image key ${k}`).toContain(k);
    }

    // SFX: 6 required keys
    const requiredSfx = ["correct", "wrong", "hit", "levelup", "buy", "click"];
    for (const k of requiredSfx) {
      expect(m.sfx, `missing sfx key ${k}`).toHaveProperty(k);
    }
  });

  it("every path in manifest.json exists under public/ and is non-empty", () => {
    const m = loadManifest();
    const entries = collectEntries(m);
    expect(entries.length).toBeGreaterThan(10);

    for (const entry of entries) {
      expect(entry.assetPath, `empty path for ${entry.key}`).toBeTruthy();
      expect(
        entry.assetPath.startsWith("./assets/"),
        `path for ${entry.key} should start with "./assets/" for GitHub Pages base "./"`,
      ).toBe(true);

      const fullPath = resolvePublicPath(entry.assetPath);
      expect(fs.existsSync(fullPath), `missing file: ${fullPath}`).toBe(true);
      const stat = fs.statSync(fullPath);
      expect(stat.size, `empty file: ${fullPath}`).toBeGreaterThan(0);

      if (entry.kind === "sprite") {
        expect(Number.isInteger(entry.spec.frameWidth) && entry.spec.frameWidth > 0).toBe(true);
        expect(Number.isInteger(entry.spec.frameHeight) && entry.spec.frameHeight > 0).toBe(true);
      }
    }
  });

  it("CREDITS.md documents license name and URL for every asset in manifest.json", () => {
    expect(fs.existsSync(CREDITS_PATH), "CREDITS.md is missing").toBe(true);
    const credits = fs.readFileSync(CREDITS_PATH, "utf8");
    const lines = credits.split(/\r?\n/);

    const m = loadManifest();
    const entries = collectEntries(m);
    const licensePattern = /(CC0\s*1\.0|SIL Open Font License 1\.1|OFL-1\.1)/i;
    const urlPattern = /https:\/\/[^\s|)]+/;
    const companionCreditPattern = /AI生成・NOTES\.md 参照/;
    const redrawCreditPattern = /AI生成・ART_REDRAW_NOTES\.md 参照/;

    for (const entry of entries) {
      const cleanPath = entry.assetPath.replace(/^\.\//, "");
      const matchingLines = lines.filter(
        (line) => line.includes(cleanPath) || line.includes(`\`${entry.key}\``),
      );
      expect(
        matchingLines.length,
        `CREDITS.md missing entry for ${entry.key} (${cleanPath})`,
      ).toBeGreaterThan(0);

      if (entry.assetPath.includes("companions/")) {
        const hasCompanionNote = matchingLines.some((line) =>
          companionCreditPattern.test(line),
        );
        expect(
          hasCompanionNote,
          `CREDITS.md entry for companion ${entry.key} must include "AI生成・NOTES.md 参照"`,
        ).toBe(true);
      } else if (entry.assetPath.endsWith("-v2.png")) {
        expect(
          fs.existsSync(path.join(PUBLIC_DIR, "assets", "ART_REDRAW_NOTES.md")),
          "public/assets/ART_REDRAW_NOTES.md is missing",
        ).toBe(true);
        const hasRedrawNote = matchingLines.some((line) =>
          redrawCreditPattern.test(line),
        );
        expect(
          hasRedrawNote,
          `CREDITS.md entry for AI-redrawn ${entry.key} must include "AI生成・ART_REDRAW_NOTES.md 参照"`,
        ).toBe(true);
      } else {
        const hasLicenseAndUrl = matchingLines.some(
          (line) => licensePattern.test(line) && urlPattern.test(line),
        );
        expect(
          hasLicenseAndUrl,
          `CREDITS.md entry for ${entry.key} must include a redistributable license name and https URL on its row`,
        ).toBe(true);
      }
    }
  });
});
