# 町背景・モンスター描き直し 制作メモ (AI生成ドット絵)

仲間6人（`public/assets/companions/mate-d1`〜`mate-d6`）と同じ16-bit/32-bit レトロ RPG ドット絵テイストに揃えた、町の背景とモンスターの描き直し記録です。

## 1. 第1弾 差し替え済み一覧（5点）

| `manifest.json` キー | ファイルパス | サイズ・形式 | 色数 / 容量 | 内容・構図の狙い |
| --- | --- | --- | --- | --- |
| `bg-town` | `public/assets/tiles/bg-town-v2.png` | 390×844 PNG (`P` / 64色パレット) | 64色 / 108,820 bytes | 上部20%は落ち着いた青空（`町`・`Lv/HP/G` 帯の可読性確保）、中上部に道具屋（左・薬瓶看板）・噴水＆城門＆王国の城（中央）・酒場（右・ジョッキ看板）を配置、下半分はボタン4個の邪魔にならない明るい石畳広場。建物が背景に統合済みのため `src/scenes/Town.js` の建物画像重ね置きを撤去。 |
| `monster-slime` | `public/assets/monsters/monster-slime-v2.png` | 64×64 RGBA PNG（二値透過） | 23色 / 5,378 bytes | オーナー指摘を受け、しずく形＋笑顔を廃止した独自造形「結晶背負い不定形ゼリー」（背中に金・ティール結晶群、うねる不定形ゼリー体と左右の触手、体内の気泡と琥珀目）。 |
| `monster-bat` | `public/assets/monsters/monster-bat-v2.png` | 64×64 RGBA PNG（二値透過） | 22色 / 3,423 bytes | 洞窟コウモリ（濃紺・スレート毛並み、琥珀の内耳・目、小さな牙、大きく広げた皮膜翼）。 |
| `monster-ghost` | `public/assets/monsters/monster-ghost-v2.png` | 64×64 RGBA PNG（二値透過） | 24色 / 4,987 bytes | ランタン亡霊（フードの影から光る琥珀目、氷青のボロ外套と渦巻く霊尾、真鍮ランタン）。 |
| `boss-kingdom` | `public/assets/monsters/boss-kingdom-v2.png` | 96×96 RGBA PNG（二値透過） | 26色 / 12,462 bytes | 王国の試練を守る重装ルーン騎士（鋼青×金鎧・真紅マント・光る琥珀目・ルーン大剣・王冠紋章の盾）。通常敵の1.5倍解像度（96×96）。 |

※差し替えた旧 Kenney 素材5点（`bg-town.png`, `monster-slime.png`, `monster-bat.png`, `monster-ghost.png`, `boss-kingdom.png`）は削除済み。`Shop.js` / `Tavern.js` でヘッダアイコンとして使用中の `building-shop.png` / `building-tavern.png` や、第2弾対象の残りモンスター・ボス・背景、UI・効果音・フォントは残置。

## 2. 第2弾 予定（画像生成クォータ回復後）

- 通常モンスター残り5体: `monster-cyclops`, `monster-crab`, `monster-spider`, `monster-rat`, `monster-mimic`
- ボス残り2体: `boss-dungeon`, `boss-final`
- 背景残り9枚: `bg-kingdom`, `bg-field`, `bg-ccao-f-d1`〜`d6`, `bg-ccao-f-final`
- 建物アイコン4種: `building-shop`, `building-tavern`, `building-dungeon`, `building-castle`

## 3. 使用ツール・プロンプト・整形手順

### 使用ツール
- **画像生成:** Google Antigravity 内蔵画像生成 (`image-generator` / Google Gemini・Imagen 系モデル、スタイル参照に承認済み `mate-d1` 元絵を使用)
- **ドット絵整形:** Python 3 (`python -X utf8`) + Pillow 13.0.0 + NumPy

### 生成プロンプト概要（第1弾5点）
- **`bg-town-v2.png`:** 9:16 vertical 16-bit JRPG pixel-art fantasy town square matching `mate-d1` — top ~20% calm blue sky for HUD text, middle-upper band with terracotta-roofed Item Shop (potion signboard), Adventurer's Tavern (mug signboard), stone fountain, arched gate and distant kingdom castle, lower half uncluttered sunlit cobblestone plaza with side lanterns and grass borders; no UI/text/characters.
- **`monster-slime-v2.png`:** 1:1 original non-teardrop "Crystal-Shell Jelly Ooze" on 128×128 native grid matching `mate-d1` — wide undulating emerald-lime amorphous gelatinous body with side feelers, jagged golden-amber & teal crystal cluster on back, glowing amber eyes inside jelly with suspended bubbles and pebble, no mouth, dark navy outlines, flat `#FF00FF` background.
- **`monster-bat-v2.png`:** 1:1 hovering Cavern Bat matching `mate-d1` — midnight-blue & slate fuzzy body, wide scalloped dark-indigo wings, amber inner ears, fierce golden-yellow eyes, two tiny white fangs, dark navy outlines, flat `#FF00FF` background.
- **`monster-ghost-v2.png`:** 1:1 Spectral Lantern Ghost matching `mate-d1` — tilted tattered dark-teal wizard hood with glowing golden-amber eyes, pale-cyan tattered cloak tapering to curled tail, antique brass lantern with amber flame, dark navy outlines, flat `#FF00FF` background.
- **`boss-kingdom-v2.png`:** 1:1 Kingdom Guardian Rune Knight boss matching `mate-d1` — ornate steel-blue & slate plate armor with royal gold trim, winged crested visor helmet with glowing amber eyes, billowing crimson cape, rune broadsword & crown kite shield, flat `#FF00FF` background.

### 整形手順
1. **モンスター4体:** 1024×1024 生成画像から 8×8 格子（128×128 ネイティブドット）を中央値抽出し、フラッドフィル＋内側透過＋境界デスピルで `#FF00FF` を完全透過化。メディアンカット減色（ディザなし。ゴーストはランタン・目の暖色8色と外套の寒色16色を分離減色して発色を維持）のうえ `Image.Resampling.NEAREST` で 64×64 / 96×96 へ配置し、二値アルファ（`0`/`255`）・マゼンタ縁残り 0px を自動検証。
2. **町の背景:** 756×1344 生成画像を幅 390px へ縮小し、上部空帯 16px と下部石畳（目地行基準・シームレス延長）で 390×844 を構成。64色パレット PNG として保存。

## 4. ライセンス・公開可否

- 仲間6人（`public/assets/companions/NOTES.md`）と同じく Google Antigravity 内蔵画像生成（Google Gemini / Imagen 系）によるオリジナル生成物＋ドット絵整形。
- Google Generative AI 利用規約上、Google は出力画像の所有権を主張せず、禁止用途ポリシーに反しない限り GitHub Pages 等の公開 Web サイトや商用利用を含む配布が可能。
- `CREDITS.md` には `AI生成・ART_REDRAW_NOTES.md 参照` として記載済み。
