# 日本語の語彙学習データ

## 805件の学習カード

[マニフェスト](1.1.0/manifest.json) の版とハッシュに従って、[カード](1.1.0/vocabulary-sidecar.json) と [出典データ](1.1.0/source-attribution.json) を取得してください。[出典・ライセンス表示](1.1.0/SOURCE-NOTICES.md) と [日本語WordNetライセンス全文](1.1.0/LICENSE-WORDNET.txt) を同梱しています。教材で表示するときは、各出典の帰属条件を守ってください。

[読取モジュール](read-sidecar.mjs) の `openLearningSidecar(asset, attribution, dictionaryIdentity, readSense)` は、固定版辞書の番号と内容の両方を照合します。`readSense(id)` には `{ id, fingerprint }` を返す関数を渡します。辞書はリンク先のCSVです。IDはヘッダーを除いた1から始まる行番号です。指紋は、表記・読み・意味の順に並べたJSON配列を空白なしのUTF-8でエンコードしたときのSHA-256です。

[固定版辞書CSV](https://raw.githubusercontent.com/yggdrasilw-spec/hiragana-ninshiki/e8c16836a7c41b84701ceae06ae9e1ea8c003a5d/whitelist.csv)

## 慣用句19件

[学習専用の慣用句](study-idioms-1.0.0.json) は、独自の意味説明と用例、照合した見出しへのリンクを収録しています。語義IDは典拠の項目番号と比喩の語義に対応します。対戦辞書には登録せず、対戦時にこれらの資産は読み込みません。漢検10〜5級の学習データとは独立して利用できます。

[漢検10〜5級の学習データ](../kanken-10-5.json)
