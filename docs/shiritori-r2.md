# しりとり画像のR2配信

ゲームと画像点検ページは、固定した配信先 `https://shiritori-images.yggdrasil-learning.workers.dev` を使います。アプリ自体の公開先はGitHub Pagesです。辞書CSV、画像manifest、画像の出典・権利表記、生成プロンプト、切り出し検証記録はGitに残します。

## 保管先

| バケット | 内容 | 公開範囲 |
| --- | --- | --- |
| `shiritori-images` | 単語画像と `shiritori_title.png` | 読み取り専用Workerから配信 |
| `shiritori-image-archive` | 元シート以外の過去の修正版・点検用画像 | 非公開 |
| ローカルの作業フォルダー | 生成元シート画像（初回・再生成・不合格分を含む） | R2へアップロードしない |

公開WorkerはGET・HEAD・OPTIONSだけを受け付けます。画像パスは単語画像とタイトルだけに限定し、バケット一覧・生成元シート・更新APIは公開しません。ブラウザー用CORS、ETag、Content-Type、5分の再検証付きキャッシュを返します。

画像ファイルは `.gitignore` 対象です。既存のローカル画像はそのまま使えます。Gitの画像削除はローカル原本の削除を意味しません。

## 元シートはローカル保管（2026-11-12更新）

**元シート画像をR2へアップロードしない。** 非公開バケットも同様。元シートは既存のローカル原本を保存し、生成プロンプト・切り出し検証JSON・SHA-256・保存先との対応を保持する。`sourceSheet` は由来とローカル検証用の参照であり、R2保管の要件ではない。

既存R2の元シート画像はユーザーの明示依頼により削除する運用へ変更した。過去の転送台帳や移行記録に残る元シートを欠落扱いして、再アップロード・自動復元しない。新規cloneから元シートをR2で復元することもできない。必要な元シートは既存ローカル保存先を参照する。

`scripts/shiritori-r2-inventory.py` と `scripts/sync-shiritori-r2.cjs` は、`assets/shiritori/sheets/` および過去の `sheet-NN` 原画像をR2転送対象から除外する。別の登録スクリプトで差分一覧を作る場合も、元シート画像を除外する。配信する個別画像のR2保存・読み戻しSHA-256照合は継続する。

削除対象・ローカル原本の照合・削除結果は `C:/Users/user/sonohoka/output/shiritori-r2-local-sheets-20261112/` に保存する。過去の移行結果は当時の記録として以下に保持する。

## 初回セットアップ

