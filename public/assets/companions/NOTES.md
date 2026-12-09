# 仲間のドット絵 制作メモ (T6a / T6b)

## 1. 収録一覧

| ID | 試験・分野 | 人物像・モチーフ | 全身 (64×64) | 顔アイコン (32×32) | 状態 |
| --- | --- | --- | --- | --- | --- |
| `mate-d1` | CCAO-F 分野1「タスク定義とプロンプト」 (`Task Definition and Prompting`) | プロンプトの書記官（青いベレー帽と金バッジ、コバルトブルーのローブ＆マント、金の羽根ペンと指示が書かれた羊皮紙の巻物） | `public/assets/companions/mate-d1.png` | `public/assets/companions/mate-d1-face.png` | T6a 作成済（オーナー確認待ち） |

※ `mate-d2`〜`mate-d6` はオーナーによる `mate-d1` の画風承認後、T6b で同テイストで制作する。

## 2. 共通の画風・仕様（T6b で揃える基準）

- **サイズ:** 全身 `64×64` px（足元余白 2px・上下計 4px 余白、キャラ実高 約 60px）、顔アイコン `32×32` px（頭部のみ・余白 1px）。
- **フォーマット:** RGBA 透過 PNG、二値アルファ（`0` または `255` のみ、半透明ピクセルなし）。
- **色数・テイスト:** 最大 24 色（ディザなし）。Kenney などの無料レトロ RPG 素材になじむ、暗紺〜こげ茶のくっきりした 1px 輪郭線・約 2.5 頭身のちびキャラ・2〜3 階調のフラット塗り・グラデーションや発光ハローなし。
- **検証結果 (`mate-d1`):**
  - `mate-d1.png`: 64×64 RGBA PNG / 24 色 / 二値アルファ / 4,276 bytes / マゼンタ縁残り 0 px
  - `mate-d1-face.png`: 32×32 RGBA PNG / 21 色 / 二値アルファ / 1,312 bytes / マゼンタ縁残り 0 px

## 3. `assets/manifest.json` 追記用の推奨キー（T5 / 進行役向け）

T6a は `assets/manifest.json` を触らない取り決めのため、進行役または T5 側で以下のキーを追記してください。

```json
{
  "images": {
    "mate-d1": "./assets/companions/mate-d1.png",
    "mate-d1-face": "./assets/companions/mate-d1-face.png"
  }
}
```

## 4. 使った道具・プロンプト・整形手順

### 使用ツール
- **画像生成:** Google Antigravity 内蔵画像生成 (`image-generator` / Google Gemini・Imagen 系モデル)
- **ドット絵整形:** Python 3 (`python -X utf8`) + Pillow 13.0.0 + NumPy

### 生成プロンプト (`mate-d1`)
> Generate a 1:1 square retro RPG pixel-art character sprite.
> Character design (CCAO-F Domain 1: "Task Definition and Prompting" — Spell-Scribe / Prompt Sage):
> - A cheerful young fantasy RPG scholar/scribe companion character, full body, standing front-facing with a slight 3/4 RPG stance.
> - Classic retro RPG chibi proportions (~2.5 heads tall) so the face is expressive and clearly readable even at small sprite sizes.
> - Short warm brown hair, bright friendly dark eyes, gentle smile, wearing a cobalt-blue scholar beret with a small gold badge.
> - Outfit: Cobalt-blue tunic and short adventure cape with warm gold trim, cream undershirt collar, brown leather belt, dark brown boots. (Avoid pink/magenta/purple anywhere on the character.)
> - Props: Holding an unrolled cream parchment scroll with neat tiny dark rune lines in one hand, and a bright golden-amber feather quill pen in the other hand.
> Art style requirements:
> - Crisp retro pixel art style compatible with Kenney fantasy RPG assets: clean chunky pixel aesthetic designed to look sharp at 64x64 pixels.
> - Clear dark outline (dark navy/charcoal, 1-2px equivalent), limited harmonious palette (~16-24 colors), flat pixel shading (2-3 tones per color), NO soft gradients, NO airbrushing, NO glow aura around the character, NO text, NO frame/border.
> - No ground shadow, no floor, no floating background particles.
> - Background: Completely flat, uniform solid bright magenta (#FF00FF) across the entire background so it can be cleanly keyed out to transparent.
> - Full body centered inside the 1:1 square canvas with ~8-10% margin on all sides (nothing cropped at edges).

### 整形手順
1. 生成された 1024×1024 元画像から 8×8 ピクセル格子を検出し、各セル中央 4×4 の中央値でネイティブ 128×128 グリッドを抽出（JPEG 圧縮ノイズを除去）。
2. 画像外周からのフラッドフィルおよび孤立マゼンタ除去・境界デスピルにより背景 `#FF00FF` を完全透過化。
3. 不透明ピクセルをメディアンカット（ディザなし）で 24 色に減色。
4. `Image.Resampling.NEAREST` で全身を 60px 高に縮小して 64×64 キャンバス（下余白 2px・左右中央）へ配置し、非整数縮小で欠けた口元の微笑みライン（3px）を元絵の肌影色で復元して `mate-d1.png` を出力。
5. 頭部領域のみ（巻物・羽根ペン先端を除外した連結成分）を抽出し、`Image.Resampling.NEAREST` で 30px 以内へ縮小・口元の微笑みを整えて 32×32 中央配置の `mate-d1-face.png` を出力。

## 5. ライセンス・公開可否（利用規約の確認）

- **生成元の規約:** Google の Generative AI / Gemini・Imagen 関連利用規約上、Google はユーザーが生成した出力画像の所有権を主張せず、Google Generative AI Prohibited Use Policy（違法・有害・第三者の知的財産権侵害など）に反しない限り、**公開 Web サイト（GitHub Pages 等）での公開や商用利用を含む利用が可能**。
- **本プロジェクトでの扱い:**
  - オリジナルのファンタジー書記官キャラクターとして新規生成しており、既存著作物・商標を模倣していない。
  - 公開リポジトリ（GitHub Pages）へ同梱して配布して問題ない。
  - なお、AI 生成物単体は法域によって独占的な著作権が認められにくい点、および生成元モデルにより不可視透かし（SynthID 等）が含まれうる点（本件では 64×64 / 32×32 の 24 色ドット絵へ再構成済み）は把握のうえ運用する。
  - `CREDITS.md`（T5 担当）へ追記する際は「仲間のドット絵: Google Antigravity 内蔵画像生成 + ドット絵整形（詳細は `public/assets/companions/NOTES.md` 参照）」として記載できる。
