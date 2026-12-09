# AIクイズRPG 作業計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. 各タスクの担当は **自分のタスクの節と「共通ルール」「契約」だけ読む**(クレジット節約)。

**Goal:** 王国 + CCAO-F の6ダンジョン + CCAO-F 最終ボスまでを、戦闘・出題・保存・仲間・店・元気がそろった形で、縦向きスマホで遊べるようにする。

**Architecture:** ゲームの決まり(出題・戦闘・成長・元気・保存)は Phaser にも画面にも依存しない純粋な JS モジュール(`src/core`)にして単体テストする。Phaser は背景・キャラ・演出だけ、問題文と選択肢は Phaser の上に重ねた HTML(`src/ui`)。問題データは変換スクリプトで `public/data/*.json` にして同梱する。

**Tech Stack:** Phaser **3.90.0**(厳密固定、`^` なし)、Vite 8.4.2(devDependency、同じく固定)、Vitest 5.1.2(単体テスト)、素の JS(ES modules、型は JSDoc)、Python(変換スクリプト、`python -X utf8`)。Node.js は `C:\Program Files\nodejs`(PATH に無いので `export PATH="/c/Program Files/nodejs:$PATH"` してから使う)。

**Spec:** `docs/superpowers/specs/2026-12-09-ai-quiz-rpg-design.md`

## Global Constraints

- 範囲: 最初の完成形は「王国 + CCAO-F の6ダンジョン + CCAO-F 最終ボス」。第2の街以降は作らない(仕組みは足せる形に)。
- 画面: 縦向きスマホ(幅390px基準)。問題文・選択肢・解説は HTML 重ね表示。ドット風の日本語フォント(配布可能なもの)。
- 戦闘: 敵1体に1〜3問。複数選択は「強敵」。時間制限なし。不正解のあとは必ず解説。HP0でも町に戻るだけで経験値・記録は失わない。1問あたりの演出は数秒まで。
- ダンジョン: 1分野=1ダンジョン、3フロア+ボス。1フロア約10問、ボス約15問(複数選択多め)。フロア7割以上でクリア、下回っても進み具合と報酬の一部は残る。最終ボスは約15問を CCAO-F の配点どおり全分野から。
- 出題の優先順: 未出題 → 間違えた問題 → 前に出してから日がたった問題。
- 問題データ: 生成AIクイズは `status == "reviewed"` かつ `difficulty == 1` のみ(王国用)。`volatile: true` は使い、解説に「情報が変わりうる」と出す。資格データは全部使う。元データ(`C:\Users\Hiraku\quiz_generation_kit`)は読むだけ、書き換えない。
- 保存: 1問ごとに端末内(ブラウザ)へ保存。書き出し・読み込みあり。失敗は黙って握りつぶさず画面に出す。
- 特技「詳しい解説」: 新しい解説文は作らず、`source` へのリンクを出す。
- 音: 効果音のみ、最初は消音。
- 素材: 配布可能な無料素材(Kenney など)のみ。ライセンスを `CREDITS.md` に書く。仲間の絵だけ AI 生成+ドット絵整形。
- 公開: GitHub Pages、新しい公開リポジトリ。作成と公開はオーナーの OK 後。
- やらない: マップ探索、オンライン、課金、生成AIクイズとの記録連携、本番どおりの模試。
- 数値(HP・ダメージ・経験値・値段・元気)は `src/core/balance.js` の1か所に仮の値で置く。

## Review Focus

1. 選択肢をシャッフルしても正解の対応がずれない(複数選択は「選んだ集合 == `answers` の集合」だけが正解、部分点なし)。→ T2/T3 のテスト。
2. ブラウザの保存が使えない/容量いっぱい/壊れた読み込みファイル: 空の保存へ黙って切り替えない。理由と再試行を出す。→ T4。
3. フロアの途中で閉じて再開: 同じ問題の続きから(進み具合が消えない)。→ T3/T9。
4. 端末の時計が戻る/初回起動: 元気がマイナス・NaN にならない。→ T2。
5. 1分野の問題数がフロアの必要数より少ない・全問正解済み: 出し直しで必ず埋まる。→ T2。

---

## ファイルの持ち場(並行の担当が同じファイルを触らないための決まり)

T0 が **全ファイルの空の枠(スタブ)を先に作って main に入れる**。以降、各タスクは自分の持ち場のファイルだけ編集する。`src/scenes/index.js`・`src/main.js`・`package.json` は T0 のあとは原則触らない(必要なら進行役に依頼)。

| 持ち場 | 内容 | タスク |
| --- | --- | --- |
| `package.json` `vite.config.js` `index.html` `src/main.js` `src/scenes/index.js` `src/contracts.js` `src/core/balance.js`(骨格) `tests/browser/frame.html` | 土台・契約 | T0 |
| `scripts/convert_data.py` `public/data/*` `tests/test_convert.py` | データ変換 | T1 |
| `src/core/picker.js` `skills.js` `genki.js` `progress.js` + 各 `tests/unit/*.test.js` | 出題・実力・元気・成長 | T2 |
| `src/core/battle.js` `economy.js` `world.js` `party.js` + 各テスト | 戦闘・店・世界・仲間 | T3 |
| `src/store/*` `tests/unit/store.test.js` | 保存 | T4 |
| `public/assets/**` `assets/manifest.json` `CREDITS.md` | 素材・フォント・効果音 | T5 |
| `public/assets/companions/**` | 仲間6人の絵 | T6 |
| `src/ui/quizPanel.js` `quizPanel.css` `tests/browser/quiz.html` | 問題の重ね表示 | T7 |
| `src/scenes/Boot.js` `Title.js` `Town.js` `World.js` | 起動・町・世界 | T8 |
| `src/scenes/Battle.js` `src/ui/battleHud.js` | 戦闘画面 | T9 |
| `src/scenes/Tavern.js` `Shop.js` `Status.js` `src/ui/menus.js` `menus.css` | 酒場・店・ステータス・設定 | T10 |
| `src/flow/*.js` `tests/unit/flow.test.js` | ダンジョン進行の統合 | T11 |
| `.github/workflows/*` `README.md` | 公開 | T13 |

