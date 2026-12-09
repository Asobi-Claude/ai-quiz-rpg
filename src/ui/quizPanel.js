import "./quizPanel.css";

const PANEL_ATTR = "data-quiz-panel";

/**
 * Deterministic PRNG (Mulberry32) so identical shuffleSeed produces identical choice order.
 * @param {number} seed
 * @returns {() => number}
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns a shuffled array of original indices [0..length-1].
 * @param {number} length
 * @param {number} [shuffleSeed]
 * @returns {number[]}
 */
function shuffledIndices(length, shuffleSeed) {
  const indices = Array.from({ length }, (_, i) => i);
  const rng =
    typeof shuffleSeed === "number" && Number.isFinite(shuffleSeed)
      ? mulberry32(shuffleSeed)
      : Math.random;
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  return indices;
}

/**
 * Only allow http/https URLs for external source links.
 * @param {string|null|undefined} raw
 * @returns {string|null}
 */
function parseSafeHttpUrl(raw) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Mounts a fresh quiz panel container inside #ui without removing sibling UI elements.
 * @returns {HTMLElement}
 */
function mountPanel() {
  const ui = document.getElementById("ui");
  if (!ui) {
    throw new Error("quizPanel: #ui element not found");
  }
  const existing = ui.querySelector(`[${PANEL_ATTR}]`);
  if (existing) existing.remove();

  const panel = document.createElement("section");
  panel.className = "qp-panel";
  panel.setAttribute(PANEL_ATTR, "true");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");
  ui.appendChild(panel);
  return panel;
}

/**
 * @param {HTMLElement} panel
 */
function unmountPanel(panel) {
  if (panel && panel.parentNode) {
    panel.parentNode.removeChild(panel);
  }
}

/**
 * Displays a question overlaid on #ui with shuffled choices and resolves with ORIGINAL choice indices.
 * @param {import('../contracts.js').Question} q
 * @param {{shuffleSeed?:number,eliminated?:number[],strong?:boolean}} [opts]
 * @returns {Promise<{selected:number[]}>} selected = ORIGINAL indices
 */
