// HTML HUD for the battle scene: HP/MP/enemy bars, skill and item buttons.
// Sits in the top strip of #ui; the quiz panel (z-index 20) covers only the lower part.
const CSS = `
.bh{position:absolute;left:0;right:0;top:0;z-index:10;padding:6px 8px;box-sizing:border-box;font:13px/1.3 'Noto Sans JP', 'Noto Sans CJK JP', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'BIZ UDPGothic', 'Meiryo', system-ui, sans-serif;color:#f4f7ff;background:rgba(10,14,28,.88);border-bottom:2px solid #e6eeff}
.bh-bars{display:flex;gap:6px}.bh-bar{flex:1;min-width:0}
.bh-track{height:8px;background:#222a44;border:1px solid #0b0f1c}.bh-fill{height:100%;transition:width .3s}
.bh-btns{display:flex;gap:4px;margin-top:5px}
.bh-btns button{flex:1;min-width:0;min-height:36px;padding:2px;border:1px solid #7d8ec4;border-radius:4px;background:#1f2744;color:#f4f6ff;font:inherit;font-size:11px}
.bh-btns button:disabled{opacity:.35}
.bh-combo{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:12px}
.bh-pips{display:flex;gap:3px}.bh-pip{width:14px;height:8px;border:1px solid #ffd76a;background:#222a44}
.bh-pip.on{background:#ffd76a;box-shadow:0 0 4px #ffb347}
.bh-combo.ready .bh-pip{animation:bh-glow .5s ease-in-out infinite alternate}
@keyframes bh-glow{to{background:#fff27a}}
.bh-err{position:absolute;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;background:rgba(10,14,28,.95);color:#fff;text-align:center;font:14px/1.5 sans-serif}
.bh-err button{min-height:44px;padding:0 24px;font-size:16px}
`;
const SKILLS = [["eliminate", "消す(MP2)"], ["detail", "出典"], ["retry", "再挑戦(MP2)"]];
const ITEMS = [["potion", "ポーション"], ["water", "魔法の水"], ["elixir", "エリクサー"]];

const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls ?? "", textContent: text ?? "" });

function ensureStyle() {
  if (!document.getElementById("bh-style")) document.head.append(Object.assign(el("style", "", CSS), { id: "bh-style" }));
}

function bar(label, color) {
  const box = el("div", "bh-bar"), text = el("div"), track = el("div", "bh-track"), fill = el("div", "bh-fill");
  fill.style.background = color;
  track.append(fill);
  box.append(text, track);
  return { box, set: (t, v, max) => { text.textContent = `${label} ${t}`; fill.style.width = `${max ? (100 * v) / max : 0}%`; } };
}

/** @param {{onSkill:(id:string)=>void,onItem:(id:string)=>void}} h */
export function createHud({ onSkill, onItem, comboMax = 3 }) {
  const ui = document.getElementById("ui");
  if (!ui) throw new Error("battleHud: #ui element not found");
  ensureStyle();
  const root = el("div", "bh");
  const hp = bar("HP", "#5fd37a"), mp = bar("MP", "#5aa0ff"), foe = bar("", "#ff6b6b");
  const bars = el("div", "bh-bars");
  bars.append(hp.box, mp.box, foe.box);
  const btns = el("div", "bh-btns"), buttons = {};
  for (const [id, label] of SKILLS) buttons[id] = Object.assign(el("button", "", label), { onclick: () => onSkill(id) });
  for (const [id, label] of ITEMS) buttons[id] = Object.assign(el("button", "", label), { onclick: () => onItem(id) });
  btns.append(...Object.values(buttons));
  // combo gauge: fills one pip per correct answer in a row; full = a companion's special move
  const combo = el("div", "bh-combo"), pips = el("div", "bh-pips"), comboText = el("span");
  const pipEls = Array.from({ length: comboMax }, () => el("div", "bh-pip"));
  pips.append(...pipEls);
  combo.append(el("span", "", "コンボ"), pips, comboText);
  root.append(bars, combo, btns);
  ui.append(root);

  return {
    /** busy = true disables every button (explanation / effects on screen). */
    update({ hero, enemy, items, canRetry, busy, combo: n = 0 }) {
      pipEls.forEach((p, i) => p.classList.toggle("on", i < n));
      combo.classList.toggle("ready", n >= comboMax - 1);
      comboText.textContent = n >= comboMax - 1 ? "つぎ せいかいで ひっさつ!" : "";
      hp.set(`${hero.hp}/${hero.maxHp}`, hero.hp, hero.maxHp);
      mp.set(`${hero.mp}/${hero.maxMp}`, hero.mp, hero.maxMp);
      foe.set(`${enemy.name} ${enemy.hp}`, enemy.hp, enemy.maxHp);
      const on = {
        eliminate: hero.mp >= 2, detail: true, retry: hero.mp >= 2 && canRetry,
        potion: items.potion > 0 && hero.hp < hero.maxHp, water: items.water > 0 && hero.mp < hero.maxMp,
        elixir: items.elixir > 0 && (hero.hp < hero.maxHp || hero.mp < hero.maxMp),
      };
      buttons.elixir.hidden = !(items.elixir > 0); // rare: only shown once found
      for (const [id, b] of Object.entries(buttons)) {
        b.disabled = busy || !on[id];
        if (ITEMS.some(([i]) => i === id)) b.textContent = `${ITEMS.find(([i]) => i === id)[1]}×${items[id] ?? 0}`;
      }
    },
    destroy: () => root.remove(),
  };
}

/** Full-screen reason + retry button. Resolves when the player taps retry. */
export function showErrorBox(message, retryLabel = "もう一度ためす") {
  ensureStyle();
  const ui = document.getElementById("ui");
  return new Promise((resolve) => {
    const box = el("div", "bh-err"), btn = el("button", "", retryLabel);
    box.append(el("div", "", "問題が起きました"), el("div", "", message), btn);
    btn.onclick = () => { box.remove(); resolve(); };
    ui.append(box);
  });
}
