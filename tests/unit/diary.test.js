import { describe, it, expect } from "vitest";
import { createSave } from "../../src/contracts.js";
import { dayKey, recordDiary, streakOf, weekOf, weekView, todayCount } from "../../src/core/diary.js";
import { awardTitles } from "../../src/core/titles.js";
import { validateSave } from "../../src/store/validate.js";

// 2026-12-07 is a Monday. Noon local time, so day math never crosses midnight.
const at = (d) => new Date(2026, 11, d, 12).getTime();
const day = (d) => dayKey(at(d));
const diary = (counts) => ({ log: Object.fromEntries(Object.entries(counts).map(([d, n]) => [day(Number(d)), n])), best: 0 });

describe("adventure diary", () => {
  it("day keys use the local calendar and weeks start on Monday", () => {
    expect(day(9)).toBe("2026-12-09");
    expect(weekOf("2026-12-13")).toBe("2026-12-07");
    expect(weekOf("2026-12-14")).toBe("2026-12-14");
  });
  it("counts days with 3+ answers; today not done yet does not break the streak", () => {
    expect(streakOf(diary({ 7: 3, 8: 5, 9: 3 }), at(9)).days).toBe(3);
    expect(streakOf(diary({ 7: 3, 8: 5, 9: 1 }), at(9)).days).toBe(2);
    expect(streakOf(diary({ 7: 3, 8: 2 }), at(8)).days).toBe(1); // 2 answers today: not yet
  });
  it("one missed day a week is kept by the charm; a second one breaks the streak", () => {
    const one = streakOf(diary({ 7: 3, 9: 3, 10: 3 }), at(10));
    expect(one.days).toBe(3);
    expect(one.covered).toEqual([day(8)]);
    expect(one.charmLeft).toBe(false);
    expect(streakOf(diary({ 7: 3, 10: 3, 11: 3 }), at(11)).days).toBe(2); // 8th and 9th missed, same week
  });
  it("the charm does not reach before the first goal day", () => {
    const s = streakOf(diary({ 8: 1, 9: 3 }), at(9));
    expect(s).toEqual({ days: 1, covered: [], charmLeft: true });
  });
  it("this week's view: done, charm, miss, today, future", () => {
    expect(weekView(diary({ 7: 3, 9: 3, 10: 1 }), at(10))).toEqual(["done", "charm", "done", "today", "future", "future", "future"]);
  });
  it("recordDiary counts each answer, keeps the best streak and pays an elixir at 3 days", () => {
    let s = createSave(0);
    for (const d of [7, 8, 9]) for (let i = 0; i < 3; i++) s = recordDiary(s, at(d));
    expect(todayCount(s, at(9))).toBe(3);
    expect(s.diary.best).toBe(3);
    expect(s.items.elixir).toBe(1);
    expect(awardTitles(s).gained.map((t) => t.id)).toContain("streak-3");
    expect(() => validateSave(s)).not.toThrow();
  });
  it("old saves without a diary still work", () => {
    const { diary: _, ...old } = createSave(0);
    expect(todayCount(old, at(9))).toBe(0);
    expect(recordDiary(old, at(9)).diary.log[day(9)]).toBe(1);
  });
  it("validate rejects a broken diary", () => {
    expect(() => validateSave({ ...createSave(0), diary: { log: { x: "a" }, best: 0 } })).toThrow();
  });
});