## 契約(全タスクが従う。T0 が `src/contracts.js` に JSDoc と定数で書く)

**Question**(`public/data/*.json` の要素。T1 が作り、全員が読む):
`{ id: string, pool: "genai"|"ccao-f", group: string /* 実力のキー: genai は "c1".."c6"、資格は "d1".."d6" */, kind: "single"|"multi", question: string, choices: string[], answers: number[] /* 元の選択肢順の添字 */, explanation: string, source: string|null, volatile: boolean }`
ファイル: `public/data/genai-lv1.json`、`public/data/ccao-f.json`(配列)、`public/data/meta.json`(`{ genaiCategories:[{id,name,short}], exams:{ "ccao-f":{code,name,domains:[{domain,ja,weight}]} } }`)。

**スキルのキー:** `"<pool>:<group>"`(例 `"ccao-f:d3"`、`"genai:c1"`)。

**Save**(`src/contracts.js` の `createSave(now)` が返す。型は JSDoc):
`{ v:1, hero:{level,exp,hp,maxHp,mp,maxMp,gold}, items:{potion:number,water:number}, weapon:string|null, party:string[] /* 仲間id */, tavern:string[] /* 最大3 */, history:{[qid]:{seen,wrong,lastAt,lastCorrect}}, recent:{[skillKey]:boolean[] /* 直近30 */}, genki:{[skillKey]:{since:number,n:number}}, clears:{[locationId]:{floors:number /* 0-3 */, boss:boolean, bestRate:number[]}}, run:null|{locationId,floor,qIds:string[],idx,correct,enemyHp,heroHp}, settings:{sound:boolean}, updatedAt:number }`
時刻は全部 `Date.now()` 形式のミリ秒の数値。純粋関数は `now` と乱数 `rng: () => number` を引数で受け取る(テスト可能にする)。純粋関数は Save を**書き換えず新しい Save を返す**。

**場所のid:** `"kingdom"`、`"ccao-f-d1"`〜`"ccao-f-d6"`、`"ccao-f-final"`。**仲間のid:** `"ccao-f-d1"`〜`"d6"` と同じ分野番号で `"mate-d1"`〜`"mate-d6"`。

**モジュールの境界(署名。T0 がスタブで置く):**
- `core/picker.js`: `pickQuestions(bank: Question[], save: Save, n: number, rng, now): Question[]`(優先順は Global Constraints。`bank` が `n` 未満でも重複して `n` 個返す。`weights?` オプションで最終ボスの配点出題: `pickWeighted(banksByGroup, weights, save, n, rng, now): Question[]`)
- `core/skills.js`: `skillRate(save, key): number /* 0..1、記録なしは 0 */`、`skillLevel(rate): number /* 1..10 */`
- `core/genki.js`: `genkiValue(save, key, now): number /* 0..100 */`、`recordGenki(save, key, now): Save`(`progress.applyAnswer` から呼ばれる)
- `core/progress.js`: `applyAnswer(save, q: Question, correct: boolean, now): Save`(history・recent・genki を更新)、`gainExp(save, amount): Save`(レベルアップ込み)、`isCorrect(q, selected: number[]): boolean`
- `core/battle.js`: `startBattle(save, enemy, questions): BattleState`、`answer(state, selected:number[], skillEffect?): { state, correct, damageDealt, damageTaken, finished }`、`useSkill(state, skillId, party, save): BattleState`(特技: `"eliminate"` 選択肢を1つ消す、`"detail"` 出典リンクを出す、`"retry"` 間違えた問題をもう一度)。HP は `BattleState.heroHp`。
- `core/economy.js`: `ITEMS`、`buy(save, itemId): Save | { error }`、`useItem(save, itemId): Save`、`rewardFor(rate, floorKind): { gold, items }`
- `core/world.js`: `LOCATIONS`、`isUnlocked(save, locationId): boolean`、`floorQuestionCount(locationId, floor): number`、`floorPassed(correct, total): boolean`(7割)
- `core/party.js`: `COMPANIONS`、`companionPower(save, id, now): number`(`skillRate` と `genkiValue` から)、`tavernPick(save, ids: string[]): Save`(3人まで、2人以上のとき)
- `store/store.js`: `async openStore(): Promise<Store>`、`Store = { load(): Promise<Save|null>, save(s: Save): Promise<void>, exportJson(): Promise<string>, importJson(text: string): Promise<Save /* 重複を足さず検証してから */>, status(): { backend:"indexeddb"|"localstorage", persisted:boolean, error:string|null } }`
- `ui/quizPanel.js`: `showQuestion(q, opts: { shuffleSeed?:number, eliminated?:number[], strong?:boolean }): Promise<{ selected:number[] }>`、`showExplanation(q, { correct:boolean, wrongSelected:number[], detail?:boolean }): Promise<void>`(`detail` なら `source` リンクを出す。`volatile` なら「情報が変わりうる」を出す)。選択肢のシャッフルは UI 内で行い、返す `selected` は**元の添字**。
- `assets/manifest.json`: `{ images:{key:path}, sprites:{key:{path,frameWidth,frameHeight}}, sfx:{key:path}, font:{family,path} }`。シーンは key だけで参照する。

