import Phaser from "phaser";
import { createSave } from "../contracts.js";
import { answer, enemyName, startBattle, useSkill } from "../core/battle.js";
import { useItem } from "../core/economy.js";
import { pickQuestions } from "../core/picker.js";
import { createHud, showErrorBox } from "../ui/battleHud.js";
import { showExplanation, showQuestion } from "../ui/quizPanel.js";
import { afterAnswer, withVitals } from "./battleLogic.js";
import { txt, button, GAME_WIDTH, UI_FONT } from "./Boot.js";
import { lookFor } from "../flow/dungeon.js";

const FX_MS = 900; // one hit effect; whole question stays well under 3 s

/** Run `fn`; on failure show the reason and wait for a retry tap (never continue silently). */
async function retrying(fn) {
  for (;;) {
    try { return await fn(); } catch (e) { await showErrorBox(e?.message || String(e)); }
  }
}

/**
 * Scene data: { locationId, kind, floor, returnTo?="Town",
 *   nextBattle?: (save) => {enemy:{name}, questions:Question[]} | null   // T11's flow.nextBattle
 *   onAnswered?: (save, {correct, q}) => save                             // T11 hook to advance `run`
 *   onFinish?: (save, {defeated}) => {save, lines:string[]} }             // T11: payout after the last enemy
 * Registry: `store` and `save` (set by Boot). With ?debug=1 and no nextBattle: one fixed fight.
 */
export default class Battle extends Phaser.Scene {
  constructor() {
    super("Battle");
  }

  init(data) {
    this.params = data ?? {};
    this.dead = false; // scene instances are reused: a stale flag froze the second battle
    this.debugDone = false;
  }

  create() {
    this.cameras.main.setBackgroundColor("#141a30");
    const { bg, tint } = lookFor(this.params.locationId ?? "");
    if (this.textures.exists(bg)) {
      const img = this.add.image(195, 422, bg).setDisplaySize(GAME_WIDTH, 844).setAlpha(0.5);
      if (tint) img.setTint(tint);
    }
    this.enemyView = this.add.image(195, 330, "monster-slime");
    this.hud = createHud({ onSkill: (id) => this.skill(id), onItem: (id) => this.item(id) });
    this.events.once("shutdown", () => { this.hud.destroy(); this.dead = true; });
    this.play().catch((e) => retrying(() => { throw e; })); // unexpected failure: show it, nothing is lost (saved per question)
  }

  async loadSave() {
    let store = this.registry.get("store");
    if (!store) { // only reachable in debug entry; Boot normally provides both
      const { openStore } = await import("../store/store.js");
      store = await retrying(() => openStore());
      this.registry.set("store", store);
    }
    let save = this.registry.get("save");
    if (!save) {
      save = await retrying(() => store.load()); // a load error is shown, never replaced by an empty save
      save ??= createSave(Date.now());
      this.registry.set("save", save);
    }
    return { store, save };
  }

  async debugNext() {
    if (this.debugDone) return null;
    this.debugDone = true;
    const bank = await (await fetch("./data/ccao-f.json")).json();
    const multi = bank.find((q) => q.kind === "multi");
    const qs = [multi, ...pickQuestions(bank, this.save, 2, Math.random, Date.now())];
    return { enemy: { name: enemyName(Math.random, true), sprite: "monster-cyclops" }, questions: qs };
  }

  async play() {
    ({ store: this.store, save: this.save } = await this.loadSave());
    const next = this.params.nextBattle
      ?? (import.meta.env.DEV && new URLSearchParams(location.search).get("debug") === "1" ? () => this.debugNext() : () => null);
    let defeated = false;
    for (let b; !defeated && (b = await next(this.save)); ) defeated = await this.fight(b);
    if (this.dead) return;
    if (this.params.onFinish) {
      const r = this.params.onFinish(this.save, { defeated });
      await this.persist(r.save);
      await this.showResult(r.lines);
      if (this.dead) return;
    }
    this.scene.start(this.params.returnTo ?? "Town", { defeated });
  }

  showResult(lines) {
    this.enemyView.setVisible(false);
    const shade = this.add.rectangle(195, 422, GAME_WIDTH, 844, 0x000000, 0.7);
    const t = txt(this, 195, 330, lines.join("\n"), 20);
    return new Promise((res) => {
      const b = button(this, 195, 620, "もどる", () => { [shade, t, ...b].forEach((o) => o.destroy()); res(); });
    });
  }

  persist(save) {
    this.save = save;
    this.registry.set("save", save);
    return retrying(() => this.store.save(save));
  }

  refresh(busy) {
    const s = this.state;
    this.hud.update({ hero: { ...this.save.hero, hp: s.heroHp, mp: s.mp }, enemy: s.enemy, items: this.save.items, canRetry: !!s.lastWrong, busy });
  }

  async fight(b) {
    this.state = startBattle(this.save, b.enemy, b.questions);
    this.enemyView.setTexture(b.enemy.sprite ?? "monster-slime").setVisible(true).setAlpha(1);
    if (b.enemy.tint) this.enemyView.setTint(b.enemy.tint); else this.enemyView.clearTint();
    this.layoutEnemy();
    this.seeds = new Map();
    while (!this.dead) {
      const { q, selected } = await this.ask();
      const before = this.state;
      const r = answer(before, selected);
      const a = afterAnswer(withVitals(this.save, r.state), q, selected, Date.now());
      this.state = r.state;
      let save = a.save;
      if (this.params.onAnswered) save = this.params.onAnswered(save, { correct: r.correct, q }) ?? save;
      this.refresh(true);
      await this.persist(withVitals(save, r.state, r.state.heroHp === 0));
      if (!r.correct || before.detail) {
        await showExplanation(q, { correct: r.correct, wrongSelected: selected.filter((i) => !q.answers.includes(i)), detail: before.detail });
      }
      await this.fx(r);
      if (r.finished) return r.state.heroHp === 0;
    }
    return false;
  }

