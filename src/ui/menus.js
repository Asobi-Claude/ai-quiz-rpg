import "./menus.css";
import { RECENT_MAX, TAVERN_MAX, skillKey } from "../contracts.js";
import { EXP_TO_LEVEL, GENKI_RESTORE_ANSWERS, POTION_HEAL, WATER_MP } from "../core/balance.js";
import { ITEMS, RARE_ITEMS, buy, useItem } from "../core/economy.js";
import { DEX, DEX_KEYS, dexOf, overcomeCount, seenCount } from "../core/dex.js";
import { TITLES } from "../core/titles.js";
import manifest from "../../assets/manifest.json";
import { COMPANIONS, companionPower, tavernPick } from "../core/party.js";
import { skillLevel, skillRate } from "../core/skills.js";
import { genkiValue } from "../core/genki.js";

const OVERLAY_ATTR = "data-menu-overlay";

/** Fallback metadata mirroring public/data/meta.json. */
export const DEFAULT_META = {
  genaiCategories: [
    { id: "c1", name: "AI・機械学習の基礎", short: "AI・ML基礎" },
    { id: "c2", name: "LLMの仕組みと特性", short: "LLMの仕組み" },
    { id: "c3", name: "プロンプトとコンテキスト設計", short: "プロンプト設計" },
    { id: "c4", name: "RAG・エージェント構築", short: "RAG・エージェント" },
    { id: "c5", name: "評価・運用・改善", short: "評価・運用" },
    { id: "c6", name: "ガバナンスと組織展開", short: "ガバナンス・展開" },
  ],
  exams: {
    "ccao-f": {
      code: "CCAO-F",
      name: "Claude Certified Associate - Foundations",
      domains: [
        { domain: 1, ja: "タスク定義とプロンプト", weight: 15 },
        { domain: 2, ja: "出力の評価と品質管理", weight: 20 },
        { domain: 3, ja: "機能・モデル・コンテキストの選択", weight: 15 },
        { domain: 4, ja: "ワークフロー設計と統合", weight: 18 },
        { domain: 5, ja: "設定と知識管理", weight: 15 },
        { domain: 6, ja: "責任ある利用・データ保護・ガバナンス", weight: 17 },
      ],
    },
  },
};

const ITEM_DESCRIPTIONS = {
  potion: `HPを ${POTION_HEAL} かいふくする`,
  water: `MPを ${WATER_MP} かいふくする`,
};

const ITEM_ICONS = {
  potion: "ui-icon-potion.png",
  water: "ui-icon-water.png",
};

/** @type {Map<string, Promise<typeof DEFAULT_META>>} */
const metaCache = new Map();

/**
 * Loads public/data/meta.json (cached) and falls back to DEFAULT_META on failure.
 * @param {string} [assetBase="."]
 * @returns {Promise<typeof DEFAULT_META>}
 */
export function loadMeta(assetBase = ".") {
  const base = assetBase ?? ".";
  if (!metaCache.has(base)) {
    const p = (async () => {
      const urls = base === "." ? ["./data/meta.json", "/data/meta.json"] : [`${base}/data/meta.json`];
      for (const url of urls) {
        try {
          const res = await fetch(url);
          if (res.ok) {
            const json = await res.json();
            if (json && Array.isArray(json.genaiCategories) && json.exams?.["ccao-f"]?.domains) {
              return json;
            }
          }
        } catch {
          // try next or fallback
        }
      }
      return DEFAULT_META;
    })();
    metaCache.set(base, p);
  }
  return metaCache.get(base);
}

/**
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [text]
 * @returns {HTMLElement}
 */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * @param {string} label
 * @param {string} className
 * @param {() => void} onClick
 * @param {{disabled?:boolean}} [opts]
 * @returns {HTMLButtonElement}
 */
function makeBtn(label, className, onClick, opts = {}) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `menu-btn ${className}`.trim();
  btn.textContent = label;
  if (opts.disabled) btn.disabled = true;
  btn.addEventListener("click", onClick);
  return btn;
}

/**
 * @param {string} assetBase
 * @param {string} relPath
 * @returns {string}
 */
function assetUrl(assetBase, relPath) {
  const prefix = assetBase === "" ? "" : (assetBase ?? ".");
  return `${prefix}/assets/${relPath}`;
}

/** Removes any active menu overlay from #ui. */
export function unmountMenu() {
  const ui = document.getElementById("ui");
  if (!ui) return;
  const existing = ui.querySelector(`[${OVERLAY_ATTR}]`);
  if (existing) existing.remove();
}

/**
 * Mounts a fresh menu overlay inside #ui.
 * @param {{fullscreen?:boolean}} [opts]
 * @returns {{overlay:HTMLElement, panel:HTMLElement}}
 */
function mountContainer(opts = {}) {
  const ui = document.getElementById("ui");
  if (!ui) {
    throw new Error("menus: #ui element not found");
  }
  unmountMenu();

  const overlay = document.createElement("div");
  overlay.className = `menu-overlay${opts.fullscreen ? " is-fullscreen" : ""}`;
  overlay.setAttribute(OVERLAY_ATTR, "true");

  const panel = document.createElement("section");
  panel.className = "menu-panel";
  panel.setAttribute("role", "region");
  // Prevent the trailing DOM click from a Phaser canvas pointerup from hitting newly mounted buttons.
  panel.style.pointerEvents = "none";
  setTimeout(() => {
    panel.style.pointerEvents = "";
  }, 80);
  overlay.appendChild(panel);
  ui.appendChild(overlay);
  return { overlay, panel };
}

/**
 * Builds a horizontal progress bar block.
 * @param {{label:string, valueText:string, ratio:number, fillClass:string}} opts
 * @returns {HTMLElement}
 */
function makeBar({ label, valueText, ratio, fillClass }) {
  const wrap = el("div", "menu-bar-row");
  const head = el("div", "menu-bar-head");
  head.appendChild(el("span", "menu-stat-label", label));
  head.appendChild(el("span", "menu-stat-val", valueText));
  const track = el("div", "menu-bar-track");
  const fill = el("div", `menu-bar-fill ${fillClass}`);
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  fill.style.width = `${Math.round(clamped * 100)}%`;
  track.appendChild(fill);
  wrap.appendChild(head);
  wrap.appendChild(track);
  return wrap;
}

/**
 * Builds a companion portrait avatar with fallback badge if the sprite doesn't exist yet.
 * @param {string} companionId
 * @param {string} assetBase
 * @param {boolean} locked
 * @returns {HTMLElement}
 */
function makeMateAvatar(companionId, assetBase, locked) {
  const box = el("div", "menu-mate-avatar");
  const num = companionId.slice(-1);
  if (locked) {
    const img = document.createElement("img");
    img.src = assetUrl(assetBase, "ui/ui-icon-lock.png");
    img.alt = "未加入";
    img.onerror = () => {
      img.remove();
      box.textContent = "鍵";
    };
    box.appendChild(img);
    return box;
  }

  const img = document.createElement("img");
  img.src = assetUrl(assetBase, `companions/${companionId}-face.png`);
  img.alt = COMPANIONS[companionId]?.name ?? companionId;
  img.onerror = () => {
    img.remove();
    box.textContent = `D${num}`;
  };
  box.appendChild(img);
  return box;
}