**ブランチ・マージ:** 1タスク=1ブランチ `task/tN-<名前>`、1 worktree、1担当。`main` へは進行役が確認(`npm test` と該当ブラウザ確認)後にマージ。コミットは小さく頻繁に。

**テスト方針:**
- ロジック(`src/core`・`src/store`・`src/flow`・変換)は Vitest(`npm test`)/ pytest 相当の assert 付きスクリプト。画面は含めない。
- 画面は `npm run dev` + 幅390pxの iframe(`tests/browser/frame.html`)で確認。ヘッドレス Edge は幅が約754pxになり IndexedDB も動かないため、**幅は iframe、保存は偽の IndexedDB**(`fake-indexeddb`)で確認する。確認用ページは**公開領域(`public/`)に置かない**(保存領域を書き換えるため)。
- bash の heredoc では二重バックスラッシュが潰れる。`.bat` に日本語を書かない。

## ビルドとフォルダ

```
ai-quiz-rpg/
  index.html  package.json  vite.config.js (base: "./" ← GitHub Pages のサブパス対応)
  CREDITS.md  README.md
  scripts/convert_data.py
  public/data/ public/assets/{tiles,monsters,ui,companions,sfx,fonts}/
  assets/manifest.json
  src/main.js  src/contracts.js
  src/core/  src/store/  src/flow/  src/ui/  src/scenes/
  tests/unit/  tests/browser/
```
`npm run dev`(Vite)、`npm run build`(`dist/`)、`npm test`(Vitest)。`dist/` を GitHub Pages に置く。

---

## タスク一覧と順番

| 波 | タスク | 担当 | 理由 | 並行 |
| --- | --- | --- | --- | --- |
| 0 | T0 土台と契約 | Claude Code | 契約を正確に決める要。後続の前提 | 単独・最初 |
| 1 | T1 データ変換 | Claude Code | 規則(status・volatile・形式)を取りこぼせない | T2〜T7 と並行 |
| 1 | T2 出題・実力・元気・成長 | Claude Code | TDD の純ロジック | 並行 |
| 1 | T3 戦闘・店・世界・仲間 | Claude Code | TDD の純ロジック | 並行 |
| 1 | T4 保存 | Claude Code | 過去に保存で事故があった。慎重さが要る | 並行 |
| 1 | T5 素材・フォント・効果音・CREDITS | Antigravity | ブラウザでの素材探しとライセンス確認が中心。止まっても他は待たない | 並行 |
| 1 | T6a 仲間の絵(最初の1人) | Antigravity | 画像生成が得意、独立 | 並行 → **オーナー確認** |
| 1 | T7 問題の重ね表示(HTML/CSS) | Antigravity | 見た目中心で、テストページ単体で完結。止まっても他は待たない | 並行 |
| 2 | T6b 残り5人の絵 | Antigravity | T6a の承認後。他と無関係 | T8〜T10 と並行 |
| 2 | T8 起動・町・世界(Phaser) | Claude Code | 契約・モジュールをつなぐ | T9, T10 と並行(波1が main に入ってから) |
| 2 | T9 戦闘画面 | Claude Code | `battle`・`quizPanel`・保存の結線 | 並行 |
| 2 | T10 酒場・店・ステータス・設定 | Antigravity | 一覧・ボタン中心の画面。結線は契約どおりで薄い。止まっても他は待たない | 並行 |
| 3 | T11 ダンジョン進行の統合 | Claude Code | フロア・ボス・最終ボス・解放・仲間加入・再開。壊れやすい | T9/T10 の後 |
| 4 | T12 調整と通し確認 | Claude Code | 数値調整・縦向き確認・不具合修正 | T11 の後 |
| 5 | T13 公開 | Claude Code | **オーナー OK 後**。Pages 設定 | T12 の後 |
| 5 | オーナー実機確認 | オーナー | スマホで遊ぶ | T13 の後(公開 URL または同一 Wi-Fi) |

並行の組: **{T1, T2, T3, T4, T5, T6a, T7}**(T0 後)、**{T6b, T8, T9, T10}**(波1マージ後)。Antigravity が5時間上限で止まっても、T5/T6/T7/T10 は他のタスクが待たない作りにしてある(T7・T10 が止まった場合は、T9/T11 は `quizPanel` と `menus` の簡易スタブで先に進め、あとで差し替える)。

## オーナー確認が要る所

- **(a)** T6a が最初の1人(`mate-d1`)を描いたら、進行役がオーナーに見せる。OK 後に T6b(残り5人)。
- **(b)** 新しい公開リポジトリの作成と GitHub Pages 公開(T13)は、オーナーの OK 後。それまでは非公開のローカルで進める。
- **(c)** T12 のあと、オーナーがスマホで遊んで確認する(元気・保存・読みやすさを見てもらう)。

---

### Task 0: 土台と契約

**担当:** Claude Code(`--agent claude --model sonnet`)。**読む範囲:** この計画の「契約」「ビルドとフォルダ」だけ。