  /** Fit the whole monster between the HUD and the question panel (their height varies per phone and question). */
  layoutEnemy() {
    const cv = this.game.canvas.getBoundingClientRect(), k = cv.height / 844;
    const hud = document.querySelector(".bh")?.getBoundingClientRect().bottom ?? cv.top;
    const panel = document.querySelector(".qp-panel")?.getBoundingClientRect().top;
    const top = Math.max(0, (hud - cv.top) / k) + 12;
    const bottom = panel ? Math.min(844, (panel - cv.top) / k) - 12 : 440;
    const room = Math.max(90, bottom - top), size = Math.min(220, room);
    this.enemyView.setScale(size / Math.max(this.enemyView.width, this.enemyView.height)).setPosition(195, top + room / 2);
  }

  /** Show the current question; skills re-render it (eliminate/retry change what is shown). */
  ask() {
    this.refresh(false);
    return new Promise((resolve) => {
      let gen = 0;
      this.rerender = () => {
        setTimeout(() => this.layoutEnemy(), 0); // after the panel is mounted
        const g = ++gen, q = this.state.questions[this.state.qIdx];
        const key = `${this.state.qIdx}:${q.id}`;
        if (!this.seeds.has(key)) this.seeds.set(key, (Math.random() * 2 ** 31) | 0);
        showQuestion(q, { shuffleSeed: this.seeds.get(key), eliminated: this.state.eliminated, strong: this.state.enemy.strong })
          .then(({ selected }) => { if (g === gen) { this.rerender = null; resolve({ q, selected }); } });
      };
      this.rerender();
    });
  }

  skill(id) {
    if (!this.rerender) return;
    const next = useSkill(this.state, id);
    if (next === this.state) return;
    this.state = next;
    this.refresh(false);
    if (id !== "detail") this.rerender();
  }

  async item(id) {
    if (!this.rerender) return;
    const used = useItem(withVitals(this.save, this.state), id);
    if (used === this.save) return;
    this.state = { ...this.state, heroHp: used.hero.hp, mp: used.hero.mp };
    this.refresh(true);
    await this.persist(used);
    this.refresh(false);
  }

  fx({ correct, critical, damageDealt, damageTaken }) {
    const ex = this.enemyView, txt = correct ? `-${damageDealt}` : `-${damageTaken}`;
    const style = critical // critical damage: bigger, red-orange on a white outline so "more damage" reads at a glance
      ? { fontSize: "68px", color: "#ff4a1c", stroke: "#ffffff", strokeThickness: 7 }
      : { fontSize: "40px", color: correct ? "#ffe066" : "#ff6b6b", stroke: "#000000", strokeThickness: 5 };
    const t = this.add.text(195, correct ? ex.y : 120, txt, { fontFamily: UI_FONT, fontStyle: "bold", ...style }).setOrigin(0.5);
    const extra = [];
    if (critical) { // 会心の一撃: flash, shake, enemy knocked back, sparks, banner (about 1.3 s in total)
      this.cameras.main.flash(180, 255, 255, 230);
      this.cameras.main.shake(260, 0.015 / this.cameras.main.zoom);
      t.setScale(0.4);
      this.tweens.add({ targets: t, scale: 1, duration: 200, ease: "Back.easeOut" });
      this.tweens.add({ targets: ex, y: ex.y - 24, scaleX: ex.scaleX * 0.82, scaleY: ex.scaleY * 0.82, duration: 110, yoyo: true, hold: 120, ease: "Quad.easeOut" });
      for (let i = 0; i < 14; i++) { // star/spark burst from the hit point
        const a = (i / 14) * Math.PI * 2, r = 90 + (i % 3) * 25;
        const s = this.add.text(195, ex.y, i % 2 ? "★" : "✦", { fontSize: `${18 + (i % 3) * 6}px`, color: i % 2 ? "#fff27a" : "#ffb347", stroke: "#7a2a00", strokeThickness: 3 }).setOrigin(0.5);
        this.tweens.add({ targets: s, x: 195 + Math.cos(a) * r, y: ex.y + Math.sin(a) * r, alpha: { value: 0, delay: 350, duration: 350 }, angle: 180, duration: 700, ease: "Cubic.easeOut" });
        extra.push(s);
      }
      const y = Math.min(780, ex.y + ex.displayHeight / 2 + 48); // below the monster: the HUD covers the top, the panel is closed now
      const banner = this.add.text(195, y, "かいしんの いちげき!", { fontFamily: UI_FONT, fontStyle: "bold", fontSize: "30px", color: "#fff27a", stroke: "#7a2a00", strokeThickness: 7, backgroundColor: "rgba(10,14,28,0.6)", padding: { x: 10, y: 4 } }).setOrigin(0.5).setScale(0.3);
      this.tweens.add({ targets: banner, scale: 1, duration: 180, ease: "Back.easeOut" });
      extra.push(banner);
    } else if (correct) this.tweens.add({ targets: ex, alpha: 0.2, yoyo: true, duration: 120, repeat: 2 });
    else this.cameras.main.shake(300, 0.02 / this.cameras.main.zoom);
    this.refresh(true);
    return new Promise((res) => this.time.delayedCall(critical ? FX_MS + 400 : FX_MS, () => { [t, ...extra].forEach((o) => o.destroy()); res(); }));
  }
}