アセットの一括復元は端末の初回セットアップ用です。以後の画像の追加・修正と公開検証では、[作業者向けの容量管理ルール](../AGENTS.md#しりとり画像とディスク容量) に従い、既存のアセットと必要な差分を使います。

公開画像は認証なしで復元できます。存在するファイルは上書きしません。

```powershell
node scripts/restore-shiritori-r2.cjs
```

全画像のパス・容量・SHA-256・保管バケットは `data/image-coverage/r2-assets.json` に記録しています。元シート以外の非公開の点検画像等を復元する場合は、対象2バケットに限定したR2 S3認証情報をリポジトリ外のJSONファイルに保存して指定します。

```powershell
npm install --prefix cloudflare/images
node scripts/restore-shiritori-r2.cjs --include-archive --s3-credentials C:/private/r2-credentials.json
```

認証JSONのキーは `accessKeyId` と `secretAccessKey` です。チャット・ソースコード・Gitには保存しません。

## 画像の追加・修正

従来どおり画像生成・切り出し・manifest登録・辞書の整合性検証を行い、画像更新記録を作ります。Gitから画像履歴を外した後も、保存済みSHA-256と比較して変更日時を維持します。

```powershell
python scripts/build-shiritori-review-updates.py
python scripts/shiritori-r2-inventory.py --output data/image-coverage/r2-assets.json
```

少量の差分転送では公式CLIのOAuth認証を使えます。認証値はCLIからプロセス内だけに読み込み、表示やファイル出力はしません。

```powershell
npm install --prefix cloudflare/images
node cloudflare/images/node_modules/wrangler/bin/wrangler.js login --scopes account:read user:read workers:write
node scripts/sync-shiritori-r2.cjs --wrangler cloudflare/images/node_modules/wrangler/bin/wrangler.js
```

大量転送には、2バケット限定・短い有効期間のS3認証を使います。

```powershell
node scripts/sync-shiritori-r2.cjs --s3-credentials C:/private/r2-credentials.json --concurrency 8
```

転送ごとに実データを読み戻してSHA-256と容量を照合します。進行記録はGit対象外の `qa-output/r2-transfer.jsonl` に保存し、中断時は未検証分だけ再開します。再点検するときは `--verify-only` を指定します。転送後に辞書・manifest・更新記録・画像一覧をコミットしてください。R2上の不要ファイルを自動削除する操作は含めていません。

## 画像バッチの公開後確認

公開コミットSHAに対応するGitHub Pagesの成功を確認し、新規配信マニフェスト・R2/Workerの画像キーの件数と差分を既存の差分確認手順で照合します。欠落や不一致は該当分だけを調べます。

画像バッチの公開後確認では、ゲーム・画像点検ページの起動、PC・スマホ幅のUIテスト、アプリ経由の画像読み込みを省略します。生成画像の内容・権利・語義・重複と実測切り出しの確認は公開前に行います。

## Workerの確認・更新

WorkerをCLIから更新するときは `workers_scripts:write` も付けてログインしてください。画像の差分転送だけではこの権限は不要です。

```powershell
node cloudflare/images/node_modules/wrangler/bin/wrangler.js login --scopes account:read user:read workers:write workers_scripts:write
npm --prefix cloudflare/images run check
npm --prefix cloudflare/images run deploy
node tests/shiritori-r2.cjs
node tests/shiritori-r2-browser.cjs
```

`tests/shiritori-r2-browser.cjs` はローカル画像配信を禁止し、実際のWorkers配信でゲームを3往復、画像表示、リセット、画像点検ページをデスクトップ・スマートフォンで確認します。`QA_APP_ORIGIN` をGitHub Pagesのアプリorigin（末尾スラッシュなし）に設定すると公開版も確認できます。

既存のオフライン用ブラウザーテストでは `tests/shiritori-r2-fixture.cjs` で固定配信先をローカル原本に置き換えます。実配信テストとは分けてあります。

## 履歴整理

画像の転送・読み戻し検証・ゲーム確認後に、画像拡張子だけを全履歴から除外します。コード・CSV・出典・生成記録の内容とコミットの親子関係は維持しますが、Gitの仕様によりコミットIDは変わります。旧IDと新IDの対応は移行時の記録を参照します。

他の端末や古い作業ブランチから旧履歴をmerge/pushすると画像が再び入るため、更新後は新しいcloneを使ってください。ローカルの未コミット作業を残す場合は別途保全してから移してください。GitHub内部の到達不能オブジェクトやPR用参照の整理はGitHub側の処理に依存します。

## 2026-10-18 の移行結果

R2へ14,533枚（配信用10,674枚、非公開保管用3,859枚）を転送し、全枚を読み戻してSHA-256と容量を照合しました。全7ブランチから画像履歴を除去し、148コミットの画像以外の内容と親子関係を照合済みです。通常の新規取得直後は約39MiB（隔離コピーの再圧縮後は約27MiB）で、画像オブジェクトは0件です。公開版ゲームはデスクトップ・スマートフォンでCPUとの3往復、画像、リセット、画像点検ページまで検証済みです。

マージ済みPR #1〜#4の記録は維持しています。このPR参照に古い画像1,824個が残るため、PR参照を含めるミラー取得は約543MiBです。リポジトリの再作成は行っていません。通常ブランチへ画像を追加しない運用に切り替えています。[PR参照が読み取り専用であることのGitHub公式説明](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)

旧Git履歴のbundle、画像なしコード履歴のbundle、旧新コミットID対応、全コミットの照合結果は、移行作業端末の `C:/Users/user/.codex/backups/shiritori-r2-20261018/` に保管しています。ローカルの別作業コピー `C:/Users/user/.cache/shiritori-meaning-review` とその旧履歴は保全しています。そこから将来の変更を統合する場合は、旧履歴をmergeせず、新しい履歴へ変更だけを載せ替えてください。