**Files:** Create: `package.json`, `vite.config.js`, `index.html`, `src/main.js`, `src/contracts.js`, `src/core/balance.js`, 契約に出てくる全モジュールの署名だけのスタブ(`src/core/*.js` `src/store/store.js` `src/ui/quizPanel.js` `src/scenes/*.js`)、`src/scenes/index.js`、`assets/manifest.json`(空の枠)、`tests/browser/frame.html`、`.gitignore`(`node_modules` `dist`)。

**Interfaces:** Produces: 契約の全署名(スタブは `throw new Error("not implemented")`)、`createSave(now: number): Save`、Phaser 設定(幅390×高さ844の縦、`Scale.FIT`、`parent` は `#game`、HTML 重ね用の `#ui` 要素)。

- [ ] **Step 1: 失敗するテスト** `tests/unit/contracts.test.js`: `createSave(1000)` が契約どおりのキーを持つ(`v===1`、`hero.level===1`、`party` は `[]`、`run===null`、`settings.sound===false`、`updatedAt===1000`)。
- [ ] **Step 2: 実行して失敗を確認:** `npm test`(Expected: FAIL `createSave is not defined`)
- [ ] **Step 3: 実装:** `npm init`、依存を**バージョン固定**で追加(`npm i --save-exact phaser@3.90.0`、`npm i -D --save-exact vite@8.4.2 vitest@5.1.2 fake-indexeddb`)。`createSave` と上のファイルを作る。`balance.js` は仮の値(`HERO_BASE_HP`、`EXP_PER_CORRECT`、`GENKI_STEPS` など名前付き定数)の骨格。
- [ ] **Step 4: 確認:** `npm test`(PASS)、`npm run build` が通り、`npm run dev` の画面が iframe(幅390)で空の Phaser 画面になる。
- [ ] **Step 5: コミット:** `git add -A && git commit -m "feat: scaffold, contracts and module stubs"`。進行役がマージ。**これが済むまで波1は始めない。**

### Task 1: データ変換

**担当:** Claude Code(`--agent claude --model sonnet`)。**読む範囲:** 契約の Question 節、`quiz_generation_kit` の `data/` `cert/data/ccao-f.json` `cert/exams.json` の先頭数件と構造だけ(全問は読まない)。

**Files:** Create: `scripts/convert_data.py`, `tests/test_convert.py`, `public/data/genai-lv1.json`, `public/data/ccao-f.json`, `public/data/meta.json`。

**Interfaces:** Consumes: Question 契約。Produces: 上の3ファイル(他のタスクは `fetch("./data/...")` / テストでは直接読む)。

- [ ] **Step 1: 失敗するテスト** `tests/test_convert.py`(assert 方式、`python -X utf8 tests/test_convert.py`): ①`draft`/`retired`/`difficulty != 1` は出力に含まれない ②`answer: 0`(単一)が `answers: [0]`・`kind: "single"` になる ③資格の `answers` 2個以上が `kind: "multi"` ④`volatile: true` の問題は `explanation` の末尾に「※この内容は情報が変わりうる」を含む ⑤`group` が生成AIは `c1`〜`c6`、資格は `domain` から `d1`〜`d6` ⑥出力の `id` が重複しない ⑦CCAO-F の出力が 182 問、各分野 27/36/29/33/26/31 問(2026-12-09 時点。データが増えたら期待値を更新)⑧元のファイルの更新日時・内容が変わっていない。
- [ ] **Step 2: 実行して失敗を確認:** `python -X utf8 tests/test_convert.py`(FAIL)
- [ ] **Step 3: 実装** `convert(src_root: str, out_dir: str) -> dict`(件数の辞書を返す)。元は読むだけ。`source` が無ければ `null`。`meta.json` は `cert/exams.json` の `ccao-f` と `data/categories.json` から。UTF-8、`ensure_ascii=False`。再実行しても同じ出力(冪等)。
- [ ] **Step 4: 確認:** テスト PASS、`public/data` の合計サイズを報告(大きすぎれば進行役に相談)。
- [ ] **Step 5: コミット:** `git commit -m "feat: convert quiz data for the game"`

### Task 2: 出題・実力・元気・成長

**担当:** Claude Code(`--agent claude --model sonnet`)。**読む範囲:** 契約、Global Constraints の出題・成長、`src/contracts.js`、`balance.js`。

**Files:** Modify: `src/core/picker.js` `skills.js` `genki.js` `progress.js`。Test: `tests/unit/{picker,skills,genki,progress}.test.js`。

**Interfaces:** Consumes: `Save`・`Question`・`balance.js`。Produces: 契約の `pickQuestions` `pickWeighted` `skillRate` `skillLevel` `genkiValue` `recordGenki` `applyAnswer` `gainExp` `isCorrect`。

- [ ] **Step 1: 失敗するテスト**(名前と主な assert):
  - `picker: unseen before wrong before stale`: 未出題 → 間違えた → 古い順に返る。
  - `picker: bank smaller than n repeats questions to fill n`、`picker: all solved still fills n`(Review Focus 5)。
  - `pickWeighted: counts follow weights over 15`(配点 15/20/15/18/15/17 → 合計15問で各分野が配点に比例、合計がちょうど15)。
  - `isCorrect: multi needs exact set`(`answers:[0,2]` に `[0]`・`[0,1,2]` は false、`[2,0]` は true)(Review Focus 1)。
  - `skillRate: last 30 only`(35問記録で古い5問は無視)、`skillRate: no record is 0`、`skillLevel` は 0→1、1→10。
  - `genkiValue: 100 within 2 days, drops at 3 and 7 days per GENKI_STEPS`、`genkiValue: clock going backwards never below 0 or above 100, never NaN`(Review Focus 4)。
  - `recordGenki: five answers after a drop restores to 100`。
  - `applyAnswer: updates history, recent, genki and does not mutate the input save`。
  - `gainExp: levels up at threshold and carries the remainder`。