export function showQuestion(q, opts) {
  const { shuffleSeed, eliminated = [], strong = false } = opts ?? {};
  const elimSet = new Set(Array.isArray(eliminated) ? eliminated : []);
  const isMulti = q.kind === "multi";
  const order = shuffledIndices(q.choices.length, shuffleSeed);

  const panel = mountPanel();
  if (strong) {
    panel.classList.add("is-strong");
  }

  return new Promise((resolve) => {
    let settled = false;
    const picked = new Set();

    if (strong) {
      const banner = document.createElement("div");
      banner.className = "qp-strong-banner";
      banner.setAttribute("role", "status");

      const left = document.createElement("span");
      left.className = "qp-strong-label";
      left.textContent = "⚔ 強敵";

      const right = document.createElement("span");
      right.className = "qp-strong-sub";
      right.textContent = isMulti ? "複数選択・手ごわい相手だ！" : "手ごわい相手だ！";

      banner.appendChild(left);
      banner.appendChild(right);
      panel.appendChild(banner);
    }

    if (isMulti) {
      const meta = document.createElement("div");
      meta.className = "qp-meta";

      const badge = document.createElement("span");
      badge.className = "qp-badge qp-badge--multi";
      badge.textContent = "複数選択";

      const hint = document.createElement("span");
      hint.className = "qp-hint";
      hint.textContent = "当てはまるものをすべて選ぼう";

      meta.appendChild(badge);
      meta.appendChild(hint);
      panel.appendChild(meta);
    }

    const body = document.createElement("div");
    body.className = "qp-body";

    const questionEl = document.createElement("p");
    questionEl.className = "qp-question";
    questionEl.textContent = q.question;
    body.appendChild(questionEl);

    const choicesWrap = document.createElement("div");
    choicesWrap.className = "qp-choices";
    choicesWrap.setAttribute("role", isMulti ? "group" : "radiogroup");
    choicesWrap.setAttribute("aria-label", "選択肢");

    /** @type {HTMLButtonElement|null} */
    let submitBtn = null;

    const updateSubmitState = () => {
      if (!submitBtn) return;
      submitBtn.disabled = picked.size === 0;
      submitBtn.textContent =
        picked.size > 0 ? `こたえる（${picked.size}件選択）` : "こたえる";
    };

    order.forEach((origIdx, displayPos) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "qp-choice";
      btn.dataset.origIndex = String(origIdx);
      btn.dataset.displayIndex = String(displayPos);

      const isElim = elimSet.has(origIdx);
      if (isElim) {
        btn.disabled = true;
        btn.classList.add("is-eliminated");
        btn.setAttribute("aria-disabled", "true");
      } else if (isMulti) {
        btn.setAttribute("aria-pressed", "false");
      }

      const marker = document.createElement("span");
      marker.setAttribute("aria-hidden", "true");
      if (isMulti) {
        marker.className = "qp-check";
        marker.textContent = "";
      } else {
        marker.className = "qp-index";
        marker.textContent = String(displayPos + 1);
      }

      const label = document.createElement("span");
      label.className = "qp-choice-text";
      label.textContent = q.choices[origIdx] ?? "";

      btn.appendChild(marker);
      btn.appendChild(label);

      if (isElim) {
        const tag = document.createElement("span");
        tag.className = "qp-elim-tag";
        tag.textContent = "消去";
        btn.appendChild(tag);
      }

      btn.addEventListener("click", () => {
        if (settled || isElim) return;
        if (!isMulti) {
          settled = true;
          unmountPanel(panel);
          resolve({ selected: [origIdx] });
          return;
        }
        if (picked.has(origIdx)) {
          picked.delete(origIdx);
          btn.classList.remove("is-selected");
          btn.setAttribute("aria-pressed", "false");
          marker.textContent = "";
        } else {
          picked.add(origIdx);
          btn.classList.add("is-selected");
          btn.setAttribute("aria-pressed", "true");
          marker.textContent = "✓";
        }
        updateSubmitState();
      });

      choicesWrap.appendChild(btn);
    });

    body.appendChild(choicesWrap);
    panel.appendChild(body);

    if (isMulti) {
      const footer = document.createElement("div");
      footer.className = "qp-footer";

      submitBtn = document.createElement("button");
      submitBtn.type = "button";
      submitBtn.className = "qp-submit";
      submitBtn.disabled = true;
      submitBtn.textContent = "こたえる";

      submitBtn.addEventListener("click", () => {
        if (settled || picked.size === 0) return;
        settled = true;
        const selected = Array.from(picked).sort((a, b) => a - b);
        unmountPanel(panel);
        resolve({ selected });
      });

      footer.appendChild(submitBtn);
      panel.appendChild(footer);
    }
  });
}

/**
 * Displays the answer explanation on #ui and resolves when the user taps the close button.
 * @param {import('../contracts.js').Question} q
 * @param {{correct:boolean,wrongSelected:number[],detail?:boolean}} [opts]
 * @returns {Promise<void>}
 */
