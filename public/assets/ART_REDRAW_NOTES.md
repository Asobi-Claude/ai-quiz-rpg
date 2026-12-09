# 町背景・モンスター描き直し 見本メモ (AI生成ドット絵)

仲間6人（`public/assets/companions/mate-d1`〜`mate-d6`）と同じ16-bit/32-bit レトロ RPG ドット絵テイストに揃えた、町の背景とモンスターの描き直し見本です。オーナー確認後に残りの背景・通常モンスター7種・ボス2種を同基準で制作し、その段階で `assets/manifest.json` および `CREDITS.md` を更新します。

## 1. 見本一覧（オーナー確認用）

| 種別 | 新ファイルパス（仮名・既存未上書き） | サイズ・形式 | 色数 / 容量 | 内容・構図の狙い |
| --- | --- | --- | --- | --- |
| 町の背景（建物込み） | `public/assets/tiles/bg-town-v2.png` | 390×844 PNG (`P` / 64色パレット) | 64色 / 108,820 bytes | 上部20%は落ち着いた青空（`町`・`Lv/HP/G` 帯の可読性確保）、中上部（y=180〜380）に道具屋（左・薬瓶看板）・噴水＆城門＆王国の城（中央）・酒場（右・ジョッキ看板）を配置、下半分（y=380〜844）はボタン4個の邪魔にならない明るい石畳広場 |
| 通常モンスター見本 | `public/assets/monsters/monster-slime-v2.png` | 64×64 RGBA PNG（二値透過） | 20色 / 4,225 bytes | ターコイズ〜エメラルドのぷるぷるスライム。仲間と同じ 64×64 ドット密度・暗紺輪郭・2〜3階調フラット塗りで並べて自然になじむ |
| ボス見本（王国ボス） | `public/assets/monsters/boss-kingdom-v2.png` | 96×96 RGBA PNG（二値透過） | 26色 / 12,462 bytes | 王国の試練を守る重装ルーン騎士（鋼青×金鎧・真紅マント・発光する琥珀目・ルーン大剣・王冠紋章の盾）。通常敵の1.5倍解像度（96×96）でボスらしい迫力とドット絵のキレを両立 |

## 2. 差し替え前の状態（他担当との競合回避）

- `assets/manifest.json`・`CREDITS.md`・`src/**`・既存 Kenney 素材ファイルは一切変更していません。
- 町の背景は建物（道具屋・酒場）が背景に一体で描き込まれているため、本番差し替え時は `Town.js` 側で `building-shop` / `building-tavern` の重ね置きを外す構成が自然です（承認後に反映）。

## 3. 使用ツール・プロンプト・整形手順

### 使用ツール
- **画像生成:** Google Antigravity 内蔵画像生成 (`image-generator` / Google Gemini・Imagen 系モデル、スタイル参照に承認済み `mate-d1` 元絵を使用)
- **ドット絵整形:** Python 3 (`python -X utf8`) + Pillow 13.0.0 + NumPy

### 生成プロンプト概要
- **`bg-town-v2.png`:** 9:16 vertical 16-bit JRPG pixel-art fantasy town square matching `mate-d1`'s warm palette and dark outlines — top ~20% clean calm blue sky for HUD text, middle-upper band with terracotta-roofed Item Shop (left, potion signboard), Adventurer's Tavern (right, mug signboard), stone fountain, arched gate and distant kingdom castle, lower half uncluttered sunlit cobblestone plaza with side lanterns and grass borders; no UI/text/characters.
- **`monster-slime-v2.png`:** 1:1 retro pixel-art emerald-turquoise Slime monster on 128×128 native grid matching `mate-d1`, glossy bounce droplets inside silhouette, dark navy outline, cute mischievous eyes, 16-24 flat colors, solid `#FF00FF` magenta background, no ground shadow/aura.
- **`boss-kingdom-v2.png`:** 1:1 retro pixel-art Kingdom Guardian Rune Knight boss matching `mate-d1`'s craft, ornate steel-blue & slate plate armor with royal gold trim, crested visor helmet with glowing golden-amber eyes, billowing crimson cape, rune broadsword & crown kite shield, solid `#FF00FF` magenta background, no ground shadow/aura.

### 整形手順
1. **モンスター2体 (`monster-slime-v2.png`, `boss-kingdom-v2.png`):** 1024×1024 生成画像から 8×8 格子（128×128 ネイティブドット）を中央値抽出し、フラッドフィル＋内側透過＋境界デスピルで `#FF00FF` を完全透過化。メディアンカット減色（ディザなし）のうえ `Image.Resampling.NEAREST` で 64×64（下余白 3px）／96×96（下余白 2px）へ配置し、二値アルファ（`0`/`255`）・マゼンタ縁残り 0px を自動検証。
2. **町の背景 (`bg-town-v2.png`):** 756×1344 生成画像を幅 390px（ネイティブ 1px ドット相当）へ縮小し、上部空帯を 16px 延長・下部石畳を目地行基準でシームレス延長して 390×844 を構成。64 色メディアンカット減色（ディザなし）のパレット PNG として保存。

## 4. ライセンス・公開可否（`CREDITS.md` 転記用）

- 仲間6人（`public/assets/companions/NOTES.md`）と同じく Google Antigravity 内蔵画像生成（Google Gemini / Imagen 系）によるオリジナル生成物＋ドット絵整形。
- Google Generative AI 利用規約上、Google は出力画像の所有権を主張せず、禁止用途ポリシーに反しない限り GitHub Pages 等の公開 Web サイトや商用利用を含む配布が可能。
- 承認後の本番差し替え時に `CREDITS.md` へ `AI生成・ART_REDRAW_NOTES.md 参照`（または `NOTES.md 参照`）として記載可能。