- [ ] **Step 2: 実行して失敗を確認:** `npm test -- tests/unit/picker.test.js`(FAIL)
- [ ] **Step 3: 実装:** 上の署名どおり。`genki` は契約の Save の `genki[key] = {since, n}` と「元気の考え方」(100なら最後に解いた時刻から数える。下がったら5問で `since=now,n=0`)で。数値は `balance.js` の定数から読む(目安: 3日で -20、7日で -60)。
- [ ] **Step 4: 実行して成功を確認:** `npm test`(PASS)
- [ ] **Step 5: コミット:** `git commit -m "feat(core): picker, skills, genki, progress"`

### Task 3: 戦闘・店・世界・仲間

**担当:** Claude Code(`--agent claude --model sonnet`)。**読む範囲:** 契約、Global Constraints の戦闘・ダンジョン、`contracts.js`、`balance.js`、T2 の署名(実装は読まない、署名だけ使う)。

**Files:** Modify: `src/core/battle.js` `economy.js` `world.js` `party.js`。Test: `tests/unit/{battle,economy,world,party}.test.js`。

**Interfaces:** Consumes: `isCorrect`、`companionPower` が使う `skillRate`/`genkiValue`(T2 完成までは `vi.mock` か手書きスタブで並行)。Produces: 契約どおり。`BattleState = { enemy:{name,hp,maxHp,strong:boolean}, qIdx:number, questions:Question[], heroHp:number, mp:number, eliminated:number[], log:string[] }`。

- [ ] **Step 1: 失敗するテスト:**
  - `battle: correct answer damages enemy, wrong answer damages hero`、`battle: multi question marks the enemy strong`、`battle: enemy has 1-3 questions`。
  - `battle: hero hp 0 finishes without losing exp or history`(Global の「町に戻るだけ」。`finished` かつ経験値・記録は保持)。
  - `battle: eliminate removes exactly one wrong choice and costs MP`、`battle: eliminate with 0 MP is refused`、`battle: retry re-queues the last wrong question`、`battle: detail flags source link`。
  - `economy: buy fails with error when gold is short; succeeds and deducts gold`、`economy: potion restores HP up to maxHp`。
  - `world: kingdom unlocked at start; ccao-f-d1..d6 locked until kingdom boss; final unlocked only after all six bosses`、`world: floorPassed is true at 7 of 10 and false at 6 of 10`、`world: floorQuestionCount is 10 for floors, 15 for boss`。
  - `party: mate joins when its dungeon boss cleared`、`party: tavernPick needs 2+ companions and at most 3 ids`、`party: companionPower scales with skillRate and genki`。
- [ ] **Step 2: 実行して失敗を確認:** `npm test -- tests/unit/battle.test.js`(FAIL)
- [ ] **Step 3: 実装:** 契約の署名どおり、純関数・Save を書き換えない。敵の種類は名前と HP の表(`balance.js` に追記しない。`src/core/battle.js` 内の定数)。
- [ ] **Step 4: 成功を確認:** `npm test`(PASS)
- [ ] **Step 5: コミット:** `git commit -m "feat(core): battle, economy, world, party"`

### Task 4: 保存

**担当:** Claude Code(`--agent claude --model sonnet`)。**読む範囲:** 契約の Save と store、Global の保存、Obsidian ノート「生成AIクイズ問題データ作成」の「記録の保存」「つまずいたこと」だけ。

**Files:** Create: `src/store/store.js` `idb.js` `validate.js`。Test: `tests/unit/store.test.js`(`fake-indexeddb` を使う)。

**Interfaces:** Produces: 契約の `openStore` と `Store`。`validateSave(obj): Save`(不正なら `Error` を投げる)。

- [ ] **Step 1: 失敗するテスト:** `store: save then load returns the same save`、`store: open waits up to 20s, then reports error (does not silently switch to an empty store)`(Review Focus 2)、`store: indexeddb unavailable falls back to localStorage and status().backend says so`、`store: quota error is surfaced in status().error and save() rejects`、`store: importJson rejects corrupt json, wrong v, missing hero, without touching the current save`、`store: exportJson then importJson round-trips`、`store: requests persistent storage and status().persisted reflects it`。
- [ ] **Step 2: 実行して失敗を確認:** `npm test -- tests/unit/store.test.js`(FAIL)
- [ ] **Step 3: 実装:** IndexedDB を基本、使えなければ localStorage(その旨を `status()` に出す)。待ちは20秒(過去の3秒切り捨ての失敗を繰り返さない)。`navigator.storage.persist()` を要求。書き込みは1問ごとに呼ばれる前提で、直列化(書き込みキュー)する。
- [ ] **Step 4: 成功を確認:** `npm test`(PASS)
- [ ] **Step 5: コミット:** `git commit -m "feat(store): indexeddb save with export/import"`

### Task 5: 素材・フォント・効果音・CREDITS

**担当:** Antigravity(`--agent antigravity --model gemini-4-neon-high`)。**理由:** ブラウザで素材を探してライセンスを読む作業が中心。止まっても他のタスクは待たない(スタブ画像で進む)。**読む範囲:** 契約の `manifest.json`、Global の素材。

