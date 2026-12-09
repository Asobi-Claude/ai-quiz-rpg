# 仲間のドット絵 制作メモ (T6a / T6b)

## 1. 収録一覧（全6人・12ファイル）

| ID | 試験・分野 | 人物像・モチーフ | 全身 (64×64) | 顔アイコン (32×32) | 状態 |
| --- | --- | --- | --- | --- | --- |
| `mate-d1` | CCAO-F 分野1「タスク定義とプロンプト」 (`Task Definition and Prompting`) | プロンプトの書記官（青いベレー帽と金バッジ、コバルトブルーのローブ＆マント、金の羽根ペンと羊皮紙の巻物） | `public/assets/companions/mate-d1.png` | `public/assets/companions/mate-d1-face.png` | T6a 作成・オーナー承認済 |
| `mate-d2` | CCAO-F 分野2「出力の評価と品質管理」 (`Output Evaluation and Quality Control`) | 品質の鑑定士（エメラルドグリーンの帽子とマント、赤茶のボブ髪、丸い金縁めがね、真鍮の虫眼鏡とチェックリスト板） | `public/assets/companions/mate-d2.png` | `public/assets/companions/mate-d2-face.png` | T6b 作成済 |
| `mate-d3` | CCAO-F 分野3「機能・モデル・コンテキストの選択」 (`Capability, Model, and Context Selection`) | 星見の選者（明るい夕焼けオレンジのとんがり帽子＆ローブ、黄昏の藍紫の帯・マント裏地の差し色と星バッジ、銀金髪、真鍮の羅針盤とシアン水晶の杖） | `public/assets/companions/mate-d3.png` | `public/assets/companions/mate-d3-face.png` | T6b 作成・色変更済 |
| `mate-d4` | CCAO-F 分野4「ワークフロー設計と統合」 (`Workflow Design and Integration`) | 歯車の技師（濃紺のツンツン髪、額の真鍮ゴーグル、琥珀オレンジの服と革エプロン、金の歯車とスパナ） | `public/assets/companions/mate-d4.png` | `public/assets/companions/mate-d4-face.png` | T6b 作成済 |
| `mate-d5` | CCAO-F 分野5「設定と知識管理」 (`Configuration and Knowledge Management`) | 大書庫の司書（こげ茶の肩髪と深紅のリボン、深紅と金のローブ＆革鞄、金留め具の魔導書と金の鍵） | `public/assets/companions/mate-d5.png` | `public/assets/companions/mate-d5-face.png` | T6b 作成済 |
| `mate-d6` | CCAO-F 分野6「責任ある利用・データ保護・ガバナンス」 (`Responsible Use, Data Protection, and Governance`) | 守護の聖騎士（金髪と銀のサークレット、白と鋼青のタバード＆金マント、南京錠紋章の盾と金のランタン杖） | `public/assets/companions/mate-d6.png` | `public/assets/companions/mate-d6-face.png` | T6b 作成済 |

## 2. 共通の画風・仕様

