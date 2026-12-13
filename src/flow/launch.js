import { EXAMS } from "../contracts.js";
import { COMPANIONS } from "../core/party.js";
import { awardTitles } from "../core/titles.js";
import { DAILY_GOAL, ELIXIR_PER_MILESTONE, STREAK_MILESTONES } from "../core/balance.js";
import { diaryOf, streakOf, todayCount } from "../core/diary.js";
import { showErrorBox } from "../ui/battleHud.js";
import { advance, canResume, finishFloor, kindOf, nextBattle, startRun } from "./dungeon.js";
import { weightsFromMeta } from "./final.js";

let dataP;
const getJson = async (f) => {
  const r = await fetch(`./data/${f}`);
  if (!r.ok) throw new Error(`${f} を読めませんでした (${r.status})`);
  return r.json();
};
export const loadData = () => (dataP ??= Promise.all([getJson("genai-lv1.json"), getJson("meta.json"), ...EXAMS.map((e) => getJson(`${e.id}.json`))])
  .then(([genai, meta, ...banks]) => ({ genai, banks: Object.fromEntries(EXAMS.map((e, i) => [e.id, banks[i]])), weights: weightsFromMeta(meta) }))
  .catch((e) => { dataP = null; throw e; }));

/** Run `fn`; show the reason and wait for a retry tap on failure (never continue silently). */
async function retrying(fn) {
  for (;;) {
    try { return await fn(); } catch (e) { await showErrorBox(e?.message || String(e)); }
  }
}

function summary({ passed, rewards }, run, kind) {
  const lines = [passed ? "クリア!" : "ざんねん…(7割でクリア)", `せいかい ${run.correct}/${run.qIds.length}`];
  if (kind === "field") return [...lines.slice(1), "けいけんちを つんだ!"];
  if (kind === "review") return [lines[1], "まものたちは ふたたび ねむった"];
  lines.push(`けいけんち +${rewards.exp}  ${rewards.gold}G`);
  for (const [k, n] of Object.entries(rewards.items)) if (n) lines.push(`${k === "potion" ? "ポーション" : "まほうの水"} ×${n}`);
  rewards.joined.forEach((id) => lines.push(`${COMPANIONS[id].name} が なかまになった!`));
  if (passed && kind === "boss" && run.locationId === "kingdom") lines.push("ダンジョンが ひらいた!");
  const i = EXAMS.findIndex((e) => run.locationId === `${e.id}-final`);
  if (passed && kind === "final") lines.push(`${EXAMS[i].code} せいは おめでとう!`);
  if (passed && kind === "final" && EXAMS[i + 1]) lines.push(`${EXAMS[i + 1].code} の ダンジョンが ひらいた!`);
  return lines;
}

/** Diary lines for the result: today's goal met during this run, and the streak's new best. */
export function diaryLines(before, after, now) {
  const lines = [];
  const was = todayCount(before, now), is = todayCount(after, now);
  if (was < DAILY_GOAL && is >= DAILY_GOAL) lines.push(`きょうの もくひょう たっせい! れんぞく ${streakOf(diaryOf(after), now).days}日`);
  const b0 = diaryOf(before).best ?? 0, b1 = diaryOf(after).best ?? 0;
  const reached = STREAK_MILESTONES.filter((m) => m > b0 && m <= b1).length;
  if (reached) lines.push(`${b1}日 れんぞくの ごほうび: エリクサー×${reached * ELIXIR_PER_MILESTONE}`);
  return lines;
}

/**
 * Start (or resume) a floor / boss / final / field / review in the Battle scene. Saves the new run first.
 * returnTo: the scene to go back to afterwards (Battle's default is the town).
 */
export async function enter(scene, locationId, floor, returnTo) {
  const store = scene.registry.get("store");
  const data = await retrying(loadData);
  let save = scene.registry.get("save");
  const kind = kindOf(locationId, floor);
  const r = save.run;
  if (!(r && r.locationId === locationId && r.floor === floor && canResume(save, data))) {
    save = await retrying(async () => {
      const next = startRun(save, locationId, kind, floor, Date.now(), Math.random, data);
      await store.save(next);
      return next;
    });
    scene.registry.set("save", save);
  }
  const atStart = save;
  scene.scene.start("Battle", {
    locationId, floor, kind, returnTo,
    nextBattle: (s) => nextBattle(s, data, Math.random),
    onAnswered: (s, { correct, q, damage }) => advance(s, q, correct, damage),
    onFinish: (s, { defeated }) => {
      const out = defeated || !s.run
        ? { save: { ...s, run: null }, lines: defeated ? ["やられてしまった…", "きろくは のこっているよ"] : ["おつかれさま"] }
        : (() => { const run = s.run, res = finishFloor(s, Date.now()); return { save: res.save, lines: summary(res, run, kind) }; })();
      const t = awardTitles(out.save); // titles from this run (defeats, bosses, overcome questions, mastery)
      return { save: t.save, lines: [...out.lines, ...diaryLines(atStart, t.save, Date.now()), ...t.gained.map((x) => `しょうごう「${x.name}」を てにいれた!`)] };
    },
  });
}