**Files:** Create: `public/assets/{tiles,monsters,ui,sfx,fonts}/**`、`assets/manifest.json`(画像・スプライト・効果音・フォントの key と path)、`CREDITS.md`。

**Interfaces:** Produces: 契約の manifest。必須の key: 王国・草原・ダンジョン6種の背景(色違いで可)、モンスター6種以上(ボス2種含む)、主人公、町の建物(店・酒場・ダンジョン入口)、HP/MP バー・ボタン等 UI、効果音(`correct` `wrong` `hit` `levelup` `buy` `click`)、日本語ドット風フォント(`family`/`path`)。

- [ ] **Step 1: 確認項目を書く:** `tests/unit/assets.test.js`(Claude Code/進行役が実行): manifest の全 path が存在する、`CREDITS.md` に manifest の全素材のライセンス名と URL がある。
- [ ] **Step 2: 実行して失敗を確認:** `npm test -- tests/unit/assets.test.js`(FAIL)
- [ ] **Step 3: 素材を集める:** Kenney(CC0)など**再配布可**のものだけ。フォントは OFL など再配布可のドット風日本語フォント。1素材ごとに作者・ライセンス・URL を `CREDITS.md` に書く。ライセンスが確かでないものは使わない。仲間の絵はここでは作らない。
- [ ] **Step 4: 成功を確認:** `npm test -- tests/unit/assets.test.js`(PASS)
- [ ] **Step 5: コミット:** `git commit -m "feat(assets): free assets, font, sfx and credits"`

### Task 6a / 6b: 仲間の絵

**担当:** Antigravity(`--agent antigravity --model gemini-4-neon-high`)。**理由:** 画像生成・整形が得意、独立している。**読む範囲:** Global の素材、CCAO-F の6分野名(`public/data/meta.json`、T1 前なら `cert/exams.json` の `ccao-f`)。

**Files:** Create: `public/assets/companions/mate-d1.png`〜`mate-d6.png`(各64×64のドット絵+顔アイコン用 32×32)、`public/assets/companions/NOTES.md`(使った道具・プロンプト・ライセンス。道具の利用規約が商用/公開可かも書く)。manifest への追加は T5 の持ち場なので、**進行役にキー名を渡して追記してもらう**。

- [ ] **6a Step 1:** 分野1「タスク定義とプロンプト」の人(`mate-d1`)を1人だけ描く(AI で描いてドット絵に整える)。道具と手順を `NOTES.md` に残す。画風は他の素材(Kenney)になじむ色数・線の太さに。
- [ ] **6a Step 2: 確認:** 64×64 であること、背景が透過であること、公開してよい生成物であること(道具の規約)を確認し、進行役に報告する。
- [ ] **6a Step 3: ゲート — オーナーに見せる。承認されるまで 6b に進まない。** 直しの指示が出たら 6a をやり直す。
- [ ] **6b Step 1:** 承認された画風で `mate-d2`〜`mate-d6` を描く(分野ごとの人物像は分野名から決め、`NOTES.md` に一覧)。
- [ ] **6b Step 2: コミット:** `git commit -m "feat(assets): companion art"`(6a と 6b は別コミット)

### Task 7: 問題の重ね表示(HTML/CSS)

**担当:** Antigravity(`--agent antigravity --model gemini-4-neon-high`)。**理由:** 読みやすさ・見た目の仕事で、テストページ単体で完結し、止まっても他は簡易スタブで進める。**読む範囲:** 契約の `ui/quizPanel.js` と Question、Global の画面・戦闘。

**Files:** Modify: `src/ui/quizPanel.js`、Create: `src/ui/quizPanel.css`、`tests/browser/quiz.html`(単体確認用。`public/` に置かない)。

**Interfaces:** Produces: 契約の `showQuestion` `showExplanation`。`#ui` 要素に重ねる。選択肢はシャッフルして表示し、返す `selected` は元の添字。複数選択はチェック式+「こたえる」ボタン。`eliminated` の選択肢は薄く押せなくする。`strong:true` は「強敵」の帯を出す。

- [ ] **Step 1: 確認ページを書く:** `tests/browser/quiz.html` に、単一・複数・長文(120字の問題文、4×60字の選択肢)・`volatile` ありの問題4件を流し込むボタン。
- [ ] **Step 2: 実装前の状態を確認:** ページを開くとスタブが投げて何も出ない。
- [ ] **Step 3: 実装:** 幅390pxで問題文・選択肢が横スクロールなしで読める、タップ領域は44px以上、解説は閉じるボタンで戻る。`shuffleSeed` が同じなら同じ並び(再開時に同じ表示にするため)。
- [ ] **Step 4: 確認:** 幅390pxの iframe(`tests/browser/frame.html`)で4件を表示し、スクリーンショットを1枚、進行役に渡す。選んだ添字が元の順に戻っていることを `console.log` で確認。
- [ ] **Step 5: コミット:** `git commit -m "feat(ui): quiz overlay panel"`

### Task 8: 起動・町・世界

**担当:** Claude Code(`--agent claude --model sonnet`)。**読む範囲:** 契約、`src/scenes/Boot.js` `Title.js` `Town.js` `World.js` のスタブ、`assets/manifest.json`、`core/world.js` の署名。

**Files:** Modify: `src/scenes/Boot.js` `Title.js` `Town.js` `World.js`。

