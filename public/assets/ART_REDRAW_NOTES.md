# 町背景・ダンジョン背景・建物・モンスター描き直し 制作メモ (AI生成ドット絵)

仲間6人（`public/assets/companions/mate-d1`〜`mate-d6`）と同じ16-bit/32-bit レトロ RPG ドット絵テイストに統一した、背景10種・建物アイコン4種・通常モンスター8種・ボス3種（計25点・全点完了）の制作記録です。

## 1. 差し替え完了一覧（全25点）

### 背景10種（全10種完了・390×844 PNG、`P` / 64色パレット）
上部20%の HUD 帯・中央のモンスター配置空間（やや暗め・低コントラストに調整）・下半分の問題パネル／ボタン帯を妨げない3段構図で統一しています。

| `manifest.json` キー | ファイルパス | 容量 | 弾 | 雰囲気・構図 |
| --- | --- | --- | --- | --- |
| `bg-town` | `public/assets/tiles/bg-town-v2.png` | 108,820 bytes | 第1弾 | 町の広場（青空・道具屋・噴水＆城門・酒場・石畳広場）。`Town.js` の建物二重表示は撤去済み。 |
| `bg-kingdom` | `public/assets/tiles/bg-kingdom-v2.png` | 102,240 bytes | 第2弾 | 王国街道（青空・白石と青尖塔の王国城・石橋＆川・石畳街道）。タイトル・ステータス・王国戦で使用。 |
| `bg-field` | `public/assets/tiles/bg-field-v2.png` | 99,082 bytes | 第3弾 | 夕方の穏やかな冒険草原と一本道。世界地図（8ボタン）と修行の野で使用。 |
| `bg-ccao-f-d1` | `public/assets/tiles/bg-ccao-f-d1-v2.png` | 162,794 bytes | 第3弾 | 分野1ダンジョン：濃紺アーケイン石回廊（青松明・ゴシックアーチ・暗めの石扉中央）。 |
| `bg-ccao-f-d2` | `public/assets/tiles/bg-ccao-f-d2-v2.png` | 143,287 bytes | 第3弾 | 分野2ダンジョン：翡翠水晶の洞窟と苔むす古代遺跡門。 |
| `bg-ccao-f-d3` | `public/assets/tiles/bg-ccao-f-d3-v2.png` | 140,458 bytes | 第3弾 | 分野3ダンジョン：黄昏紫×夕焼け琥珀の水晶洞窟（`mate-d3` の配色と調和）。 |
| `bg-ccao-f-d4` | `public/assets/tiles/bg-ccao-f-d4-v2.png` | 165,500 bytes | 第3弾 | 分野4ダンジョン：青銅歯車と配管の古代鍛冶聖域（琥珀の篝火）。 |
| `bg-ccao-f-d5` | `public/assets/tiles/bg-ccao-f-d5-v2.png` | 160,131 bytes | 第3弾 | 分野5ダンジョン：深紅・煉瓦色の古代大書庫回廊（黄金の松明）。 |
| `bg-ccao-f-d6` | `public/assets/tiles/bg-ccao-f-d6-v2.png` | 169,826 bytes | 第3弾 | 分野6ダンジョン：銀鋼石材×ロイヤルゴールドの守護聖域（白青の聖火）。 |
| `bg-ccao-f-final` | `public/assets/tiles/bg-ccao-f-final-v2.png` | 116,490 bytes | 第3弾 | 最終ボス聖域：星空の黒曜×黄金神殿回廊と青金の篝火。 |

### 建物アイコン4種（全4種完了・RGBA PNG、二値透過・暗色1px輪郭）
| `manifest.json` キー | ファイルパス | サイズ / 色数 / 容量 | 弾 | 造形 |
| --- | --- | --- | --- | --- |
| `building-shop` | `public/assets/tiles/building-shop-v2.png` | 96×96 / 27色 / 11,329 bytes | 第3弾 | 赤瓦の道具屋（縞オーニング・薬瓶看板、`bg-town-v2` 道具屋と同一デザイン） |
| `building-tavern` | `public/assets/tiles/building-tavern-v2.png` | 96×96 / 27色 / 10,875 bytes | 第3弾 | 冒険者の酒場（煙突・暖色の窓・ジョッキ看板、`bg-town-v2` 酒場と同一デザイン） |
| `building-dungeon` | `public/assets/tiles/building-dungeon-v2.png` | 96×96 / 27色 / 9,449 bytes | 第3弾 | 苔むす古代石のダンジョン門（左右の翡翠石灯籠と水晶群） |
| `building-castle` | `public/assets/tiles/building-castle-v2.png` | 128×96 / 27色 / 10,911 bytes | 第3弾 | 白石×コバルト青尖塔の王国城（`bg-kingdom-v2` 城と同一デザイン） |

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

※差し替えた旧 Kenney 素材25点（背景10点・建物4点・通常モンスター8点・ボス3点）はすべて削除済み。主人公（`hero`, `hero-idle`）、UI 部品・アイコン（`ui-*`, `fx-hit`）、効果音（`sfx/*`）、フォント（`DotGothic16`）は引き続き既存の CC0 / OFL 素材を使用しています。

## 2. 使用ツール・整形手順・ライセンス

- **画像生成:** Google Antigravity 内蔵画像生成 (`image-generator` / Google Gemini・Imagen 系、スタイル参照に `mate-d1`・`boss-kingdom`・`bg-town`・`bg-kingdom` を使用)
- **ドット絵整形:** Python 3 (`python -X utf8`) + Pillow 13.0.0 + NumPy
  - **モンスター・ボス11体:** 1024×1024 元画像から 8×8 格子（128×128 ネイティブドット）を中央値抽出し、`#FF00FF` を完全透過化・境界デスピル。ディザなしメディアンカット減色（差し色は分離減色）のうえ `Image.Resampling.NEAREST` で 64×64 / 96×96 / 112×112 へ配置。全11体とも二値アルファ（`0`/`255`）・四隅透過・マゼンタ縁残り 0px を検証済み。
  - **背景10枚:** 756×1344 生成画像（`bg-town`, `bg-kingdom`, `bg-field`, ダンジョン3系統ベース: 石回廊・水晶洞窟・歯車聖域, `bg-ccao-f-final`）を幅 390px へ縮小し、上部16px延長＋下部床面の目地基準シームレス延長で 390×844 を構成。ダンジョン3系統からは分野ごとの色調（`d1` 濃紺 / `d2` 翡翠 / `d3` 黄昏紫×夕焼け琥珀 / `d4` 青銅鍛冶 / `d5` 深紅大書庫 / `d6` 銀鋼×金聖域）と中央の軽い暗調ビネットを施し、64色パレット PNG として保存。
  - **建物アイコン4種:** `building-tavern-v2` は単独生成画像からマゼンタ透過抽出、`building-shop-v2`・`building-dungeon-v2`・`building-castle-v2` はそれぞれ承認済み AI 生成背景（`bg_town_v2_raw`・`bg_dungeon_cavern_raw`・`bg_kingdom_v2_raw`）の建物本体を精密に切り出し・27色減色・暗色1px輪郭付与して 96×96 / 128×96 二値透過 PNG 化。
- **ライセンス・公開可否:** Google Generative AI 利用規約上、Google は出力画像の所有権を主張せず、禁止用途ポリシーに反しない限り GitHub Pages 等の公開 Web サイトや商用利用を含む配布が可能。`CREDITS.md` には `AI生成・ART_REDRAW_NOTES.md 参照` として記載済み。
