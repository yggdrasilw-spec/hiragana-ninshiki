# 漢検10〜5級の学習用語彙

[kanken-10-5.json](kanken-10-5.json) は学習教材から参照する語彙データです。

- `learningBySenseId` で語義の級と学習難度を参照できます。級・学習難度は、通常対戦の配信レベルとは独立です。
- `shiritori:meaning:<id>` は共通辞書 `whitelist.csv` の既存の語義IDです。`dictionaryRef` の読みと表記を照合して、共通辞書の定義・用例を参照します。こちらのデータにはその定義を収録していません。
- `jmdict:<entry>:<sense>` は学習専用語義の共通参照IDです。`studyOnlyBySenseId` で表記・読み・独自の説明と、用例がある場合はその用例を参照できます。同じ表記や読みの別語義もIDで区別します。将来対戦に採用するときも、典拠の項目・語義番号で対応を記録してください。
- 学習用ファイルは対戦辞書の配信インデックスから参照されません。学習教材側で必要に応じて取得してください。

語の表記・読みと対象語義の照合には James William Breen と Electronic Dictionary Research and Development Group（EDRDG）の JMdict を参照しました。日本語の説明と用例はこの教材のために独自に作成しました。この学習用語彙データは CC BY-SA 4.0 で利用できます。 [JMdict利用条件](https://www.edrdg.org/edrdg/newlic.html) · [JMdict資料](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