**Interfaces:** Consumes: `openStore`、manifest、`isUnlocked`、`LOCATIONS`、`LOCATIONS` からの選択画面。Produces: シーンの引き継ぎ `this.scene.start("Battle", { locationId, kind: "floor"|"boss"|"final" , floor })`(T9/T11 が受ける。`registry` に `store` と `save` を置く: `this.registry.get("save")` / `this.registry.set("save", next)`)。

- [ ] **Step 1: 確認手順を書く:** `tests/browser/` の手順メモ(README に書く)。保存の読み込み失敗時は、Boot が理由と「もう一度」ボタンを出す(空の保存で始めない)。
- [ ] **Step 2: 実装:** Boot(アセット読み込み・保存を開く・日本語フォント待ち)→ Title → Town(店・酒場・ステータス・出発のボタン、ボタンの先は T10 のシーン名 `"Shop"` `"Tavern"` `"Status"`)→ World(場所の一覧、未解放は鍵表示、クリア表示)。途中の `run` があれば Title で「つづきから」。
- [ ] **Step 3: 確認:** 幅390pxの iframe で Boot → Title → Town → World が遷移し、保存を消すと新規、保存失敗を偽装すると理由が出る。
- [ ] **Step 4: コミット:** `git commit -m "feat(scenes): boot, title, town, world"`

### Task 9: 戦闘画面

**担当:** Claude Code(`--agent claude --model sonnet`)。**読む範囲:** 契約、`core/battle.js` の署名と `BattleState`、`ui/quizPanel.js` の署名、manifest。

**Files:** Modify: `src/scenes/Battle.js`、Create: `src/ui/battleHud.js`(HP/MP バー・特技ボタン・アイテムボタン)。

**Interfaces:** Consumes: `startBattle` `answer` `useSkill` `useItem` `showQuestion` `showExplanation` `applyAnswer` `store.save`。Produces: `Battle` シーンは `{locationId, kind, floor}` を受けて、1戦分(複数の敵)を `core/flow`(T11)の `nextBattle()` に問い合わせる。T11 完成前は、固定の問題リストで1体と戦う仮の入口(`?debug=1`)を持つ。

- [ ] **Step 1: 失敗するテスト:** なし(画面)。ただし結線部分で純関数にできるものは `src/scenes/battleLogic.js` に出して `tests/unit/battleLogic.test.js` でテストする: `afterAnswer(save, q, selected, now) -> { save, correct }` が `isCorrect`・`applyAnswer`・`gainExp` を順に呼び、**1問ごとに保存**する前提の戻り値を返す。
- [ ] **Step 2: 実装:** 敵の登場 → 問題 → 解説(**不正解のあと必ず**)→ ダメージ演出(数秒以内)→ 次。1問ごとに `store.save`(`await` し、失敗は画面に理由を出して再試行)。特技ボタンで MP を使う。HP0で町に戻る(経験値・記録はそのまま)。
- [ ] **Step 3: 確認:** 幅390pxの iframe で、正解・不正解・複数選択・特技3種・HP0・途中で閉じて再開(`run`)を一通り。1問の演出が3秒を超えないこと。
- [ ] **Step 4: コミット:** `git commit -m "feat(scenes): battle scene"`

### Task 10: 酒場・店・ステータス・設定

**担当:** Antigravity(`--agent antigravity --model gemini-4-neon-high`)。**理由:** 一覧とボタン中心の画面で、結線は契約どおりで薄い。止まっても他は待たない(Town のボタンは遷移先が無ければ「準備中」)。**読む範囲:** 契約の `core/economy` `party` `skills` `genki` の署名と `store`、manifest、`ui/quizPanel.css`(見た目をそろえるため)。

**Files:** Modify: `src/scenes/Tavern.js` `Shop.js` `Status.js`、Create: `src/ui/menus.js` `menus.css`、`tests/browser/menus.html`。

**Interfaces:** Consumes: `buy` `useItem` `tavernPick` `companionPower` `skillRate` `skillLevel` `genkiValue` `store.exportJson/importJson/status`。Produces: Shop(品ぞろえは `ITEMS`)、Tavern(仲間2人以上で3人選ぶ。足りなければ理由を表示)、Status(主人公のレベル・HP・MP・所持金・分類/分野ごとの実力バーと仲間の元気。**場所ごとに生成AIの6分類/資格の6分野を切り替え**)、設定(消音の切り替え、書き出し・読み込み、保存状態の表示=`status()`)。

- [ ] **Step 1: 確認ページ:** `tests/browser/menus.html` に、偽の Save(仲間0人・3人・6人、お金が足りる/足りない)を流し込むボタン。
- [ ] **Step 2: 実装:** 変更のたびに `registry` の `save` を差し替え `store.save`。書き出しは共有/ダウンロード、読み込みは検証失敗時に理由を表示(上書きしない)。
- [ ] **Step 3: 確認:** 幅390pxで各画面の文字が読めること、お金不足の購入が拒否されること、仲間1人の酒場は選べないこと。スクリーンショットを渡す。
- [ ] **Step 4: コミット:** `git commit -m "feat(scenes): tavern, shop, status, settings"`

### Task 11: ダンジョン進行の統合

**担当:** Claude Code(`--agent claude --model sonnet`)。**読む範囲:** 契約、`core/world.js` `picker.js` `party.js` の署名、`Battle.js` の入口、`Town/World` のシーン引き継ぎ。