export function showExplanation(q, opts) {
  const { correct = false, wrongSelected = [], detail = false } = opts ?? {};
  const panel = mountPanel();

  return new Promise((resolve) => {
    let settled = false;

    const header = document.createElement("div");
    header.className = `qp-exp-header ${correct ? "is-correct" : "is-wrong"}`;
    header.setAttribute("role", "status");

    const mark = document.createElement("span");
    mark.className = "qp-exp-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = correct ? "○" : "✕";

    const title = document.createElement("span");
    title.textContent = correct ? "せいかい！" : "ざんねん…";

    header.appendChild(mark);
    header.appendChild(title);
    panel.appendChild(header);

    const body = document.createElement("div");
    body.className = "qp-body";

    const answerBox = document.createElement("div");
    answerBox.className = "qp-answer-box";

    const correctRow = document.createElement("div");
    correctRow.className = "qp-answer-row";

    const correctLabel = document.createElement("span");
    correctLabel.className = "qp-answer-label qp-answer-label--correct";
    correctLabel.textContent = "正解";
    correctRow.appendChild(correctLabel);

    const answerSet = new Set(Array.isArray(q.answers) ? q.answers : []);
    for (const idx of answerSet) {
      if (idx >= 0 && idx < q.choices.length) {
        const item = document.createElement("p");
        item.className = "qp-answer-item";
        item.textContent = `○ ${q.choices[idx]}`;
        correctRow.appendChild(item);
      }
    }
    answerBox.appendChild(correctRow);

    const validWrong = Array.isArray(wrongSelected)
      ? wrongSelected.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < q.choices.length)
      : [];

    if (!correct && validWrong.length > 0) {
      const wrongRow = document.createElement("div");
      wrongRow.className = "qp-answer-row";

      const wrongLabel = document.createElement("span");
      wrongLabel.className = "qp-answer-label qp-answer-label--wrong";
      wrongLabel.textContent = "選んだ回答";
      wrongRow.appendChild(wrongLabel);

      for (const idx of validWrong) {
        const item = document.createElement("p");
        item.className = "qp-answer-item";
        const prefix = answerSet.has(idx) ? "○" : "✕";
        item.textContent = `${prefix} ${q.choices[idx]}`;
        wrongRow.appendChild(item);
      }
      answerBox.appendChild(wrongRow);
    }

    body.appendChild(answerBox);

    const expText = document.createElement("p");
    expText.className = "qp-exp-text";
    expText.textContent = q.explanation ?? "";
    body.appendChild(expText);

    if (q.volatile) {
      const volatileBox = document.createElement("div");
      volatileBox.className = "qp-volatile";
      volatileBox.setAttribute("role", "note");
      volatileBox.textContent =
        "⚠ この内容は情報が変わりうる項目です。最新の公式情報もあわせて確認してください。";
      body.appendChild(volatileBox);
    }

    if (detail) {
      const sourceBox = document.createElement("div");
      sourceBox.className = "qp-source";

      const sourceLabel = document.createElement("span");
      sourceLabel.className = "qp-source-label";
      sourceLabel.textContent = "詳しい解説（出典）";
      sourceBox.appendChild(sourceLabel);

      const safeUrl = parseSafeHttpUrl(q.source);
      if (safeUrl) {
        const link = document.createElement("a");
        link.className = "qp-source-link";
        link.href = safeUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        const linkTitle = document.createElement("span");
        linkTitle.className = "qp-source-link-title";
        linkTitle.textContent = "公式ドキュメントを見る ↗";

        const linkUrl = document.createElement("span");
        linkUrl.className = "qp-source-link-url";
        linkUrl.textContent = safeUrl;

        link.appendChild(linkTitle);
        link.appendChild(linkUrl);
        sourceBox.appendChild(link);
      } else if (typeof q.source === "string" && q.source.trim()) {
        const text = document.createElement("span");
        text.className = "qp-source-text";
        text.textContent = q.source.trim();
        sourceBox.appendChild(text);
      } else {
        const empty = document.createElement("span");
        empty.className = "qp-source-empty";
        empty.textContent = "この問題には出典リンクがありません。";
        sourceBox.appendChild(empty);
      }

      body.appendChild(sourceBox);
    }

    panel.appendChild(body);

    const footer = document.createElement("div");
    footer.className = "qp-footer";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "qp-close";
    closeBtn.textContent = "とじる";

    closeBtn.addEventListener("click", () => {
      if (settled) return;
      settled = true;
      unmountPanel(panel);
      resolve();
    });

    footer.appendChild(closeBtn);
    panel.appendChild(footer);
  });
}
