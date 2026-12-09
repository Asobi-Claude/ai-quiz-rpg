# 町背景・モンスター描き直し 制作メモ (AI生成ドット絵)

仲間6人（`public/assets/companions/mate-d1`〜`mate-d6`）と同じ16-bit/32-bit レトロ RPG ドット絵テイストに揃えた、背景・モンスター・ボスの描き直し記録です。

## 1. 差し替え済み一覧（計13点：通常モンスター8/8・ボス3/3・背景2点）

### 背景（390×844 PNG、`P` / 64色パレット）
| `manifest.json` キー | ファイルパス | 容量 | 弾 | 内容・構図の狙い |
| --- | --- | --- | --- | --- |
| `bg-town` | `public/assets/tiles/bg-town-v2.png` | 108,820 bytes | 第1弾 | 上部20%は落ち着いた青空（`町`・`Lv/HP/G` 帯用）、中上部に道具屋・噴水＆城門＆城・酒場、下半分はボタン4個を邪魔しない明るい石畳広場。`Town.js` の建物二重表示を撤去済み。 |
| `bg-kingdom` | `public/assets/tiles/bg-kingdom-v2.png` | 102,240 bytes | 第2弾 | タイトル・ステータス・王国戦闘用。上部20%の青空、中上部の白石と青尖塔の王国城＆石橋＆川＆木立（モンスター配置の抜け空間を確保）、下半分の落ち着いた石畳と草原の街道。 |

### 通常モンスター8種（全8種完了・64×64 RGBA PNG、二値透過）
| `manifest.json` キー | ファイルパス | 色数 / 容量 | 弾 | 造形 |
| --- | --- | --- | --- | --- |
| `monster-slime` | `public/assets/monsters/monster-slime-v2.png` | 23色 / 5,378 bytes | 第1弾 | 結晶背負い不定形ゼリー（しずく形を廃止した独自造形） |
| `monster-bat` | `public/assets/monsters/monster-bat-v2.png` | 22色 / 3,423 bytes | 第1弾 | 洞窟コウモリ（濃紺皮膜翼・琥珀目・小牙） |
| `monster-ghost` | `public/assets/monsters/monster-ghost-v2.png` | 24色 / 4,987 bytes | 第1弾 | ランタン亡霊（フード影の琥珀目・氷青外套・真鍮ランタン） |
| `monster-cyclops` | `public/assets/monsters/monster-cyclops-v2.png` | 24色 / 7,036 bytes | 第2弾 | 一つ目サイクロプス（金の一つ目・角・棘つき木棍棒） |
| `monster-crab` | `public/assets/monsters/monster-crab-v2.png` | 24色 / 6,217 bytes | 第2弾 | 鎧大ガニ（朱〜煉瓦色の甲羅・フジツボ・大ハサミ） |
| `monster-spider` | `public/assets/monsters/monster-spider-v2.png` | 22色 / 5,574 bytes | 第2弾 | 洞窟大グモ（深緑×金紋様の腹部・琥珀の4つ目・節脚） |
| `monster-rat` | `public/assets/monsters/monster-rat-v2.png` | 24色 / 5,861 bytes | 第2弾 | 盗賊ダンジョンネズミ（深紅バンダナ・鉄の短剣） |
| `monster-mimic` | `public/assets/monsters/monster-mimic-v2.png` | 24色 / 5,946 bytes | 第2弾 | 宝箱ミミック（金帯オーク宝箱・牙・光る琥珀目・金貨と宝石） |

### ボス3種（全3種完了・RGBA PNG、二値透過）
| `manifest.json` キー | ファイルパス | サイズ / 色数 / 容量 | 弾 | 造形 |
| --- | --- | --- | --- | --- |
| `boss-kingdom` | `public/assets/monsters/boss-kingdom-v2.png` | 96×96 / 26色 / 12,462 bytes | 第1弾 | 王国の試練のルーン騎士（鋼青×金鎧・真紅マント・ルーン大剣・王冠盾） |
| `boss-dungeon` | `public/assets/monsters/boss-dungeon-v2.png` | 96×96 / 26色 / 14,267 bytes | 第2弾 | 古代ルーン石ゴーレム（黒曜石体・青銅角・発光シアンルーン・石の大槌） |
| `boss-final` | `public/assets/monsters/boss-final-v2.png` | 112×112 / 28色 / 17,918 bytes | 第2弾 | 星天黒曜古竜（濃紺黒曜鱗・金胸鎧＆王冠角・深紅翼膜・胸部シアン結晶） |

※差し替えた旧 Kenney 素材13点（`bg-town.png`, `bg-kingdom.png`, 通常モンスター8点, ボス3点）はすべて削除済み。

## 2. 残り（第3弾・画像生成クォータ回復後: 2026-12-10 06:55 JST 頃）

- 背景残り8枚: `bg-field`（世界地図＆修行の野）、`bg-ccao-f-d1`〜`d6`（ダンジョン6種：2ベースから色調展開可）、`bg-ccao-f-final`（最終ボス聖域）
- 建物アイコン4種: `building-shop`, `building-tavern`, `building-dungeon`, `building-castle`（1枚の2×2シート生成で完結予定）

## 3. 使用ツール・整形手順・ライセンス

- **画像生成:** Google Antigravity 内蔵画像生成 (`image-generator` / Google Gemini・Imagen 系、スタイル参照に `mate-d1`・`boss-kingdom`・`bg-town` を使用)
- **ドット絵整形:** Python 3 (`python -X utf8`) + Pillow 13.0.0 + NumPy
  - **モンスター・ボス11体:** 1024×1024 元画像から 8×8 格子（128×128 ネイティブドット）を中央値抽出し、`#FF00FF` を完全透過化・境界デスピル。ディザなしメディアンカット減色（ゴーストの暖色ランタン・ミミックの宝石・ダンジョンボス＆最終ボスのシアンルーン/結晶は差し色を分離減色して発色を保持）のうえ `Image.Resampling.NEAREST` で 64×64 / 96×96 / 112×112 へ配置。全11体とも二値アルファ（`0`/`255`）・四隅透過・マゼンタ縁残り 0px を検証済み。
  - **背景2枚 (`bg-town-v2`, `bg-kingdom-v2`):** 756×1344 元画像を幅 390px へ縮小し、上部空帯 16px＋下部石畳の目地基準シームレス延長で 390×844 を構成、64色パレット PNG として保存。
- **ライセンス・公開可否:** Google Generative AI 利用規約上、Google は出力画像の所有権を主張せず、禁止用途ポリシーに反しない限り GitHub Pages 等の公開 Web サイトや商用利用を含む配布が可能。`CREDITS.md` には `AI生成・ART_REDRAW_NOTES.md 参照` として記載済み。