**Files:** Create: `src/flow/dungeon.js`(`startRun(save, locationId, kind, floor, now, rng): Save`、`nextBattle(save): { enemy, questions } | null`、`finishFloor(save, now): { save, passed, rewards }`)、`src/flow/final.js`、Test: `tests/unit/flow.test.js`。Modify: `Battle.js` の仮入口を `nextBattle` へ(T9 の持ち場だが、T9 マージ後に T11 が1か所だけ触る)。

**Interfaces:** Consumes: `pickQuestions` `pickWeighted` `floorQuestionCount` `floorPassed` `rewardFor` `isUnlocked` `gainExp` `tavernPick`。Produces: フロア約10問を敵(1〜3問ずつ)に割り振る、ボス15問(複数選択を多めに)、最終ボス(配点出題)、フロア結果での経験値ボーナス(正答率に比例)・報酬(下回っても一部)、ボス撃破で次の解放と仲間加入、`run` の保存・再開。

- [ ] **Step 1: 失敗するテスト:** `flow: floor has 10 questions split into 1-3 per enemy`、`flow: boss has 15 questions with at least half multi when the bank has enough`、`flow: below 70% fails the floor but keeps exp and part of the rewards`、`flow: 3 floors then boss clears the dungeon and adds mate-dN`(Review Focus 3 も: `flow: run saved mid-floor resumes at the same idx with the same qIds`)、`flow: after six bosses the final is unlocked and draws 15 by weights`、`flow: tavern party (kingdom field) draws only from the chosen three domains`(「修行の野」)。
- [ ] **Step 2: 実行して失敗を確認:** `npm test -- tests/unit/flow.test.js`(FAIL)
- [ ] **Step 3: 実装:** 上の署名。純関数・Save を書き換えない。
- [ ] **Step 4: 成功を確認:** `npm test`(PASS)、幅390pxの iframe で王国 → ダンジョン1 → 仲間加入までを通して遊ぶ。
- [ ] **Step 5: コミット:** `git commit -m "feat(flow): dungeon run, boss, final boss"`

### Task 12: 調整と通し確認

**担当:** Claude Code(`--agent claude --model sonnet`)。**読む範囲:** `balance.js`、`flow`、Global Constraints、今までの確認メモ。

**Files:** Modify: `src/core/balance.js`(数値のみ)、必要な不具合修正(持ち場を超える修正は小さく、コミットメッセージに明記)、`tests/browser/README.md`(確認手順)。

- [ ] **Step 1: 確認項目を書く:** ①1フロア約10問が約5分、1回5〜10分で区切れる ②王国 → 6ダンジョン → 最終ボスを最後まで通せる(`?debug=1` で早送り可)③元気が時計を進めると下がり、5問で戻る ④HP0でも記録が残る ⑤閉じて開くと進み具合が残る ⑥書き出し・読み込み ⑦全画面が幅390pxで読める ⑧`npm run build` の `dist/` が単独で動く(`base: "./"`)。
- [ ] **Step 2: 通して遊び、不具合と数値の違和感を直す。** 難しすぎ・易しすぎは `balance.js` で調整。
- [ ] **Step 3: 確認:** `npm test` 全 PASS、`npm run build` 成功、項目①〜⑧を報告。
- [ ] **Step 4: コミット:** `git commit -m "chore: balance and end-to-end fixes"`。進行役が確認して、**オーナーのスマホ確認(c)へ**。

### Task 13: 公開(オーナーの OK 後だけ)

**担当:** Claude Code(`--agent claude --model sonnet`)。**読む範囲:** `package.json`、`README.md`。**開始条件: 進行役からオーナー OK の連絡があったとき。**

**Files:** Create: `.github/workflows/pages.yml`(`npm ci` → `npm run build` → `dist/` を Pages へ)、`README.md`(遊び方・データの再変換手順・素材クレジットへのリンク)。

- [ ] **Step 1:** `gh auth status` で `Asobi-Claude` を確認。新しい**公開**リポジトリを作成(名前は進行役が指定)、`main` を push。
- [ ] **Step 2:** Pages を有効にして Actions を実行。`gh run watch <id> --exit-status`、失敗時は `gh run view <id> --log-failed`。
- [ ] **Step 3: 確認:** 公開 URL を幅390pxで開いてタイトル → 町 → 1戦、`CREDITS.md` が公開されていることを確認し、URL を進行役に報告。
- [ ] **Step 4: コミット:** `git commit -m "chore: publish with github pages"`

---

## 進行役が決めること(オーナー確認ではないもの)

- **Phaser のバージョン:** npm の最新は 4.2.1。この計画は実績と資料が多い **3.90.0**(3系の最終版)に固定した。4系にしたければ T0 の1行を変える(T0 の前に決める)。
- Antigravity の枠が尽きたときの代替(T5/T7/T10 は Claude Code が代わりに担当できる。契約が同じなので差し替えは簡単)。
- 新リポジトリ名(T13 の前)。
- PWA(オフライン対応)は今回の範囲外にした。要るなら T13 の後に別タスクで追加。

## セルフレビュー

- 設計の要件 → タスク: 戦闘(T3/T9)、出題の優先順(T2)、保存(T4/T9)、仲間・酒場・特技(T3/T10/T11)、元気(T2/T10)、店・アイテム(T3/T10)、世界の解放・ダンジョン・最終ボス(T3/T11)、素材・クレジット(T5/T6)、変換(T1)、公開(T13)、実機確認(T12 の後)。抜けなし。
- 署名は「契約」の1か所に集め、各タスクはそれを参照している(名前の食い違いなし)。
