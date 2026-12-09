# ブラウザ確認の手順(幅390px)

`npm run dev` → `http://localhost:5173/`。幅は Orca の `viewport --width 390 --height 844 --mobile`(または `tests/browser/frame.html` の iframe)で合わせる。

## デバッグ用の入口(`npm run dev` のときだけ。`npm run build` の dist には入らない)
ブラウザのコンソール(または Orca の `eval`)で `window.__dbg` を使う。

- `await __dbg.seed({ clears: __dbg.clearedAll(), party: [...], tavern: [...] })` 作り置きのセーブに差し替えて保存
- `await __dbg.play("ccao-f-d1", 1, 3)` 場所・階・残りの問題数(最後の3問だけ)を指定して戦闘に直接入る。`"ccao-f-final", 4` で最終ボス、`"field", 1` で修行の野(先に `tavern` を入れる)
- `__dbg.play(..., 2, { failSaves: 2 })` 保存を2回失敗させ、再試行の画面を見る
- `__dbg.save()` 今のセーブ、`__dbg.go("Status")` シーン移動
- `?debug=1` は従来どおりの固定1戦(dev のみ)

## 通し確認の項目(T12)
①1フロア約10問が約5分 ②王国→6ダンジョン→最終ボス ③元気: 8日前に `genki` を置くと下がり、5問で戻る ④HP0でも記録が残り、町で全回復 ⑤閉じて開く→つづきから ⑥書き出し・読み込み ⑦全画面が幅390pxで読める ⑧`npm run build` の `dist/` が単独で動く
