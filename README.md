# My AF Collection

FF14 の自キャラが、全ジョブ・全世代の AF（アーティファクト装備）を着たスクリーンショットを並べるファンサイトです。仕様は [SPEC.md](SPEC.md) にまとめています。

## 必要なもの

- Node.js 22.23.4 以上（Astro 7 の要件）

## セットアップ

```sh
npm ci
```

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバーを起動する（http://localhost:4321） |
| `npm run build` | `dist/` に静的サイトを生成する |
| `npm run preview` | 生成済みの `dist/` を Cloudflare Workers と同じ環境で配信する（http://localhost:8787）。先に `npm run build` が必要 |
| `npm test` | `src/` と `scripts/` のテスト（`*.test.ts`）を実行する |
| `npm run check` | 型検査をする |
| `npm run images` | `images/original/` の PNG をサイト用の WebP に変換する（「画像の追加」を参照） |

## セット一覧の編集

ジョブ・拡張・ロールは `data/af_sets.csv` だけで管理します。行を足せば、コードを変えずにメニューとページが増えます。

- 1 行が「ジョブ×拡張」の 1 セットです。列の意味は SPEC.md の 2.1 を参照してください。
- メニューと一覧は CSV の行順に並びます。拡張は `expansion_order` の順です。
- ID（`role_id`・`job_id`・`expansion_id`）は小文字英数字だけで書きます。`_` は画像ファイル名の区切りに使うため使えません。
- 値に引用符（`"`）やカンマは使えません。

CSV に誤りがあると、ビルドが行番号付きのエラーで止まります。

```
163 行目: pld × arr のセットが重複しています
```

## 画像の追加

1. 撮影した PNG を、次の名前で `images/original/` に置きます。このフォルダは git に入りません。

   ```
   images/original/{job_id}_{expansion_id}_{front|back}.png
   ```

   例：ナイトの新生 AF は `pld_arr_front.png` と `pld_arr_back.png`。

2. 変換します。切り抜いた WebP が一覧用（幅 400px）と拡大表示用（幅 1080px）の 2 サイズで出力されます。

   ```sh
   npm run images
   ```

   ```
   public/images/thumb/{job_id}_{expansion_id}_{front|back}.webp   … 一覧用
   public/images/large/{job_id}_{expansion_id}_{front|back}.webp   … 拡大表示用
   ```

3. `npm run build` で確認し、`public/images/` をコミットして push します。

変換済みの画像はスキップします。撮り直した画像は、元画像の方が新しければ変換し直します。切り抜き範囲（`scripts/imageSettings.ts`）を変えたときは、`npm run images -- --force` で全画像を変換し直してください。

ファイル名が規則に合わない画像や、`data/af_sets.csv` にないセットの画像があると、何も変換せずにエラーで止まります。

正面と背面が 2 サイズとも揃ったセットだけが撮影済みとして表示されます。1 枚でも欠けていれば「未撮影」のままです。

## 公開

GitHub の `main` に push すると、Cloudflare Workers Builds がビルドとデプロイを行います。

### Cloudflare との接続（初回のみ）

Cloudflare のダッシュボードで Workers を作成し、このリポジトリを接続します。

| 項目 | 値 |
| --- | --- |
| Worker 名 | `my14af-collection`（`wrangler.jsonc` の `name` と一致させる） |
| ビルドコマンド | `npm run build` |
| デプロイコマンド | `npx wrangler deploy`（既定値） |

配信の設定は `wrangler.jsonc` にあり、`dist/` を静的アセットとして配信します。

## 権利表記

スクウェア・エニックスの「[ファイナルファンタジーXIV 著作物利用条件](https://support.jp.square-enix.com/rule.php?id=5381&la=0&tag=authc)」に沿った非営利のファンサイトです。全ページのフッターに「© SQUARE ENIX」を表示しています。広告や寄付の募集は入れません。
