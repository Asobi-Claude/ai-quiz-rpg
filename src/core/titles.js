// 称号: earned once, kept for good (a later drop in the correct rate does not take a title away).
import { skillKey } from "../contracts.js";
import { MASTER_MIN_ANSWERS, MASTER_RATE, STREAK_MILESTONES } from "./balance.js";
import { DEX_KEYS, dexOf, overcomeCount, seenCount, totalDefeats } from "./dex.js";
import { skillRate } from "./skills.js";
import { diaryOf } from "./diary.js";

// Short field names for "<分野>マスター" (full names are in public/data/meta.json).
const FIELDS = [
  ...[["c1", "AI・ML基礎"], ["c2", "LLMの仕組み"], ["c3", "プロンプト設計"], ["c4", "RAG・エージェント"], ["c5", "評価・運用"], ["c6", "ガバナンス・展開"]]
    .map(([g, short]) => ({ key: skillKey("genai", g), name: `${short}マスター` })),
  ...[["d1", "プロンプト"], ["d2", "品質管理"], ["d3", "モデル選択"], ["d4", "ワークフロー"], ["d5", "知識管理"], ["d6", "ガバナンス"]]
    .map(([g, short]) => ({ key: skillKey("ccao-f", g), name: `CCAO-F ${short}マスター` })),
  ...[["d1", "エージェント"], ["d2", "アプリ統合"], ["d3", "Claude Code"], ["d4", "評価・テスト"], ["d5", "モデル最適化"], ["d6", "プロンプト"], ["d7", "セキュリティ"], ["d8", "ツール・MCP"]]
    .map(([g, short]) => ({ key: skillKey("ccdv-f", g), name: `CCDV-F ${short}マスター` })),
];

const STREAK_NAMES = { 3: "みっかぼうずを こえて", 7: "いっしゅうかんの たびびと", 14: "にしゅうかんの たびびと", 30: "ひとつきの ゆうしゃ", 60: "ふたつきの ゆうしゃ", 100: "ひゃくにちの でんせつ" };

const mastered = (save, key) => (save.recent[key] ?? []).length >= MASTER_MIN_ANSWERS && skillRate(save, key) >= MASTER_RATE;

/** All titles in display order: { id, name, desc, test(save) }. */
export const TITLES = [
  { id: "first-win", name: "はじめの いっぽ", desc: "モンスターを はじめて たおす", test: (s) => totalDefeats(s) >= 1 },
  { id: "hunter", name: "モンスターハンター", desc: "モンスターを 50体 たおす", test: (s) => totalDefeats(s) >= 50 },
  { id: "mimic", name: "ミミックハンター", desc: "ミミックを たおす", test: (s) => (dexOf(s).monsters["monster-mimic"] ?? 0) >= 1 },
  { id: "boss", name: "ボスキラー", desc: "ボスを たおす", test: (s) => Object.values(s.clears).some((c) => c.boss) },
  { id: "true-form", name: "しんのすがたを みた者", desc: "第2形態の ボスを たおす", test: (s) => DEX_KEYS.some((k) => k.endsWith("-2") && dexOf(s).monsters[k] > 0) },
  { id: "dex-half", name: "ずかん はんぶん", desc: "ずかんの モンスターを 半分 みつける", test: (s) => seenCount(s) * 2 >= DEX_KEYS.length },
  { id: "dex-full", name: "ずかん コンプリート", desc: "ずかんの モンスターを ぜんぶ みつける", test: (s) => seenCount(s) === DEX_KEYS.length },
  { id: "combo", name: "コンボマスター", desc: "ひっさつわざを 10回 だす", test: (s) => dexOf(s).specials >= 10 },
  { id: "overcome-10", name: "にがて こくふく", desc: "まえに まちがえた問題を 10問 せいかいする", test: (s) => overcomeCount(s) >= 10 },
  { id: "overcome-50", name: "ふくしゅうの たつじん", desc: "まえに まちがえた問題を 50問 せいかいする", test: (s) => overcomeCount(s) >= 50 },
  ...STREAK_MILESTONES.map((n) => ({
    id: `streak-${n}`, name: STREAK_NAMES[n] ?? `${n}にち れんぞく`, desc: `冒険日誌で ${n}日 れんぞく`,
    test: (s) => (diaryOf(s).best ?? 0) >= n,
  })),
  ...FIELDS.map((f) => ({
    id: `master:${f.key}`, name: f.name, field: f.key,
    desc: `直近${MASTER_MIN_ANSWERS}問以上で 正答率${Math.round(MASTER_RATE * 100)}%以上`,
    test: (s) => mastered(s, f.key),
  })),
];

export const titleById = (id) => TITLES.find((t) => t.id === id);

/** Adds every newly met title. @returns {{save, gained: typeof TITLES}} (same save object when nothing is new) */
export function awardTitles(save) {
  const have = new Set(save.titles ?? []);
  const gained = TITLES.filter((t) => !have.has(t.id) && t.test(save));
  if (!gained.length) return { save, gained };
  return { save: { ...save, titles: [...have, ...gained.map((t) => t.id)] }, gained };
}