- **サイズ:** 全身 `64×64` px（足元余白 2px・上下計 4px 余白、キャラ実高 約 60px）、顔アイコン `32×32` px（頭部のみ・余白 1px）。
- **フォーマット:** RGBA 透過 PNG、二値アルファ（`0` または `255` のみ、半透明ピクセルなし）。
- **色数・テイスト:** 最大 24 色（ディザなし）。Kenney などの無料レトロ RPG 素材になじむ、暗紺〜こげ茶のくっきりした 1px 輪郭線・約 2.5 頭身のちびキャラ・2〜3 階調のフラット塗り・グラデーションや発光ハローなし。
- **検証結果（全12ファイル）:**
  - `mate-d1.png`: 64×64 RGBA PNG / 24色 / 二値アルファ / 4,276 bytes / マゼンタ縁残り 0 px
  - `mate-d1-face.png`: 32×32 RGBA PNG / 21色 / 二値アルファ / 1,312 bytes / マゼンタ縁残り 0 px
  - `mate-d2.png`: 64×64 RGBA PNG / 24色 / 二値アルファ / 4,183 bytes / マゼンタ縁残り 0 px
  - `mate-d2-face.png`: 32×32 RGBA PNG / 21色 / 二値アルファ / 1,344 bytes / マゼンタ縁残り 0 px
  - `mate-d3.png`: 64×64 RGBA PNG / 23色 / 二値アルファ / 4,171 bytes / マゼンタ縁残り 0 px
  - `mate-d3-face.png`: 32×32 RGBA PNG / 20色 / 二値アルファ / 1,033 bytes / マゼンタ縁残り 0 px
  - `mate-d4.png`: 64×64 RGBA PNG / 24色 / 二値アルファ / 5,144 bytes / マゼンタ縁残り 0 px
  - `mate-d4-face.png`: 32×32 RGBA PNG / 24色 / 二値アルファ / 1,262 bytes / マゼンタ縁残り 0 px
  - `mate-d5.png`: 64×64 RGBA PNG / 24色 / 二値アルファ / 4,580 bytes / マゼンタ縁残り 0 px
  - `mate-d5-face.png`: 32×32 RGBA PNG / 24色 / 二値アルファ / 1,133 bytes / マゼンタ縁残り 0 px
  - `mate-d6.png`: 64×64 RGBA PNG / 24色 / 二値アルファ / 4,952 bytes / マゼンタ縁残り 0 px
  - `mate-d6-face.png`: 32×32 RGBA PNG / 24色 / 二値アルファ / 1,417 bytes / マゼンタ縁残り 0 px

## 3. `assets/manifest.json` 登録キー

T6b で `assets/manifest.json` の `images` へ以下12キーを登録済みです。

```json
{
  "images": {
    "mate-d1": "./assets/companions/mate-d1.png",
    "mate-d1-face": "./assets/companions/mate-d1-face.png",
    "mate-d2": "./assets/companions/mate-d2.png",
    "mate-d2-face": "./assets/companions/mate-d2-face.png",
    "mate-d3": "./assets/companions/mate-d3.png",
    "mate-d3-face": "./assets/companions/mate-d3-face.png",
    "mate-d4": "./assets/companions/mate-d4.png",
    "mate-d4-face": "./assets/companions/mate-d4-face.png",
    "mate-d5": "./assets/companions/mate-d5.png",
    "mate-d5-face": "./assets/companions/mate-d5-face.png",
    "mate-d6": "./assets/companions/mate-d6.png",
    "mate-d6-face": "./assets/companions/mate-d6-face.png"
  }
}
```

## 4. 使った道具・プロンプト・整形手順

### 使用ツール
- **画像生成:** Google Antigravity 内蔵画像生成 (`image-generator` / Google Gemini・Imagen 系モデル)
- **ドット絵整形:** Python 3 (`python -X utf8`) + Pillow 13.0.0 + NumPy

### 生成プロンプト（共通方針）
全6人とも `mate-d1` の元絵をスタイル参照とし、1:1 正方形・128×128 相当の均一ピクセル格子・約 2.5 頭身ちびキャラ・暗色輪郭線・16〜24 色フラット塗り・影/光輪/テキストなし・背景完全ベタ `#FF00FF` で生成。各キャラの固有指定は以下のとおり。

