# N+1問題デモ (Node.js + TypeORM)

ユーザIDのリスト(重複あり)から、それぞれの名前を取り出す処理を、
2通りの方法で実装して速度を比較します。

- A) `fetchNamesNaive`: リストのIDひとつひとつに対して、都度 `SELECT` を投げる(N+1問題そのもの)
- B) `fetchNamesCached`: 必要なIDをまとめて1回の `SELECT ... WHERE id IN (...)` で取得し、
  Mapにキャッシュしてからメモリ上で引く

## セットアップ

```bash
npm install
npm run seed   # ユーザーを1000件、SQLiteに作成する(demo.sqliteが作られる)
npm run bench  # A/Bを比較する
```

## 見るポイント

- `SELECT回数`: Aはリストの長さと同じ回数のSELECTが発行される。Bは常に1回。
- `時間(ms)`: 件数が増えるほど、A/Bの差が開いていく(今回は20件で約8倍、1000件で約17倍)。
- `src/data-source.ts` の `logger.logQuery` で、実際に発行されたSELECT文の数を数えている。

## 中身

- `src/entity/User.ts`: ユーザーのエンティティ(id, name)
- `src/data-source.ts`: TypeORMの接続設定。SELECT回数を数えるロガー付き
- `src/seed.ts`: 検証用データの投入
- `src/bench.ts`: A/B両方を、複数の件数(20, 100, 500, 1000)で計測して表示する