/**
 * @param {number} genki
 * @returns {string}
 */
function genkiFillClass(genki) {
  if (genki >= 80) return "menu-bar-fill--genki-high";
  if (genki >= 50) return "menu-bar-fill--genki-mid";
  return "menu-bar-fill--genki-low";
}

/**
 * @param {number} ts
 * @returns {string}
 */
function formatTime(ts) {
  if (!Number.isFinite(ts) || ts <= 0) return "未記録";
  try {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  } catch {
    return String(ts);
  }
}

/**
 * @param {number} ts
 * @returns {string}
 */
function fileDateStamp(ts) {
  const d = new Date(Number.isFinite(ts) ? ts : Date.now());
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

/**
 * Renders an error banner with optional retry/cancel buttons.
 * @param {{kind:"info"|"success"|"warning"|"error", text:string, onRetry?:()=>void, onCancel?:()=>void}|null} feedback
 * @param {boolean} busy
 * @returns {HTMLElement|null}
 */
function makeBanner(feedback, busy) {
  if (!feedback || !feedback.text) return null;
  const kindClass = feedback.kind ? `is-${feedback.kind}` : "";
  const banner = el("div", `menu-banner ${kindClass}`.trim());
  banner.setAttribute("role", feedback.kind === "error" ? "alert" : "status");
  banner.appendChild(el("div", "", feedback.text));

  if (feedback.onRetry || feedback.onCancel) {
    const actions = el("div", "menu-banner-actions");
    if (feedback.onRetry) {
      actions.appendChild(makeBtn("もう一度ためす", "menu-btn--primary menu-btn--grow", feedback.onRetry, { disabled: busy }));
    }
    if (feedback.onCancel) {
      actions.appendChild(makeBtn("とりけす", "menu-btn--grow", feedback.onCancel, { disabled: busy }));
    }
    banner.appendChild(actions);
  }
  return banner;
}

/**
 * Shared state/save controller for menu screens.
 * Never falls back to an empty save on failure; surfaces reason and retry.
 * @param {Object} ctx
 */
function createMenuController(ctx) {
  const nowFn = typeof ctx.now === "function" ? ctx.now : () => Date.now();
  const assetBase = ctx.assetBase ?? ".";
  let busy = false;
  /** @type {{kind:"info"|"success"|"warning"|"error", text:string, onRetry?:()=>void, onCancel?:()=>void}|null} */
  let feedback = null;
  let onUpdate = () => {};
  let disposed = false;

  const triggerUpdate = () => {
    if (!disposed) onUpdate();
  };

  /**
   * Attempts to save `candidateSave` to `ctx.store` and only updates registry on success.
   * @param {import('../contracts.js').Save} candidateSave
   * @param {{successText:string, sfxKey?:string}} opts
   */
  async function commitSave(candidateSave, opts) {
    if (busy) return false;
    if (!ctx.store) {
      feedback = {
        kind: "error",
        text: "ほぞん先が見つからないため保存できませんでした。",
        onCancel: () => {
          feedback = null;
          triggerUpdate();
        },
      };
      triggerUpdate();
      return false;
    }

    busy = true;
    const stamped = { ...candidateSave, updatedAt: nowFn() };
    triggerUpdate();

    try {
      await ctx.store.save(stamped);
      if (disposed) return true;
      ctx.setSave(stamped);
      ctx.onSfx?.(opts.sfxKey ?? "click", stamped);
      feedback = { kind: "success", text: opts.successText };
      busy = false;
      triggerUpdate();
      return true;
    } catch (err) {
      if (disposed) return false;
      const reason = err?.message || String(err);
      busy = false;
      feedback = {
        kind: "error",
        text: `ほぞんに失敗しました（前のデータを維持しています）: ${reason}`,
        onRetry: () => {
          commitSave(candidateSave, opts);
        },
        onCancel: () => {
          feedback = null;
          triggerUpdate();
        },
      };
      triggerUpdate();
      return false;
    }
  }

  /**
   * Renders a safe error view when save or store is unavailable (never creates an empty save).
   * @param {HTMLElement} panel
   * @param {string} title
   */
  function renderMissingState(panel, title) {
    panel.replaceChildren();
    const header = el("div", "menu-header");
    header.appendChild(el("h2", "menu-title", title));
    panel.appendChild(header);

    const body = el("div", "menu-body");
    const reason = !ctx.store
      ? "ほぞん機能が初期化されていません。いったん町へもどるか、再読み込みをお試しください。"
      : "ほぞんデータが読み込まれていません。空のデータで上書きしないため、操作を止めています。";

    const errBox = el("div", "menu-banner is-error");
    errBox.setAttribute("role", "alert");
    errBox.appendChild(el("div", "", reason));
    if (feedback?.text) {
      errBox.appendChild(el("div", "", `詳細: ${feedback.text}`));
    }
    if (ctx.store?.load) {
      const actions = el("div", "menu-banner-actions");
      actions.appendChild(
        makeBtn(
          "再読み込みをためす",
          "menu-btn--primary menu-btn--full",
          async () => {
            if (busy) return;
            busy = true;
            triggerUpdate();
            try {
              const loaded = await ctx.store.load();
              busy = false;
              if (loaded) {
                ctx.setSave(loaded);
                feedback = { kind: "success", text: "ほぞんデータを再読み込みしました。" };
              } else {
                feedback = { kind: "error", text: "保存済みデータが見つかりませんでした。" };
              }
            } catch (e) {
              busy = false;
              feedback = { kind: "error", text: e?.message || String(e) };
            }
            triggerUpdate();
          },
          { disabled: busy },
        ),
      );
      errBox.appendChild(actions);
    }
    body.appendChild(errBox);
    panel.appendChild(body);

    const footer = el("div", "menu-footer");
    footer.appendChild(makeBtn("町にもどる", "menu-btn--full", () => ctx.onBack()));
    panel.appendChild(footer);
  }

  return {
    now: nowFn,
    assetBase,
    get busy() {
      return busy;
    },
    set busy(v) {
      busy = v;
    },
    get feedback() {
      return feedback;
    },
    setFeedback(next) {
      feedback = next;
      triggerUpdate();
    },
    setOnUpdate(fn) {
      onUpdate = fn;
    },
    commitSave,
    renderMissingState,
    dispose() {
      disposed = true;
      unmountMenu();
    },
  };
}

/**
 * Mounts the Shop overlay screen.
 * @param {Object} ctx
 * @returns {{refresh:()=>void, destroy:()=>void}}
 */
export function mountShopMenu(ctx) {
  const { panel } = mountContainer({ fullscreen: Boolean(ctx.fullscreen) });
  const ctrl = createMenuController(ctx);

  function render() {
    const save = ctx.getSave?.();
    if (!save || !ctx.store) {
      ctrl.renderMissingState(panel, "どうぐや");
      return;
    }

    panel.replaceChildren();

    const header = el("div", "menu-header");
    header.appendChild(el("h2", "menu-title", "どうぐや"));
    const goldWrap = el("div", "menu-header-right");
    const coinImg = document.createElement("img");
    coinImg.className = "menu-coin-icon";
    coinImg.src = assetUrl(ctrl.assetBase, "ui/ui-icon-coin.png");
    coinImg.alt = "";
    coinImg.onerror = () => coinImg.remove();
    goldWrap.appendChild(coinImg);
    goldWrap.appendChild(el("span", "", `${save.hero.gold} G`));
    header.appendChild(goldWrap);
    panel.appendChild(header);

    const banner = makeBanner(ctrl.feedback, ctrl.busy);
    if (banner) panel.appendChild(banner);

    const body = el("div", "menu-body");

    // Current HP/MP strip
    const strip = el("div", "menu-stat-strip");
    const hpChip = el("div", "menu-stat-chip");
    hpChip.appendChild(el("span", "menu-stat-label", "HP"));
    hpChip.appendChild(el("span", "menu-stat-val is-hp", `${save.hero.hp} / ${save.hero.maxHp}`));
    const mpChip = el("div", "menu-stat-chip");
    mpChip.appendChild(el("span", "menu-stat-label", "MP"));
    mpChip.appendChild(el("span", "menu-stat-val is-mp", `${save.hero.mp} / ${save.hero.maxMp}`));
    strip.appendChild(hpChip);
    strip.appendChild(mpChip);
    body.appendChild(strip);

    // Buy section
    const buySec = el("div", "menu-section");
    buySec.appendChild(el("h3", "menu-section-title", "しなぞろえ"));

    for (const [itemId, item] of Object.entries(ITEMS)) {
      const card = el("div", "menu-card");
      const row = el("div", "menu-item-row");

      const icon = document.createElement("img");
      icon.className = "menu-item-icon";
      icon.src = assetUrl(ctrl.assetBase, `ui/${ITEM_ICONS[itemId] ?? "ui-icon-sword.png"}`);
      icon.alt = item.name;
      icon.onerror = () => icon.remove();
      row.appendChild(icon);

      const info = el("div", "menu-item-info");
      info.appendChild(el("div", "menu-item-name", item.name));
      info.appendChild(el("div", "menu-item-desc", ITEM_DESCRIPTIONS[itemId] ?? "冒険に役立つどうぐ"));
      const metaRow = el("div", "menu-item-meta");
      metaRow.appendChild(el("span", "", `${item.price} G`));
      const stock = save.items[itemId] ?? 0;
      metaRow.appendChild(el("span", "menu-item-stock", `もちもの: ${stock}こ`));
      info.appendChild(metaRow);
      row.appendChild(info);

      const affordable = save.hero.gold >= item.price;
      const buyBtn = makeBtn(
        "かう",
        `menu-btn--primary menu-btn--compact${affordable ? "" : " is-unaffordable"}`,
        () => {
          const latest = ctx.getSave?.();
          if (!latest) return;
          const res = buy(latest, itemId);
          if (res && typeof res.error === "string") {
            ctrl.setFeedback({ kind: "error", text: res.error });
            return;
          }
          ctrl.commitSave(res, {
            successText: `${item.name}を かいました！（のこりの所持金: ${res.hero.gold}G）`,
            sfxKey: "buy",
          });
        },
        { disabled: ctrl.busy },
      );
      buyBtn.dataset.shopBuy = itemId;
      row.appendChild(buyBtn);

      card.appendChild(row);
      buySec.appendChild(card);
    }
    body.appendChild(buySec);

    // Use owned items section
    const useSec = el("div", "menu-section");
    useSec.appendChild(el("h3", "menu-section-title", "もちものをつかう"));

    for (const [itemId, item] of Object.entries(ITEMS)) {
      const stock = save.items[itemId] ?? 0;
      const card = el("div", "menu-card");
      const row = el("div", "menu-item-row");

      const info = el("div", "menu-item-info");
      info.appendChild(el("div", "menu-item-name", `${item.name} × ${stock}`));
      const isHpFull = itemId === "potion" && save.hero.hp >= save.hero.maxHp;
      const isMpFull = itemId === "water" && save.hero.mp >= save.hero.maxMp;
      const hint =
        stock <= 0
          ? "もっていません"
          : isHpFull
            ? "HPはまんたんです"
            : isMpFull
              ? "MPはまんたんです"
              : ITEM_DESCRIPTIONS[itemId] ?? "";
      info.appendChild(el("div", "menu-item-desc", hint));
      row.appendChild(info);

      const useBtn = makeBtn(
        "つかう",
        "menu-btn--compact",
        () => {
          const latest = ctx.getSave?.();
          if (!latest) return;
          if (!((latest.items[itemId] ?? 0) > 0)) {
            ctrl.setFeedback({ kind: "warning", text: `${item.name}を もっていません。` });
            return;
          }
          if (itemId === "potion" && latest.hero.hp >= latest.hero.maxHp) {
            ctrl.setFeedback({ kind: "info", text: "HPは もうまんたんです！" });
            return;
          }
          if (itemId === "water" && latest.hero.mp >= latest.hero.maxMp) {
            ctrl.setFeedback({ kind: "info", text: "MPは もうまんたんです！" });
            return;
          }
          const next = useItem(latest, itemId);
          if (next === latest) {
            ctrl.setFeedback({ kind: "warning", text: `${item.name}は 使えませんでした。` });
            return;
          }
          const detail =
            itemId === "potion"
              ? `HP ${next.hero.hp}/${next.hero.maxHp}`
              : `MP ${next.hero.mp}/${next.hero.maxMp}`;
          ctrl.commitSave(next, {
            successText: `${item.name}を つかった！（${detail}）`,
            sfxKey: "click",
          });
        },
        { disabled: ctrl.busy || stock <= 0 || isHpFull || isMpFull },
      );
      useBtn.dataset.shopUse = itemId;
      row.appendChild(useBtn);

      card.appendChild(row);
      useSec.appendChild(card);
    }
    body.appendChild(useSec);

    panel.appendChild(body);

    const footer = el("div", "menu-footer");
    footer.appendChild(
      makeBtn(
        "町にもどる",
        "menu-btn--full",
        () => {
          ctx.onSfx?.("click", save);
          ctx.onBack();
        },
        { disabled: ctrl.busy },
      ),
    );
    panel.appendChild(footer);
  }

  ctrl.setOnUpdate(render);
  render();
  return { refresh: render, destroy: () => ctrl.dispose() };
}

/**
 * Mounts the Tavern overlay screen.
 * @param {Object} ctx
 * @returns {{refresh:()=>void, destroy:()=>void}}
 */
export function mountTavernMenu(ctx) {
  const { panel } = mountContainer({ fullscreen: Boolean(ctx.fullscreen) });
  const ctrl = createMenuController(ctx);
  let meta = ctx.meta ?? DEFAULT_META;

  const initialSave = ctx.getSave?.();
  /** @type {string[]} */
  let draftIds = initialSave
    ? (initialSave.tavern ?? []).filter((id) => (initialSave.party ?? []).includes(id)).slice(0, TAVERN_MAX)
    : [];

  function domainLabelFor(companionId) {
    const num = Number(companionId.slice(-1));
    const domains = meta?.exams?.["ccao-f"]?.domains ?? DEFAULT_META.exams["ccao-f"].domains;
    const found = domains.find((d) => d.domain === num);
    return found ? `D${found.domain}: ${found.ja}` : companionId;
  }

  function render() {
    const save = ctx.getSave?.();
    if (!save || !ctx.store) {
      ctrl.renderMissingState(panel, "酒場");
      return;
    }

    // Keep draftIds synced with joined party
    draftIds = draftIds.filter((id) => save.party.includes(id)).slice(0, TAVERN_MAX);

    panel.replaceChildren();

    const header = el("div", "menu-header");
    header.appendChild(el("h2", "menu-title", "酒場（修行の野の編成）"));
    header.appendChild(el("div", "menu-header-right", `仲間 ${save.party.length}/6`));
    panel.appendChild(header);

    const banner = makeBanner(ctrl.feedback, ctrl.busy);
    if (banner) panel.appendChild(banner);

    const body = el("div", "menu-body");
    const currentNow = ctrl.now();
    const canUse = save.party.length >= 2;

    if (!canUse) {
      const check = tavernPick(save, []);
      const lockCard = el("div", "menu-banner is-warning");
      lockCard.setAttribute("role", "status");
      lockCard.dataset.tavernLocked = "true";
      lockCard.appendChild(
        el("div", "", check?.error ?? "なかまが2人以上いないと酒場は使えません"),
      );
      lockCard.appendChild(
        el(
          "div",
          "",
          `いまの仲間: ${save.party.length}人（あと ${Math.max(0, 2 - save.party.length)}人で酒場がひらきます）。CCAO-F の各ダンジョンのボスをたおすと仲間がふえます。`,
        ),
      );
      body.appendChild(lockCard);
    } else {
      const summary = el("div", "menu-card");
      summary.appendChild(
        el("div", "menu-skill-sub", `修行の野へつれていく仲間を 1〜${TAVERN_MAX}人 えらんでください（選んだ分野から出題されます）。`),
      );
      const countRow = el("div", "menu-bar-head");
      countRow.appendChild(el("span", "menu-stat-label", "えらんでいる編成"));
      countRow.appendChild(el("span", "menu-stat-val is-gold", `${draftIds.length} / ${TAVERN_MAX}人`));
      summary.appendChild(countRow);

      const pills = el("div", "menu-pill-row");
      if (draftIds.length === 0) {
        pills.appendChild(el("span", "menu-skill-sub", "まだ誰もえらばれていません"));
      } else {
        for (const id of draftIds) {
          const c = COMPANIONS[id];
          pills.appendChild(el("span", "menu-pill", c ? `${c.name} (D${id.slice(-1)})` : id));
        }
      }
      summary.appendChild(pills);
      body.appendChild(summary);
    }

    const listSec = el("div", "menu-section");
    listSec.appendChild(el("h3", "menu-section-title", "なかま一覧"));

    for (const c of Object.values(COMPANIONS)) {
      const joined = save.party.includes(c.id);
      const selected = draftIds.includes(c.id);
      const card = el("div", `menu-card${selected ? " is-selected" : ""}${joined ? "" : " is-locked"}`);

      const head = el("div", "menu-mate-head");
      head.appendChild(makeMateAvatar(c.id, ctrl.assetBase, !joined));

      const info = el("div", "menu-mate-info");
      const nameRow = el("div", "menu-mate-name-row");
      nameRow.appendChild(el("span", "menu-mate-name", c.name));
      if (joined) {
        if (selected) {
          nameRow.appendChild(el("span", "menu-badge menu-badge--gold", "選択中"));
        } else if (save.tavern.includes(c.id)) {
          nameRow.appendChild(el("span", "menu-badge menu-badge--green", "現在の編成"));
        }
      } else {
        nameRow.appendChild(el("span", "menu-badge menu-badge--muted", "未加入"));
      }
      info.appendChild(nameRow);
      info.appendChild(el("div", "menu-mate-domain", domainLabelFor(c.id)));
      head.appendChild(info);

      if (joined) {
        const pickBtn = makeBtn(
          selected ? "はずす" : "えらぶ",
          selected ? "menu-btn--primary menu-btn--compact" : "menu-btn--compact",
          () => {
            if (!canUse) {
              const errRes = tavernPick(save, [c.id]);
              ctrl.setFeedback({ kind: "error", text: errRes.error ?? "酒場はまだ使えません" });
              return;
            }
            if (selected) {
              draftIds = draftIds.filter((x) => x !== c.id);
              ctrl.setFeedback(null);
            } else {
              if (draftIds.length >= TAVERN_MAX) {
                ctrl.setFeedback({
                  kind: "warning",
                  text: `えらべるのは ${TAVERN_MAX}人までです。先に誰かをはずしてください。`,
                });
                return;
              }
              draftIds = [...draftIds, c.id];
              ctrl.setFeedback(null);
            }
            ctx.onSfx?.("click", save);
            render();
          },
          { disabled: ctrl.busy || !canUse },
        );
        pickBtn.dataset.tavernToggle = c.id;
        head.appendChild(pickBtn);
      }

      card.appendChild(head);

      if (joined) {
        const rate = skillRate(save, c.skillKey);
        const lv = skillLevel(rate);
        const genki = genkiValue(save, c.skillKey, currentNow);
        const power = companionPower(save, c.id, currentNow);

        const metrics = el("div", "menu-mate-metrics");
        metrics.appendChild(el("span", "", `つよさ: ${power}`));
        metrics.appendChild(el("span", "", `スキルLv.${lv} (${Math.round(rate * 100)}%)`));
        metrics.appendChild(el("span", "", `元気: ${genki}/100`));
        card.appendChild(metrics);

        card.appendChild(
          makeBar({
            label: "元気",
            valueText: `${genki}/100`,
            ratio: genki / 100,
            fillClass: genkiFillClass(genki),
          }),
        );
      } else {
        card.appendChild(
          el("div", "menu-skill-sub", `解放条件: CCAO-F ダンジョン${c.id.slice(-1)} のボスをたおす`),
        );
      }

      listSec.appendChild(card);
    }

    body.appendChild(listSec);
    panel.appendChild(body);

    const footer = el("div", "menu-footer");
    footer.appendChild(
      makeBtn(
        "町にもどる",
        "menu-btn--grow",
        () => {
          ctx.onSfx?.("click", save);
          ctx.onBack();
        },
        { disabled: ctrl.busy },
      ),
    );
    const confirmBtn = makeBtn(
      "編成をきめる",
      "menu-btn--primary menu-btn--grow",
      () => {
        const latest = ctx.getSave?.();
        if (!latest) return;
        const res = tavernPick(latest, draftIds);
        if (res && typeof res.error === "string") {
          ctrl.setFeedback({ kind: "error", text: res.error });
          return;
        }
        ctrl.commitSave(res, {
          successText: `酒場の編成（${res.tavern.length}人）を ほぞんしました！`,
          sfxKey: "click",
        });
      },
      { disabled: ctrl.busy || !canUse },
    );
    confirmBtn.dataset.tavernConfirm = "true";
    footer.appendChild(confirmBtn);
    panel.appendChild(footer);
  }

  ctrl.setOnUpdate(render);
  render();

  if (!ctx.meta) {
    loadMeta(ctrl.assetBase).then((loaded) => {
      meta = loaded;
      render();
    });
  }

  return { refresh: render, destroy: () => ctrl.dispose() };
}

/**
 * Mounts the Status & Settings overlay screen.
 * @param {Object} ctx
 * @returns {{refresh:()=>void, setTab:(tab:"status"|"settings")=>void, destroy:()=>void}}
 */
export function mountStatusMenu(ctx) {
  const { panel } = mountContainer({ fullscreen: Boolean(ctx.fullscreen) });
  const ctrl = createMenuController(ctx);
  let meta = ctx.meta ?? DEFAULT_META;
  /** @type {"status"|"dex"|"settings"} */
  let activeTab = ["settings", "dex"].includes(ctx.initialTab) ? ctx.initialTab : "status";
  /** @type {"genai"|"ccao-f"|"ccdv-f"} */
  let skillView = ["ccao-f", "ccdv-f"].includes(ctx.initialSkillView) ? ctx.initialSkillView : "genai";
  let lastPasteText = "";
  let exportedPreview = "";

  async function ensureExportJson(save) {
    try {
      return await ctx.store.exportJson();
    } catch (err) {
      if (err?.message === "nothing saved yet") {
        const stamped = { ...save, updatedAt: ctrl.now() };
        await ctx.store.save(stamped);
        ctx.setSave(stamped);
        return await ctx.store.exportJson();
      }
      throw err;
    }
  }

  async function handleImportText(rawText) {
    if (ctrl.busy) return;
    const text = typeof rawText === "string" ? rawText.trim() : "";
    if (!text) {
      ctrl.setFeedback({ kind: "error", text: "読み込むJSONが空です。" });
      return;
    }
    ctrl.busy = true;
    render();
    try {
      const imported = await ctx.store.importJson(text);
      ctrl.busy = false;
      ctx.setSave(imported);
      ctx.onSfx?.("click", imported);
      lastPasteText = "";
      ctrl.setFeedback({ kind: "success", text: "せーぶデータを 読み込みました！" });
    } catch (err) {
      ctrl.busy = false;
      const reason = err?.message || String(err);
      ctrl.setFeedback({
        kind: "error",
        text: `読み込みに失敗しました（今のデータは上書きしていません）: ${reason}`,
        onRetry: () => handleImportText(text),
        onCancel: () => ctrl.setFeedback(null),
      });
    }
  }

  function renderStatusTab(body, save) {
    const currentNow = ctrl.now();
    const { hero, items } = save;
    const expNeed = EXP_TO_LEVEL(hero.level);

    // Hero stats card
    const heroSec = el("div", "menu-section");
    heroSec.appendChild(el("h3", "menu-section-title", "主人公のつよさ"));
    const heroCard = el("div", "menu-card");

    const topStrip = el("div", "menu-stat-strip");
    const lvChip = el("div", "menu-stat-chip");
    lvChip.appendChild(el("span", "menu-stat-label", "レベル"));
    lvChip.appendChild(el("span", "menu-stat-val", `Lv.${hero.level}`));
    const goldChip = el("div", "menu-stat-chip");
    goldChip.appendChild(el("span", "menu-stat-label", "所持金"));
    goldChip.appendChild(el("span", "menu-stat-val is-gold", `${hero.gold} G`));
    topStrip.appendChild(lvChip);
    topStrip.appendChild(goldChip);
    heroCard.appendChild(topStrip);

    heroCard.appendChild(
      makeBar({
        label: "HP",
        valueText: `${hero.hp} / ${hero.maxHp}`,
        ratio: hero.maxHp > 0 ? hero.hp / hero.maxHp : 0,
        fillClass: "menu-bar-fill--hp",
      }),
    );
    heroCard.appendChild(
      makeBar({
        label: "MP",
        valueText: `${hero.mp} / ${hero.maxMp}`,
        ratio: hero.maxMp > 0 ? hero.mp / hero.maxMp : 0,
        fillClass: "menu-bar-fill--mp",
      }),
    );
    heroCard.appendChild(
      makeBar({
        label: "つぎのレベルまで (EXP)",
        valueText: `${hero.exp} / ${expNeed}`,
        ratio: expNeed > 0 ? hero.exp / expNeed : 0,
        fillClass: "menu-bar-fill--exp",
      }),
    );

    const extraStrip = el("div", "menu-kv-list");
    const addKv = (k, v) => {
      const r = el("div", "menu-kv-row");
      r.appendChild(el("span", "menu-kv-key", k));
      r.appendChild(el("span", "menu-kv-val", v));
      extraStrip.appendChild(r);
    };
    addKv("そうび", save.weapon ?? "なし");
    addKv(
      "もちもの",
      `${ITEMS.potion.name}×${items.potion ?? 0} / ${ITEMS.water.name}×${items.water ?? 0}` +
        (items.elixir > 0 ? ` / ${RARE_ITEMS.elixir.name}×${items.elixir}` : ""),
    );
    const tavernNames = (save.tavern ?? [])
      .map((id) => COMPANIONS[id]?.name ?? id)
      .join("・");
    addKv("酒場編成", tavernNames || "なし");
    heroCard.appendChild(extraStrip);

    heroSec.appendChild(heroCard);
    body.appendChild(heroSec);

    // Location-based skill & companion switcher
    const skillSec = el("div", "menu-section");
    skillSec.appendChild(el("h3", "menu-section-title", "場所ごとのスキル・仲間の元気"));

    const seg = el("div", "menu-seg");
    const btnGenai = el(
      "button",
      `menu-seg-btn${skillView === "genai" ? " is-active" : ""}`,
      "王国\n生成AI 6分類",
    );
    btnGenai.type = "button";
    btnGenai.dataset.skillView = "genai";
    btnGenai.addEventListener("click", () => {
      skillView = "genai";
      ctx.onSfx?.("click", save);
      render();
    });

    const btnCcao = el(
      "button",
      `menu-seg-btn${skillView === "ccao-f" ? " is-active" : ""}`,
      "CCAO-F\n6分野・仲間",
    );
    btnCcao.type = "button";
    btnCcao.dataset.skillView = "ccao-f";
    btnCcao.addEventListener("click", () => {
      skillView = "ccao-f";
      ctx.onSfx?.("click", save);
      render();
    });
    const btnCcdv = el("button", `menu-seg-btn${skillView === "ccdv-f" ? " is-active" : ""}`, "CCDV-F\n8分野");
    btnCcdv.type = "button";
    btnCcdv.dataset.skillView = "ccdv-f";
    btnCcdv.addEventListener("click", () => {
      skillView = "ccdv-f";
      ctx.onSfx?.("click", save);
      render();
    });
    seg.appendChild(btnGenai);
    seg.appendChild(btnCcao);
    seg.appendChild(btnCcdv);
    skillSec.appendChild(seg);

    if (skillView !== "ccao-f") { // genai categories, or CCDV-F domains (no companions)
      const cats = skillView === "genai"
        ? (meta?.genaiCategories ?? DEFAULT_META.genaiCategories).map((c) => ({ key: skillKey("genai", c.id), name: c.name }))
        : (meta?.exams?.["ccdv-f"]?.domains ?? []).map((d) => ({ key: skillKey("ccdv-f", `d${d.domain}`), name: `D${d.domain}: ${d.ja}` }));
      for (const cat of cats) {
        const key = cat.key;
        const rate = skillRate(save, key);
        const lv = skillLevel(rate);
        const pct = Math.round(rate * 100);
        const recentCount = Math.min(RECENT_MAX, (save.recent[key] ?? []).length);
        const genki = genkiValue(save, key, currentNow);

        const card = el("div", "menu-card");
        const top = el("div", "menu-bar-head");
        top.appendChild(el("span", "menu-skill-name", cat.name));
        top.appendChild(el("span", "menu-badge menu-badge--gold", `Lv.${lv}`));
        card.appendChild(top);

        card.appendChild(
          makeBar({
            label: `直近${recentCount}問の正答率`,
            valueText: `${pct}%`,
            ratio: rate,
            fillClass: "menu-bar-fill--skill",
          }),
        );
        card.appendChild(
          makeBar({
            label: "元気",
            valueText: `${genki} / 100`,
            ratio: genki / 100,
            fillClass: genkiFillClass(genki),
          }),
        );
        if (genki < 100) {
          const remain = Math.max(1, GENKI_RESTORE_ANSWERS - (save.genki[key]?.n ?? 0));
          card.appendChild(el("div", "menu-genki-note", `復習しよう（あと ${remain}問 で元気かいふく）`));
        }
        skillSec.appendChild(card);
      }
    } else {
      const domains = meta?.exams?.["ccao-f"]?.domains ?? DEFAULT_META.exams["ccao-f"].domains;
      for (const dom of domains) {
        const dKey = `d${dom.domain}`;
        const mateId = `mate-${dKey}`;
        const key = skillKey("ccao-f", dKey);
        const mate = COMPANIONS[mateId];
        const joined = save.party.includes(mateId);
        const inTavern = save.tavern.includes(mateId);

        const rate = skillRate(save, key);
        const lv = skillLevel(rate);
        const pct = Math.round(rate * 100);
        const recentCount = Math.min(RECENT_MAX, (save.recent[key] ?? []).length);
        const genki = genkiValue(save, key, currentNow);
        const power = companionPower(save, mateId, currentNow);

        const card = el("div", `menu-card${joined ? "" : " is-locked"}`);
        const head = el("div", "menu-mate-head");
        head.appendChild(makeMateAvatar(mateId, ctrl.assetBase, !joined));

        const info = el("div", "menu-mate-info");
        const nameRow = el("div", "menu-mate-name-row");
        nameRow.appendChild(el("span", "menu-mate-name", mate ? mate.name : mateId));
        if (inTavern) {
          nameRow.appendChild(el("span", "menu-badge menu-badge--gold", "酒場編成中"));
        } else if (joined) {
          nameRow.appendChild(el("span", "menu-badge menu-badge--green", "なかま"));
        } else {
          nameRow.appendChild(el("span", "menu-badge menu-badge--muted", "未加入"));
        }
        nameRow.appendChild(el("span", "menu-badge", `Lv.${lv}`));
        info.appendChild(nameRow);
        info.appendChild(el("div", "menu-mate-domain", `D${dom.domain}: ${dom.ja}（配点 ${dom.weight}%）`));
        head.appendChild(info);
        card.appendChild(head);

        card.appendChild(
          makeBar({
            label: `実力（直近${recentCount}問） / 仲間のつよさ ${power}`,
            valueText: `${pct}%`,
            ratio: rate,
            fillClass: "menu-bar-fill--skill",
          }),
        );
        card.appendChild(
          makeBar({
            label: "仲間の元気",
            valueText: `${genki} / 100`,
            ratio: genki / 100,
            fillClass: genkiFillClass(genki),
          }),
        );
        if (genki < 100) {
          const remain = Math.max(1, GENKI_RESTORE_ANSWERS - (save.genki[key]?.n ?? 0));
          card.appendChild(el("div", "menu-genki-note", `しばらく練習していません（あと ${remain}問 で元気100に回復）`));
        }
        skillSec.appendChild(card);
      }
    }

    body.appendChild(skillSec);
  }

  /** モンスター図鑑・称号・にがて克服 (read only). */
  function renderDexTab(body, save) {
    const have = new Set(save.titles ?? []);
    const earned = TITLES.filter((t) => have.has(t.id)), locked = TITLES.filter((t) => !have.has(t.id));

    const titleSec = el("div", "menu-section");
    titleSec.appendChild(el("h3", "menu-section-title", `しょうごう（${earned.length} / ${TITLES.length}）`));
    const titleCard = el("div", "menu-card");
    if (!earned.length) titleCard.appendChild(el("div", "menu-item-desc", "まだ ありません。モンスターを たおしたり、にがてを こくふくすると もらえます。"));
    for (const t of earned) {
      const row = el("div", "menu-title-row");
      row.appendChild(el("span", "menu-badge menu-badge--gold", t.name));
      row.appendChild(el("span", "menu-item-desc", t.desc));
      titleCard.appendChild(row);
    }
    if (locked.length) {
      const details = document.createElement("details");
      details.className = "menu-details";
      const summary = document.createElement("summary");
      summary.textContent = `まだの しょうごう（${locked.length}）`;
      details.appendChild(summary);
      for (const t of locked) {
        const row = el("div", "menu-title-row is-locked");
        row.appendChild(el("span", "menu-badge menu-badge--muted", t.name));
        row.appendChild(el("span", "menu-item-desc", t.desc));
        details.appendChild(row);
      }
      titleCard.appendChild(details);
    }
    titleSec.appendChild(titleCard);
    body.appendChild(titleSec);

    const d = dexOf(save);
    const dexSec = el("div", "menu-section");
    dexSec.appendChild(el("h3", "menu-section-title", `モンスターずかん（${seenCount(save)} / ${DEX_KEYS.length}）`));
    const grid = el("div", "menu-dex-grid");
    for (const m of DEX) {
      const n = d.monsters[m.key] ?? 0;
      const cell = el("div", `menu-dex-cell${n ? "" : " is-unseen"}${m.phase2 ? " is-phase2" : ""}`);
      const path = manifest.images[m.sprite];
      if (path) {
        const img = document.createElement("img");
        img.src = assetUrl(ctrl.assetBase, path.replace(/^\.\/assets\//, ""));
        img.alt = n ? m.name : "？？？";
        img.onerror = () => img.remove();
        cell.appendChild(img);
      }
      cell.appendChild(el("div", "menu-dex-name", n ? m.name : "？？？"));
      cell.appendChild(el("div", "menu-dex-count", n ? `たおした数 ${n}` : "みつけていない"));
      grid.appendChild(cell);
    }
    dexSec.appendChild(grid);
    body.appendChild(dexSec);

    const ovSec = el("div", "menu-section");
    ovSec.appendChild(el("h3", "menu-section-title", `にがて こくふく（${overcomeCount(save)}問）`));
    const ovCard = el("div", "menu-card");
    ovCard.appendChild(el("div", "menu-item-desc", "まえに まちがえた問題に せいかいすると ここに たまります。"));
    const kv = el("div", "menu-kv-list");
    const fields = [
      ...(meta?.genaiCategories ?? DEFAULT_META.genaiCategories).map((c) => [skillKey("genai", c.id), `王国: ${c.short ?? c.name}`]),
      ...Object.entries(meta?.exams ?? DEFAULT_META.exams).flatMap(([ex, e]) => e.domains.map((dm) => [skillKey(ex, `d${dm.domain}`), `${e.code} D${dm.domain}: ${dm.ja}`])),
    ];
    for (const [key, name] of fields) {
      const r = el("div", "menu-kv-row");
      r.appendChild(el("span", "menu-kv-key", name));
      r.appendChild(el("span", "menu-kv-val", `${overcomeCount(save, key)}問`));
      kv.appendChild(r);
    }
    ovCard.appendChild(kv);
    ovSec.appendChild(ovCard);
    body.appendChild(ovSec);
  }

  function renderSettingsTab(body, save) {
    // Sound setting
    const soundSec = el("div", "menu-section");
    soundSec.appendChild(el("h3", "menu-section-title", "おと（効果音）"));
    const soundCard = el("div", "menu-card");
    const soundRow = el("div", "menu-setting-row");
    const soundInfo = el("div", "menu-item-info");
    const soundOn = Boolean(save.settings?.sound);
    soundInfo.appendChild(el("div", "menu-item-name", soundOn ? "効果音: ON" : "効果音: OFF（消音）"));
    soundInfo.appendChild(el("div", "menu-item-desc", "最初は消音になっています。"));
    soundRow.appendChild(soundInfo);

    const toggleBtn = makeBtn(
      soundOn ? "消音にする" : "音をONにする",
      soundOn ? "menu-btn--toggle-on menu-btn--compact" : "menu-btn--compact",
      () => {
        const latest = ctx.getSave?.();
        if (!latest) return;
        const nextSound = !latest.settings?.sound;
        const next = {
          ...latest,
          settings: { ...latest.settings, sound: nextSound },
        };
        ctrl.commitSave(next, {
          successText: nextSound ? "効果音を ON にしました。" : "効果音を OFF（消音）にしました。",
          sfxKey: "click",
        });
      },
      { disabled: ctrl.busy },
    );
    toggleBtn.dataset.settingSound = "true";
    soundRow.appendChild(toggleBtn);
    soundCard.appendChild(soundRow);
    soundSec.appendChild(soundCard);
    body.appendChild(soundSec);

    // Storage status (store.status())
    const statusSec = el("div", "menu-section");
    statusSec.appendChild(el("h3", "menu-section-title", "ほぞん状態"));
    const statusCard = el("div", "menu-card");
    const st = ctx.store.status();
    const kv = el("div", "menu-kv-list");

    const addRow = (k, v, cls = "") => {
      const r = el("div", "menu-kv-row");
      r.appendChild(el("span", "menu-kv-key", k));
      r.appendChild(el("span", `menu-kv-val ${cls}`.trim(), v));
      kv.appendChild(r);
    };
    addRow("保存先", st.backend === "indexeddb" ? "IndexedDB" : "localStorage（代替）");
    addRow("永続化保護", st.persisted ? "保護あり" : "通常（ブラウザ任せ）");
    addRow("状態", st.error ? `エラー: ${st.error}` : "正常", st.error ? "is-err" : "is-ok");
    addRow("最終更新", formatTime(save.updatedAt));
    statusCard.appendChild(kv);
    statusSec.appendChild(statusCard);
    body.appendChild(statusSec);

    // Export save
    const exportSec = el("div", "menu-section");
    exportSec.appendChild(el("h3", "menu-section-title", "せーぶデータの書き出し（控えをとる）"));
    const exportCard = el("div", "menu-card");
    exportCard.appendChild(
      el("div", "menu-item-desc", "端末の買い替えやブラウザ消去にそなえて、JSON形式で控えを残せます。"),
    );

    const exportBtns = el("div", "menu-btn-group");

    const dlBtn = makeBtn(
      "ダウンロード (.json)",
      "menu-btn--primary menu-btn--grow",
      async () => {
        if (ctrl.busy) return;
        ctrl.busy = true;
        render();
        try {
          const json = await ensureExportJson(save);
          const blob = new Blob([json], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `ai-quiz-rpg-save-${fileDateStamp(ctrl.now())}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          ctrl.busy = false;
          ctx.onSfx?.("click", save);
          ctrl.setFeedback({ kind: "success", text: "せーぶデータを ダウンロードしました！" });
        } catch (err) {
          ctrl.busy = false;
          ctrl.setFeedback({
            kind: "error",
            text: `書き出しに失敗しました: ${err?.message || String(err)}`,
          });
        }
      },
      { disabled: ctrl.busy },
    );
    dlBtn.dataset.exportDownload = "true";
    exportBtns.appendChild(dlBtn);

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      const shareBtn = makeBtn(
        "共有する",
        "menu-btn--grow",
        async () => {
          if (ctrl.busy) return;
          ctrl.busy = true;
          render();
          try {
            const json = await ensureExportJson(save);
            const filename = `ai-quiz-rpg-save-${fileDateStamp(ctrl.now())}.json`;
            const file =
              typeof File === "function"
                ? new File([json], filename, { type: "application/json" })
                : null;
            if (file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
              await navigator.share({ title: "AIクイズRPG せーぶデータ", files: [file] });
            } else {
              await navigator.share({ title: "AIクイズRPG せーぶデータ", text: json });
            }
            ctrl.busy = false;
            ctrl.setFeedback({ kind: "success", text: "せーぶデータを 共有しました！" });
          } catch (err) {
            ctrl.busy = false;
            if (err?.name === "AbortError") {
              ctrl.setFeedback({ kind: "info", text: "共有をキャンセルしました。" });
            } else {
              ctrl.setFeedback({
                kind: "error",
                text: `共有に失敗しました: ${err?.message || String(err)}`,
              });
            }
          }
        },
        { disabled: ctrl.busy },
      );
      exportBtns.appendChild(shareBtn);
    }

    const copyBtn = makeBtn(
      "コピー",
      "menu-btn--compact",
      async () => {
        if (ctrl.busy) return;
        ctrl.busy = true;
        render();
        try {
          const json = await ensureExportJson(save);
          exportedPreview = json;
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(json);
            ctrl.busy = false;
            ctrl.setFeedback({ kind: "success", text: "せーぶデータ(JSON)を コピーしました！" });
          } else {
            ctrl.busy = false;
            ctrl.setFeedback({ kind: "info", text: "下のテキスト欄からコピーしてください。" });
          }
        } catch (err) {
          ctrl.busy = false;
          ctrl.setFeedback({
            kind: "error",
            text: `コピーに失敗しました: ${err?.message || String(err)}`,
          });
        }
      },
      { disabled: ctrl.busy },
    );
    exportBtns.appendChild(copyBtn);

    exportCard.appendChild(exportBtns);

    if (exportedPreview) {
      const previewArea = document.createElement("textarea");
      previewArea.className = "menu-textarea";
      previewArea.readOnly = true;
      previewArea.value = exportedPreview;
      previewArea.setAttribute("aria-label", "書き出したJSON");
      exportCard.appendChild(previewArea);
    }

    exportSec.appendChild(exportCard);
    body.appendChild(exportSec);

    // Import save
    const importSec = el("div", "menu-section");
    importSec.appendChild(el("h3", "menu-section-title", "せーぶデータの読み込み"));
    const importCard = el("div", "menu-card");
    importCard.appendChild(
      el(
        "div",
        "menu-item-desc",
        "書き出したJSONを読み込みます。壊れたファイルや形式が違う場合は理由を表示し、今のデータを上書きしません。",
      ),
    );

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".json,application/json";
    fileInput.className = "menu-file-input";
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      fileInput.value = "";
      if (!file) return;
      try {
        const text = await file.text();
        await handleImportText(text);
      } catch (err) {
        ctrl.setFeedback({
          kind: "error",
          text: `ファイルを開けませんでした: ${err?.message || String(err)}`,
        });
      }
    });
    importCard.appendChild(fileInput);

    const fileBtn = makeBtn(
      "ファイルから読み込む",
      "menu-btn--full",
      () => fileInput.click(),
      { disabled: ctrl.busy },
    );
    fileBtn.dataset.importFile = "true";
    importCard.appendChild(fileBtn);

    const details = document.createElement("details");
    details.className = "menu-details";
    if (lastPasteText) details.open = true;
    const summary = document.createElement("summary");
    summary.textContent = "テキストを貼り付けて読み込む";
    details.appendChild(summary);

    const textarea = document.createElement("textarea");
    textarea.className = "menu-textarea";
    textarea.placeholder = '{"v":1,"hero":{...}}';
    textarea.value = lastPasteText;
    textarea.dataset.importTextarea = "true";
    textarea.addEventListener("input", () => {
      lastPasteText = textarea.value;
    });
    details.appendChild(textarea);

    const pasteBtn = makeBtn(
      "貼り付けたJSONを読み込む",
      "menu-btn--primary menu-btn--full",
      () => handleImportText(textarea.value),
      { disabled: ctrl.busy },
    );
    pasteBtn.dataset.importPaste = "true";
    details.appendChild(pasteBtn);

    importCard.appendChild(details);
    importSec.appendChild(importCard);
    body.appendChild(importSec);
  }

  function render() {
    const save = ctx.getSave?.();
    if (!save || !ctx.store) {
      ctrl.renderMissingState(panel, "ステータス・設定");
      return;
    }

    panel.replaceChildren();

    const header = el("div", "menu-header");
    header.appendChild(el("h2", "menu-title", { status: "ステータス", dex: "ずかん・しょうごう", settings: "せってい・ほぞん" }[activeTab]));
    header.appendChild(el("div", "menu-header-right", `Lv.${save.hero.level}`));
    panel.appendChild(header);

    const tabs = el("div", "menu-tabs");
    const statusTab = el("button", `menu-tab${activeTab === "status" ? " is-active" : ""}`, "つよさ・スキル");
    statusTab.type = "button";
    statusTab.dataset.tab = "status";
    statusTab.addEventListener("click", () => {
      activeTab = "status";
      ctx.onSfx?.("click", save);
      render();
    });

    const settingsTab = el("button", `menu-tab${activeTab === "settings" ? " is-active" : ""}`, "せってい・ほぞん");
    settingsTab.type = "button";
    settingsTab.dataset.tab = "settings";
    settingsTab.addEventListener("click", () => {
      activeTab = "settings";
      ctx.onSfx?.("click", save);
      render();
    });
    const dexTab = el("button", `menu-tab${activeTab === "dex" ? " is-active" : ""}`, "ずかん");
    dexTab.type = "button";
    dexTab.dataset.tab = "dex";
    dexTab.addEventListener("click", () => {
      activeTab = "dex";
      ctx.onSfx?.("click", save);
      render();
    });
    tabs.appendChild(statusTab);
    tabs.appendChild(dexTab);
    tabs.appendChild(settingsTab);
    panel.appendChild(tabs);

    const banner = makeBanner(ctrl.feedback, ctrl.busy);
    if (banner) panel.appendChild(banner);

    const body = el("div", "menu-body");
    if (activeTab === "status") {
      renderStatusTab(body, save);
    } else if (activeTab === "dex") {
      renderDexTab(body, save);
    } else {
      renderSettingsTab(body, save);
    }
    panel.appendChild(body);

    const footer = el("div", "menu-footer");
    footer.appendChild(
      makeBtn(
        "町にもどる",
        "menu-btn--full",
        () => {
          ctx.onSfx?.("click", save);
          ctx.onBack();
        },
        { disabled: ctrl.busy },
      ),
    );
    panel.appendChild(footer);
  }

  ctrl.setOnUpdate(render);
  render();

  if (!ctx.meta) {
    loadMeta(ctrl.assetBase).then((loaded) => {
      meta = loaded;
      render();
    });
  }

  return {
    refresh: render,
    setTab(tab) {
      activeTab = ["settings", "dex"].includes(tab) ? tab : "status";
      render();
    },
    destroy: () => ctrl.dispose(),
  };
}