- **`mate-d1` (タスク定義とプロンプト):** Spell-Scribe / Prompt Sage — short warm brown hair, cobalt-blue scholar beret with gold badge, cobalt-blue tunic & short cape with gold trim, holding an unrolled cream parchment scroll and a golden-amber feather quill pen.
- **`mate-d2` (出力の評価と品質管理):** Quality Appraiser / Inspector — cheerful young female companion, warm auburn bob hair, round gold-rimmed spectacles, emerald-green scholar cap/vest/cape with gold trim over cream blouse, holding a brass magnifying glass and an inspection checklist board.
- **`mate-d3` (機能・モデル・コンテキストの選択):** Model Navigator / Star Sage — calm young companion, silver-blonde hair, pointed wizard hat with a golden star emblem, traveler's robe & cloak, holding a golden brass compass/astrolabe and a wooden staff topped with a crisp cyan crystal prism. ※初回生成のティール系から、オーナー要望（`mate-d1` の青との重複回避・`mate-d4` の茶＋琥珀オレンジとの区別）に合わせて、帽子・マント・服の主色を明るい夕焼けオレンジ、帯・裏地・ズボンを黄昏の藍紫の差し色へパレット置換（杖のシアン水晶と銀金髪・デザイン形状は維持）。
- **`mate-d4` (ワークフロー設計と統合):** Workflow Artificer / Gear Engineer — energetic young companion, spiky dark-navy hair, chunky brass workshop goggles resting on forehead, warm amber-orange tunic with rolled cream sleeves, brown leather craftsman apron & utility belt, holding a steel-and-brass wrench and a golden brass cogwheel.
- **`mate-d5` (設定と知識管理):** Grand Archivist / Knowledge Keeper — gentle young companion, dark-brown shoulder-length hair with a warm crimson-red headband/ribbon, warm crimson-red robe & capelet with gold trim, cream collar scarf, brown leather satchel, holding a thick gold-clasped leather tome and an ornate golden key.
- **`mate-d6` (責任ある利用・データ保護・ガバナンス):** Guardian Paladin / Aegis Knight — noble friendly young companion, golden-blonde hair, steel-silver knight's open-face circlet with gold emblem, ivory-white & steel-blue tabard with gold trim, steel pauldrons, short royal-gold cape, holding a steel-and-gold heater shield with a golden padlock emblem and a golden guardian lantern scepter.

### 整形手順（全6人共通）
1. 生成された 1024×1024 元画像から 8×8 ピクセル格子を検出し、各セル中央 4×4 の中央値でネイティブ 128×128 グリッドを抽出（JPEG 圧縮ノイズを除去）。
2. 画像外周からのフラッドフィルおよび孤立マゼンタ除去（歯車の穴など内側の透過含む）・境界デスピルにより背景 `#FF00FF` を完全透過化。
3. 不透明ピクセルをメディアンカット（ディザなし）で 24 色に減色。
4. `Image.Resampling.NEAREST` で全身を 60px 以内に縮小して 64×64 キャンバス（下余白 2px・左右中央）へ配置。非整数縮小で口元の1px微笑みラインが欠けた箇所は元絵の肌影色で復元。
5. 頭部領域のみ（襟・肩・持ち物を除外した連結成分）を抽出し、`Image.Resampling.NEAREST` で 30px 以内へ縮小・口元の微笑みを整えて 32×32 中央配置の `*-face.png` を出力。

## 5. ライセンス・公開可否（利用規約の確認）

- **生成元の規約:** Google の Generative AI / Gemini・Imagen 関連利用規約上、Google はユーザーが生成した出力画像の所有権を主張せず、Google Generative AI Prohibited Use Policy（違法・有害・第三者の知的財産権侵害など）に反しない限り、**公開 Web サイト（GitHub Pages 等）での公開や商用利用を含む利用が可能**。
- **本プロジェクトでの扱い:**
  - 全6体ともオリジナルのファンタジー RPG キャラクターとして新規生成しており、既存著作物・商標を模倣していない。
  - 公開リポジトリ（GitHub Pages）へ同梱して配布して問題ない。
  - なお、AI 生成物単体は法域によって独占的な著作権が認められにくい点、および生成元モデルにより不可視透かし（SynthID 等）が含まれうる点（本件では 64×64 / 32×32 の 24 色ドット絵へ再構成済み）は把握のうえ運用する。
  - `CREDITS.md` には「AI生成・NOTES.md 参照」として記載済み。
