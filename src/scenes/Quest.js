// きょうのクエスト: the first screen after the title. Shows the adventure diary (streak, this week, today's goal),
// the monsters that came back for review, and one recommended place, so a short session starts with one tap.
import Phaser from "phaser";
import { txt, button, GAME_WIDTH } from "./Boot.js";
import { enter, loadData } from "../flow/launch.js";
import { REVIEW, dueCount } from "../flow/dungeon.js";
import { DAILY_GOAL, REVIEW_QUESTIONS } from "../core/balance.js";
import { diaryOf, streakOf, todayCount, weekView } from "../core/diary.js";
import { WEEKDAYS, recommend, weekMarks } from "./questLogic.js";

export default class Quest extends Phaser.Scene {
  constructor() {
    super("Quest");
  }

  create() {
    const cx = GAME_WIDTH / 2, now = Date.now();
    const save = this.registry.get("save");
    this.add.image(cx, 422, "bg-field").setDisplaySize(GAME_WIDTH, 844);
    this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x0a0e1c, 0.35);
    txt(this, cx, 50, "きょうの クエスト", 26);
    this.diary(save, now);
    this.goal(save, now);
    this.review(save, now);
    this.next(save);
    button(this, cx, 780, "町へ", () => this.scene.start("Town"), { w: 200, h: 48, size: 16 });
  }

  /** Streak and this week's days: ● goal met, ◎ kept by the charm, ・ missed, ○ today (not yet). */
  diary(save, now) {
    const cx = GAME_WIDTH / 2, d = diaryOf(save), s = streakOf(d, now);
    txt(this, cx, 112, s.days ? `冒険日誌  れんぞく ${s.days}日` : "冒険日誌  きょうから はじめよう", 18);
    const marks = weekMarks(weekView(d, now));
    const panel = this.add.rectangle(cx, 178, 330, 72, 0x0a0e1c, 0.78);
    panel.setStrokeStyle(2, 0xd8c08a);
    WEEKDAYS.forEach((w, i) => {
      const x = cx - 135 + i * 45;
      this.add.text(x, 160, w, { fontSize: "14px", color: "#cfd8ff" }).setOrigin(0.5);
      const m = marks[i];
      this.add.text(x, 190, m, { fontSize: "22px", color: m === "●" ? "#ffd75a" : m === "◎" ? "#8ad0ff" : "#ffffff" }).setOrigin(0.5);
    });
    txt(this, cx, 236, s.charmLeft ? "お守り: こんしゅうは のこり1 (休んだ日を1日まもる)" : "お守り: こんしゅうは つかった", 12);
  }

  /** Today's goal: DAILY_GOAL answers make the day count. */
  goal(save, now) {
    const cx = GAME_WIDTH / 2, n = todayCount(save, now), done = n >= DAILY_GOAL;
    txt(this, cx, 290, done ? `きょうの もくひょう たっせい! (${n}もん)` : `きょうの もくひょう  ${n} / ${DAILY_GOAL} もん`, 16);
    const w = 260, x0 = cx - w / 2;
    this.add.rectangle(cx, 322, w, 14, 0x0a0e1c, 0.85).setStrokeStyle(2, 0xd8c08a);
    const fill = Math.min(1, n / DAILY_GOAL) * (w - 4);
    if (fill > 0) this.add.rectangle(x0 + 2, 322, fill, 10, done ? 0xffd75a : 0x7ad07a).setOrigin(0, 0.5);
  }

  /** Monsters that came back: questions whose review date has come. Needs the question data, so it fills in when loaded. */
  review(save, now) {
    const cx = GAME_WIDTH / 2, y = 420;
    const label = txt(this, cx, y, "よみがえった まものを さがしています…", 14);
    loadData().then((data) => {
      if (!this.sys.isActive()) return;
      label.destroy();
      const n = dueCount(save, data, now);
      if (!n) {
        txt(this, cx, y, "よみがえった まものは いない (ふくしゅうは ばっちり)", 14);
        return;
      }
      const fight = Math.min(n, REVIEW_QUESTIONS);
      txt(this, cx, y - 46, `まえに たおした まものが ${n}体 よみがえった!`, 14);
      button(this, cx, y, `ふくしゅうで たおす (${fight}もん)`, () => enter(this, REVIEW, 1, "Quest"), { w: 300, h: 60, size: 17, tint: 0xb8a8ff });
    }).catch(() => {
      if (this.sys.isActive()) label.setText("もんだいを よみこめませんでした");
    });
  }

  /** One recommended place: resume the unfinished run, or the next floor / boss not cleared yet. */
  next(save) {
    const cx = GAME_WIDTH / 2, y = 560, r = recommend(save);
    txt(this, cx, y - 50, "おすすめの ぼうけん", 14);
    if (!r) {
      txt(this, cx, y, "すべて クリア! 修行の野や ふくしゅうで うでを みがこう", 14);
      return;
    }
    const go = button(this, cx, y, r.label, () => enter(this, r.locationId, r.floor, "Quest"), { w: 320, h: 64, size: r.label.length > 16 ? 15 : 18, tint: 0xffb340 });
    this.tweens.add({ targets: go, scaleX: "*=1.04", scaleY: "*=1.04", yoyo: true, repeat: -1, duration: 700, ease: "Sine.easeInOut" });
  }
}
