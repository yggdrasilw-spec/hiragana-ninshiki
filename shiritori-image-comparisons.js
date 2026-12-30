/* Reviewed images shared by the same sense in the detail card. */
(function(root){
  const imageComparisons = [
  {"id":82025,"reading":"りゅうしゃ","word":"流砂","meaning":"粘着性のない濡れた砂が詰まった穴で、物が下に吸い込まれる。","expectedAsset":null,"asset":"assets/shiritori/general1111-word-79388.png","assetCredit":"AI生成イラスト"},
  {"id":84146,"reading":"ようすいいけ","word":"用水池","meaning":"共同で使うために水を貯めておく池。","expectedAsset":null,"asset":"assets/shiritori/general1219x-word-81954.png","assetCredit":"AI生成イラスト"},
  {"id":70273,"reading":"しゃどー","word":"シャドー","meaning":"明確な境界内の陰。","expectedAsset":null,"asset":"assets/shiritori/shadow.png","assetCredit":"AI生成イラスト"},
  {"id":22712,"reading":"ゆさい","word":"油彩","meaning":"乾性油を媒材とする絵具である、油絵具を用いた絵画の制作手法、またこれで描かれた作品のことである。","expectedAsset":null,"asset":"assets/shiritori/expansion1024g-word-11349.png","assetCredit":"AI生成イラスト"},
  {"id":41241,"reading":"めでぃあ","word":"メディア","meaning":"情報を記録したり伝えたりする媒体や手段。","expectedAsset":null,"asset":"assets/shiritori/wave9-word-4529.png","assetCredit":"AI生成イラスト"},
  {"id":68040,"reading":"はいち","word":"配置","meaning":"物の置き方の空間的性質。","expectedAsset":null,"asset":"assets/shiritori/general1218c-word-81260.png","assetCredit":"AI生成イラスト"},
  {"id":69942,"reading":"おーばー","word":"オーバー","meaning":"冬に服の上に着られる重いコート。","expectedAsset":null,"asset":"assets/shiritori/general1219x-word-73425.png","assetCredit":"AI生成イラスト"},
  {"id":71137,"reading":"れっかー","word":"レッカー","meaning":"大破した車をつり上げて引くことができるトラック（あるいは駐車禁止区域から車を持ち去るために）。","expectedAsset":null,"asset":"assets/shiritori/general1218c-word-111214.png","assetCredit":"AI生成イラスト"},
  {"id":71148,"reading":"れーべる","word":"レーベル","meaning":"物に付けられる、識別できるまたは記述的である目印。","expectedAsset":null,"asset":"assets/shiritori/general1219z-word-78073.png","assetCredit":"AI生成イラスト"},
  {"id":72668,"reading":"ほほえみ","word":"微笑み","meaning":"口の端を上げることで特徴づけられる顔の表現; 普通は満足や驚きを表す。","expectedAsset":null,"asset":"assets/shiritori/general1111b-word-70833.png","assetCredit":"AI生成イラスト"},
  {"id":72733,"reading":"えいしゃまく","word":"映写幕","meaning":"画像が見られるために投影される白または銀色の表面。","expectedAsset":null,"asset":"assets/shiritori/general01-word-67336.png","assetCredit":"AI生成イラスト"},
  {"id":72873,"reading":"おぼん","word":"御盆","meaning":"品物または食物を固定し、展示または供するための開いた器。","expectedAsset":null,"asset":"assets/shiritori/model512-terra-s08-a01-word-67613.png","assetCredit":"AI生成イラスト"},
  {"id":72874,"reading":"おりき","word":"織り機","meaning":"糸を織って織物を作るための織物機械。","expectedAsset":null,"asset":"assets/shiritori/general02-word-70303.png","assetCredit":"AI生成イラスト"},
  {"id":74470,"reading":"かはく","word":"下膊","meaning":"肘と手首の間の上肢の部分。","expectedAsset":null,"asset":"assets/shiritori/general1111b-word-73016.png","assetCredit":"AI生成イラスト"},
  {"id":74471,"reading":"かはつ","word":"仮髪","meaning":"頭を覆い、本当のまたは人工の髪の毛でできたヘアピース。","expectedAsset":null,"asset":"assets/shiritori/wave8-word-1100.png","assetCredit":"AI生成イラスト"},
  {"id":75814,"reading":"もくめ","word":"木目","meaning":"木、革、石、または織物に見られる、繊維の方向、きめ、または模様。","expectedAsset":null,"asset":"assets/shiritori/general1107-word-73816.png","assetCredit":"AI生成イラスト"},
  {"id":77786,"reading":"ぜんがく","word":"前額","meaning":"顔の眉より上の部分。ひたい。","expectedAsset":null,"asset":"assets/shiritori/wave7r1-word-869.png","assetCredit":"AI生成イラスト"},
  {"id":77800,"reading":"そうこん","word":"創痕","meaning":"傷が治ったあとに残るしるし。","expectedAsset":null,"asset":"assets/shiritori/wave6-word-1402.png","assetCredit":"AI生成イラスト"},
  {"id":79309,"reading":"ようらん","word":"揺籃","meaning":"囲いと揺り子つきベビーベッド。","expectedAsset":null,"asset":"assets/shiritori/general1111-word-71069.png","assetCredit":"AI生成イラスト"},
  {"id":79514,"reading":"あいれっと","word":"アイレット","meaning":"ひもや縄を取り付けられるよう、小さな穴の内側に金属のリングが付いた留め具。","expectedAsset":null,"asset":"assets/shiritori/general1107b-word-75479.png","assetCredit":"AI生成イラスト"},
  {"id":82466,"reading":"かっとぐらす","word":"カットグラス","meaning":"切子面を切って、または研磨して装飾を施したグラス。","expectedAsset":null,"asset":"assets/shiritori/general1111-word-82465.png","assetCredit":"AI生成イラスト"},
  {"id":82471,"reading":"かっぷぼーど","word":"カップボード","meaning":"収納用に使われる小さな部屋（あるいは奥まった所）またはキャビネット。","expectedAsset":null,"asset":"assets/shiritori/general1107-word-69418.png","assetCredit":"AI生成イラスト"},
  {"id":85486,"reading":"へりんぐぼーん","word":"ヘリングボーン","meaning":"杉綾模様のついた綾織り物。","expectedAsset":null,"asset":"assets/shiritori/general1111b-word-83931.png","assetCredit":"AI生成イラスト"},
  {"id":85815,"reading":"ういんどしーるど","word":"ウインドシールド","meaning":"乗り物に乗っている人を守る（ガラスのような）透明な仕切り。","expectedAsset":null,"asset":"assets/shiritori/general1219x-word-85444.png","assetCredit":"AI生成イラスト"},
  {"id":122699,"reading":"ふれーばー","word":"フレーバー","meaning":"口に入れた食べ物の味や香り。風味。","expectedAsset":null,"asset":"assets/shiritori/expansion1024h-word-13812.png","assetCredit":"AI生成イラスト"},
  {"id":39754,"reading":"せいしまさつりょく","word":"静止摩擦力","meaning":"接触している物体どうしが滑り出すのを妨げる摩擦力。","expectedAsset":null,"asset":"assets/shiritori/general1221ad-word-37411.png","assetCredit":"AI生成イラスト"},
  {"id":34117,"reading":"しんぷく","word":"振幅","meaning":"振動の幅の半分。振動の中心から振動の最大変位までの幅。","expectedAsset":"assets/shiritori/science-vector-20261229-word-34117.png","asset":"assets/shiritori/science-vector-20261229-word-34117.png","alternate":"assets/shiritori/general1219x-word-42167.png","expectedCredit":"プログラム生成図","assetCredit":"プログラム生成図","alternateCredit":"AI生成イラスト"},
  {"id":42167,"reading":"しんぷく","word":"振幅","meaning":"波や振動の中心から最も離れた端までの距離。","expectedAsset":"assets/shiritori/general1219x-word-42167.png","asset":"assets/shiritori/general1219x-word-42167.png","alternate":"assets/shiritori/science-vector-20261229-word-34117.png","expectedCredit":"AI生成イラスト","assetCredit":"AI生成イラスト","alternateCredit":"プログラム生成図"},
  {"id":34433,"reading":"へんとうせん","word":"扁桃腺","meaning":"咽頭を囲むようにあるリンパ組織。正しくは扁桃。","expectedAsset":null,"asset":"assets/shiritori/science-next-20261227-word-34432.png"},
  {"id":87484,"reading":"あそしえーしょんふっとぼーる","word":"アソシエーションフットボール","meaning":"11人の選手2チームがキックやヘッドでボールを相手ゴールに入れるフットボールの試合。","expectedAsset":null,"asset":"assets/shiritori/expansion1024fv2-word-10859.png"},
  {"id":71217,"reading":"おぶざーば","word":"オブザーバ","meaning":"何かに対して観察し意見を述べる専門家。","expectedAsset":null,"asset":"assets/shiritori/general01-word-67038.png"},
  {"id":75089,"reading":"せんた","word":"センタ","meaning":"キャッチャーの真っ直ぐ前の外野部分。","expectedAsset":null,"asset":"assets/shiritori/general01-word-67103.png"},
  {"id":74566,"reading":"きっす","word":"キッス","meaning":"唇で愛撫することの行為（またはその例）。","expectedAsset":null,"asset":"assets/shiritori/general01-word-67131.png"},
  {"id":70990,"reading":"みすてり","word":"ミステリ","meaning":"理解するすべがなく説明できないもの。","expectedAsset":null,"asset":"assets/shiritori/general01-word-67349.png"},
  {"id":83913,"reading":"ぷろでゅーさ","word":"プロデューサ","meaning":"ショー（プレー、フィルム、プログラムまたは同様の仕事）について融資を見つけて、作成とプレゼンテーションを監督するだれか。","expectedAsset":null,"asset":"assets/shiritori/model512-sol-s02-a02-word-67526.png"},
  {"id":85237,"reading":"どきゅめんたり","word":"ドキュメンタリ","meaning":"ある人または出来事に関する事実を紹介する映画またはテレビ番組。","expectedAsset":null,"asset":"assets/shiritori/model512-sol-s03-a01-word-67527.png"},
  {"id":75965,"reading":"れーだ","word":"レーダ","meaning":"マイクロ波放射の脈の反響が遠方の物体を検出し、場所を特定するのに用いられる計測器。","expectedAsset":null,"asset":"assets/shiritori/model512-sol-s09-a02-word-67752.png"},
  {"id":81102,"reading":"てくのろじ","word":"テクノロジ","meaning":"商業または産業に対する科学の実用化。","expectedAsset":null,"asset":"assets/shiritori/model512-sol-s08-a02-word-67830.png"},
  {"id":68594,"reading":"たいぷらいたー","word":"タイプライター","meaning":"一度に一文字タイプできる文書によるメッセージを印刷するための手動の印字機。","expectedAsset":"assets/shiritori/general1219w-word-68594.png","asset":"assets/shiritori/general1219w-word-68594.png","alternate":"assets/shiritori/general1219x-word-83304.png"},
  {"id":83304,"reading":"たいぷらいた","word":"タイプライタ","meaning":"一度に一文字タイプできる文書によるメッセージを印刷するための手動の印字機。","expectedAsset":"assets/shiritori/general1219x-word-83304.png","asset":"assets/shiritori/general1219x-word-83304.png","alternate":"assets/shiritori/general1219w-word-68594.png"},
  {"id":84731,"reading":"こーでぃねーた","word":"コーディネータ","meaning":"仕事が調和して進んでいるか確認することを任務とする人。","expectedAsset":null,"asset":"assets/shiritori/general1218k-word-68605.png"},
  {"id":77382,"reading":"しゃぽー","word":"シャポー","meaning":"頭を悪天候から保護する頭飾り; 冠の形と通常縁のある。","expectedAsset":null,"asset":"assets/shiritori/general1219x-word-70270.png"},
  {"id":75994,"reading":"あいぼり","word":"アイボリ","meaning":"白の色合いのもの、漂白された骨の色。","expectedAsset":null,"asset":"assets/shiritori/general1218p-word-71170.png"},
  {"id":79689,"reading":"うぃんどー","word":"ウィンドー","meaning":"壁や天井に採光や通風のために作られた、ガラスのはまった木や金属の枠組み。","expectedAsset":null,"asset":"assets/shiritori/general02-word-71191.png"},
  {"id":78275,"reading":"とらくた","word":"トラクタ","meaning":"大きな車輪をもった車両; 農業や他の目的で使われる。","expectedAsset":null,"asset":"assets/shiritori/general1106b-word-71595.png"},
  {"id":72036,"reading":"ふぁくとりー","word":"ファクトリー","meaning":"製造のための施設のある1つかそれ以上の建物で成る工場。","expectedAsset":"assets/shiritori/general1106b-word-72036.png","asset":"assets/shiritori/general1106b-word-72036.png","alternate":"assets/shiritori/general1219x-word-81516.png"},
  {"id":81516,"reading":"ふぁくとり","word":"ファクトリ","meaning":"製造のための施設のある1つかそれ以上の建物で成る工場。","expectedAsset":"assets/shiritori/general1219x-word-81516.png","asset":"assets/shiritori/general1219x-word-81516.png","alternate":"assets/shiritori/general1106b-word-72036.png"},
  {"id":83353,"reading":"だっぐあうと","word":"ダッグアウト","meaning":"野球ダイアモンドのどちらかの側の避難場所で選手やコーチが試合中座っている所。","expectedAsset":null,"asset":"assets/shiritori/general1111b-word-72372.png"},
  {"id":76996,"reading":"けっとる","word":"ケットル","meaning":"煮込んだり沸騰させるための金属の鍋; 通例蓋がある。","expectedAsset":null,"asset":"assets/shiritori/general-b62-word-72889.png","alternate":"assets/shiritori/general1107-word-69734.png"},
  {"id":83550,"reading":"とらんすふぁ","word":"トランスファ","meaning":"何かをある形式から他の形式に移す行為。","expectedAsset":null,"asset":"assets/shiritori/general1219x-word-73509.png"},
  {"id":75015,"reading":"じっぐ","word":"ジッグ","meaning":"ジグを踊るための4分の3拍子の音楽。","expectedAsset":null,"asset":"assets/shiritori/general1111-word-73903.png"},
  {"id":73992,"reading":"とう","word":"トウ","meaning":"柄から最も離れたクラブヘッドの部分。","expectedAsset":null,"asset":"assets/shiritori/general1221ab-word-74008.png"},
  {"id":75660,"reading":"へやー","word":"ヘヤー","meaning":"糸状構造物（人間の頭の上で）の高密度増殖からなる体（またはその部分）の覆い; 熱の損失を防ぐのを助ける。","expectedAsset":null,"asset":"assets/shiritori/general1107-word-74093.png"},
  {"id":77855,"reading":"そーなー","word":"ソーナー","meaning":"水中に音波を発しその波動の反響が帰ってくるまでの時間で距離を測る装置。","expectedAsset":null,"asset":"assets/shiritori/general02-word-75121.png"},
  {"id":75648,"reading":"ぷーり","word":"プーリ","meaning":"ロープに適用された力の適用の方向かポイントを変更するために、ロープが走ることができる溝を備えた車輪から成る単一機械。","expectedAsset":"assets/shiritori/general1219w-word-75648.png","asset":"assets/shiritori/general1219w-word-75648.png","alternate":"assets/shiritori/general1219x-word-78850.png"},
  {"id":78850,"reading":"ぷーりー","word":"プーリー","meaning":"ロープに適用された力の適用の方向かポイントを変更するために、ロープが走ることができる溝を備えた車輪から成る単一機械。","expectedAsset":"assets/shiritori/general1219x-word-78850.png","asset":"assets/shiritori/general1219x-word-78850.png","alternate":"assets/shiritori/general1219w-word-75648.png"},
  {"id":81732,"reading":"ぽいんたー","word":"ポインター","meaning":"ダイヤルの上にあるような方向指示器。","expectedAsset":null,"asset":"assets/shiritori/general1219z-word-79008.png"},
  {"id":82861,"reading":"さいれんさー","word":"サイレンサー","meaning":"雑音を減らすように設計されている排気システムに挿入される管状音響の装置。","expectedAsset":null,"asset":"assets/shiritori/general1219x-word-80378.png"},
  {"id":83601,"reading":"どーみとりー","word":"ドーミトリー","meaning":"学生用の居住棟を含む、単科大学または大学の建物。","expectedAsset":null,"asset":"assets/shiritori/general1219w-word-81230.png"},
  {"id":83886,"reading":"ぶるどーざー","word":"ブルドーザー","meaning":"大きく強力なトラクター; 前面の大きな刃が周りの地面を平らにする。","expectedAsset":null,"asset":"assets/shiritori/general1111b-word-81603.png"},
  {"id":83909,"reading":"ぷろぐらまー","word":"プログラマー","meaning":"コンピュータ・プログラムを設計、記述、テストする人。","expectedAsset":null,"asset":"assets/shiritori/general1218k-word-81622.png"},
  {"id":85412,"reading":"ふぁーにちゃー","word":"ファーニチャー","meaning":"部屋または他のエリアを居住できるようにする道具。","expectedAsset":null,"asset":"assets/shiritori/general1219x-word-83810.png"},
  {"id":84248,"reading":"ろじんばっぐ","word":"ロジンバッグ","meaning":"ロジンの入った袋; ボールの握りをよくするために野球のピッチャーに用いられる。","expectedAsset":"assets/shiritori/general1218p-word-84248.png","asset":"assets/shiritori/general1218p-word-84248.png","alternate":"assets/shiritori/general1219w-word-85718.png"},
  {"id":85718,"reading":"ろーじんばっぐ","word":"ロージンバッグ","meaning":"ロジンの入った袋; ボールの握りをよくするために野球のピッチャーに用いられる。","expectedAsset":"assets/shiritori/general1219w-word-85718.png","asset":"assets/shiritori/general1219w-word-85718.png","alternate":"assets/shiritori/general1218p-word-84248.png"},
  {"id":85752,"reading":"あぺんでぃっくす","word":"アペンディックス","meaning":"本の後ろに集められ、付加される補助的なもの。","expectedAsset":null,"asset":"assets/shiritori/next1248-followup06-word-84324.png"},
  {"id":86302,"reading":"とらんすれーたー","word":"トランスレーター","meaning":"あるプログラミング言語を他のプログラミング言語に翻訳するプログラム。","expectedAsset":null,"asset":"assets/shiritori/general1221ab-word-85221.png"},
  {"id":85271,"reading":"にゅーすしょー","word":"ニュースショー","meaning":"しばしばインタビューや実況放送を用いる、現在の出来事を専門にした番組。","expectedAsset":null,"asset":"assets/shiritori/next1248-followup06-word-85270.png"},
  {"id":86529,"reading":"ゆーてぃりてぃー","word":"ユーティリティー","meaning":"コンピュータのプロセスの一般的なサポートのために設計されたプログラム。","expectedAsset":null,"asset":"assets/shiritori/general1221ac-word-85629.png"},
  {"id":86578,"reading":"ろじすてぃっくす","word":"ロジスティックス","meaning":"労働と材料を供給に必要なだけ提供することに関する作業を扱うこと。","expectedAsset":null,"asset":"assets/shiritori/general1218n-word-85714.png"},
  {"id":86791,"reading":"しょっくあぶそーば","word":"ショックアブソーバ","meaning":"機械の緩衝器; 突然の衝撃のエネルギーを吸収する。","expectedAsset":"assets/shiritori/general1219w-word-86791.png","asset":"assets/shiritori/general1219w-word-86791.png","alternate":"assets/shiritori/general1219x-word-87170.png"},
  {"id":87170,"reading":"しょっくあぶそーばー","word":"ショックアブソーバー","meaning":"機械の緩衝器; 突然の衝撃のエネルギーを吸収する。","expectedAsset":"assets/shiritori/general1219x-word-87170.png","asset":"assets/shiritori/general1219x-word-87170.png","alternate":"assets/shiritori/general1219w-word-86791.png"},
  {"id":87407,"reading":"いんくじぇっとぷりんたー","word":"インクジェットプリンター","meaning":"電気的に装填されたインクの小滴を発射することで文字を作り出すプリンター。","expectedAsset":null,"asset":"assets/shiritori/general1219x-word-87293.png"},
  {"id":91647,"reading":"おひや","word":"お冷","meaning":"飲み水を丁寧にいう言葉。飲食店などで使う。","expectedAsset":null,"asset":"assets/shiritori/general1218e-word-90916.png"},
  {"id":80060,"reading":"きゅうこん","word":"求婚","meaning":"結婚の申し込み。","expectedAsset":null,"asset":"assets/shiritori/common20261109-word-89945.png"},

  {
  "id": 17477,
  "reading": "らくよう",
  "word": "らくよう",
  "meaning": "きからおちたはっぱ。",
  "expectedAsset": "assets/shiritori/fallen-leaves.png",
  "asset": "assets/shiritori/fallen-leaves.png",
  "alternate": "assets/shiritori/general-b62-word-87519.png"
},
  {
    "id": 118254,
    "reading": "じかく",
    "word": "耳殻",
    "meaning": "古い時代や用法の言葉。外部から見える外耳の軟骨性の構造物。",
    "expectedAsset": "assets/shiritori/general1220aa-word-118254.png",
    "asset": "assets/shiritori/general1220aa-word-118254.png",
    "alternate": "assets/shiritori/general-b62-word-34783.png"
  },
  {
    "id": 34783,
    "reading": "じかい",
    "word": "耳介",
    "meaning": "外耳の一部で、外耳孔を囲んでいる外に突き出た器官。耳殻。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1220aa-word-118254.png",
    "alternate": "assets/shiritori/general-b62-word-34783.png"
  },
  {
    "id": 35500,
    "reading": "れっかいか",
    "word": "裂開果",
    "meaning": "成熟すると乾燥して果皮の一部が裂け、中にある種子を放出する果実。",
    "expectedAsset": "assets/shiritori/general1218o-word-35500.png",
    "asset": "assets/shiritori/general1218o-word-35500.png",
    "alternate": "assets/shiritori/general-b62-word-35503.png"
  },
  {
    "id": 35503,
    "reading": "れっか",
    "word": "裂果",
    "meaning": "成熟すると乾燥して果皮の一部が裂け、中にある種子を放出する果実。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1218o-word-35500.png",
    "alternate": "assets/shiritori/general-b62-word-35503.png"
  },
  {
    "id": 857,
    "reading": "おちば",
    "word": "落ち葉",
    "meaning": "きからおちたはっぱ。",
    "expectedAsset": "assets/shiritori/fallen-leaves.png",
    "asset": "assets/shiritori/fallen-leaves.png",
    "alternate": "assets/shiritori/general-b62-word-87519.png"
  },
  {
    "id": 87519,
    "reading": "おちば",
    "word": "落葉",
    "meaning": "きから おちた はっぱ。",
    "expectedAsset": null,
    "asset": "assets/shiritori/fallen-leaves.png",
    "alternate": "assets/shiritori/general-b62-word-87519.png"
  },
  {
    "id": 67400,
    "reading": "ひーる",
    "word": "ヒール",
    "meaning": "靴またはブーツの底; 地面に着いた箇所で、高さをもたらす靴またはブーツの後部。",
    "expectedAsset": "assets/shiritori/general01-word-67400.png",
    "asset": "assets/shiritori/general01-word-67400.png",
    "alternate": "assets/shiritori/general-b62-word-67924.png"
  },
  {
    "id": 67924,
    "reading": "かかと",
    "word": "踵",
    "meaning": "靴またはブーツの底; 地面に着いた箇所で、高さをもたらす靴またはブーツの後部。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general01-word-67400.png",
    "alternate": "assets/shiritori/general-b62-word-67924.png"
  },
  {
    "id": 77696,
    "reading": "せいせん",
    "word": "井泉",
    "meaning": "水、油、ガスあるいは塩水を得るためにあけられた、または彫られた深穴またはシャフト。",
    "expectedAsset": "assets/shiritori/general1111b-word-77696.png",
    "asset": "assets/shiritori/general1111b-word-77696.png",
    "alternate": "assets/shiritori/general-b62-word-73689.png"
  },
  {
    "id": 73689,
    "reading": "い",
    "word": "井",
    "meaning": "水、油、ガスあるいは塩水を得るためにあけられた、または彫られた深穴またはシャフト。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1111b-word-77696.png",
    "alternate": "assets/shiritori/general-b62-word-73689.png"
  },
  {
    "id": 69489,
    "reading": "はだぎ",
    "word": "肌着",
    "meaning": "上着の下、肌の上に着ける衣類。",
    "expectedAsset": "assets/shiritori/general1111-word-69489.png",
    "asset": "assets/shiritori/general1111-word-69489.png",
    "alternate": "assets/shiritori/general-b62-word-74984.png"
  },
  {
    "id": 74984,
    "reading": "しんい",
    "word": "襯衣",
    "meaning": "上着の下、肌の上に着ける衣類。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1111-word-69489.png",
    "alternate": "assets/shiritori/general-b62-word-74984.png"
  },
  {
    "id": 74418,
    "reading": "かうち",
    "word": "カウチ",
    "meaning": "二人以上の人のための布張りをした席。",
    "expectedAsset": "assets/shiritori/general1107b-word-74418.png",
    "asset": "assets/shiritori/general1107b-word-74418.png",
    "alternate": "assets/shiritori/general-b62-word-75425.png"
  },
  {
    "id": 75425,
    "reading": "ねいす",
    "word": "寝いす",
    "meaning": "二人以上の人のための布張りをした席。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1107b-word-74418.png",
    "alternate": "assets/shiritori/general-b62-word-75425.png"
  },
  {
    "id": 75496,
    "reading": "ばくふ",
    "word": "瀑布",
    "meaning": "川の水の急な落下。",
    "expectedAsset": "assets/shiritori/general1111-word-75496.png",
    "asset": "assets/shiritori/general1111-word-75496.png",
    "alternate": "assets/shiritori/general-b62-word-75535.png"
  },
  {
    "id": 75535,
    "reading": "ひせん",
    "word": "飛泉",
    "meaning": "川の水の急な落下。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1111-word-75496.png",
    "alternate": "assets/shiritori/general-b62-word-75535.png"
  },
  {
    "id": 74925,
    "reading": "しぶき",
    "word": "繁吹",
    "meaning": "大気中に散る細かな水滴; 波から吹き飛ばされるか、滝によって上げられる。",
    "expectedAsset": "assets/shiritori/general1219x-word-74925.png",
    "asset": "assets/shiritori/general1219x-word-74925.png",
    "alternate": "assets/shiritori/general-b62-word-75546.png"
  },
  {
    "id": 75546,
    "reading": "ひまつ",
    "word": "飛沫",
    "meaning": "大気中に散る細かな水滴; 波から吹き飛ばされるか、滝によって上げられる。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1219x-word-74925.png",
    "alternate": "assets/shiritori/general-b62-word-75546.png"
  },
  {
    "id": 69460,
    "reading": "ぬまち",
    "word": "沼地",
    "meaning": "草の生えた低い湿った土地; 通常陸地と水の間の移行部分。",
    "expectedAsset": "assets/shiritori/general1111b-word-69460.png",
    "asset": "assets/shiritori/general1111b-word-69460.png",
    "alternate": "assets/shiritori/general-b62-word-77428.png"
  },
  {
    "id": 77428,
    "reading": "しょうち",
    "word": "沼地",
    "meaning": "草の生えた低い湿った土地; 通常陸地と水の間の移行部分。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1111b-word-69460.png",
    "alternate": "assets/shiritori/general-b62-word-77428.png"
  },
  {
    "id": 74004,
    "reading": "とや",
    "word": "鳥屋",
    "meaning": "飼鳥類用の農舎。",
    "expectedAsset": "assets/shiritori/general1111-word-74004.png",
    "asset": "assets/shiritori/general1111-word-74004.png",
    "alternate": "assets/shiritori/general-b62-word-78280.png"
  },
  {
    "id": 78280,
    "reading": "とりごや",
    "word": "鳥小屋",
    "meaning": "飼鳥類用の農舎。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1111-word-74004.png",
    "alternate": "assets/shiritori/general-b62-word-78280.png"
  },
  {
    "id": 83977,
    "reading": "ほったてごや",
    "word": "掘っ立て小屋",
    "meaning": "住居として使われる小さい粗雑な避難所。",
    "expectedAsset": "assets/shiritori/general1111-word-83977.png",
    "asset": "assets/shiritori/general1111-word-83977.png",
    "alternate": "assets/shiritori/general-b62-word-78969.png"
  },
  {
    "id": 78969,
    "reading": "ぼうおく",
    "word": "茅屋",
    "meaning": "住居として使われる小さい粗雑な避難所。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1111-word-83977.png",
    "alternate": "assets/shiritori/general-b62-word-78969.png"
  },
  {
    "id": 79869,
    "reading": "かいすいぎ",
    "word": "海水着",
    "meaning": "水泳時に着用する、体にぴったり合う衣類。",
    "expectedAsset": "assets/shiritori/general1107-word-79869.png",
    "asset": "assets/shiritori/general1107-word-79869.png",
    "alternate": "assets/shiritori/general-b62-word-80744.png"
  },
  {
    "id": 80744,
    "reading": "すいえいぎ",
    "word": "水泳着",
    "meaning": "水泳時に着用する、体にぴったり合う衣類。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1107-word-79869.png",
    "alternate": "assets/shiritori/general-b62-word-80744.png"
  },
  {
    "id": 80019,
    "reading": "きがえじょ",
    "word": "着替え所",
    "meaning": "衣服を着替えることができる部屋。",
    "expectedAsset": "assets/shiritori/general02-word-80019.png",
    "asset": "assets/shiritori/general02-word-80019.png",
    "alternate": "assets/shiritori/general-b62-word-80983.png"
  },
  {
    "id": 80983,
    "reading": "だついしつ",
    "word": "脱衣室",
    "meaning": "衣服を着替えることができる部屋。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general02-word-80019.png",
    "alternate": "assets/shiritori/general-b62-word-80983.png"
  },
  {
    "id": 86827,
    "reading": "すいじょうひこうき",
    "word": "水上飛行機",
    "meaning": "水上に着陸したり水上から離陸できる飛行機。",
    "expectedAsset": "assets/shiritori/general1218c-word-86827.png",
    "asset": "assets/shiritori/general1218c-word-86827.png",
    "alternate": "assets/shiritori/general-b62-word-83132.png"
  },
  {
    "id": 83132,
    "reading": "すいじょうき",
    "word": "水上機",
    "meaning": "水上に着陸したり水上から離陸できる飛行機。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1218c-word-86827.png",
    "alternate": "assets/shiritori/general-b62-word-83132.png"
  },
  {
    "id": 126918,
    "reading": "こんぱくと",
    "word": "コンパクト",
    "meaning": "鏡などがついた、化粧品を入れる小さなケース。",
    "expectedAsset": "assets/shiritori/general1217b-word-126918.png",
    "asset": "assets/shiritori/general1217b-word-126918.png",
    "alternate": "assets/shiritori/general-b62-word-86961.png"
  },
  {
    "id": 86961,
    "reading": "ぱうだーこんぱくと",
    "word": "パウダーコンパクト",
    "meaning": "鏡付きの小型化粧ケース; 女性用財布に入れて運ばれること。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1217b-word-126918.png",
    "alternate": "assets/shiritori/general-b62-word-86961.png"
  },
  {
    "id": 17287,
    "reading": "じゅーたん",
    "word": "絨毯",
    "meaning": "床に敷く、厚手の織物などでできた敷物。",
    "expectedAsset": "assets/shiritori/wave2-c-word-2912.png",
    "asset": "assets/shiritori/wave2-c-word-2912.png",
    "alternate": "assets/shiritori/general-b62-word-95820.png"
  },
  {
    "id": 95820,
    "reading": "じゅうたん",
    "word": "じゅうたん",
    "meaning": "床に敷く、厚手の織物などでできた敷物。",
    "expectedAsset": null,
    "asset": "assets/shiritori/wave2-c-word-2912.png",
    "alternate": "assets/shiritori/general-b62-word-95820.png"
  },
  {
    "id": 100086,
    "reading": "えんでん",
    "word": "塩田",
    "meaning": "海水を引き入れ、水分を蒸発させて塩を作るための場所。",
    "expectedAsset": "assets/shiritori/general1219u-word-100086.png",
    "asset": "assets/shiritori/general1219u-word-100086.png",
    "alternate": "assets/shiritori/general-b62-word-100256.png"
  },
  {
    "id": 100256,
    "reading": "しおだ",
    "word": "塩田",
    "meaning": "海水を引き入れ、水分を蒸発させて塩を作るための場所。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1219u-word-100086.png",
    "alternate": "assets/shiritori/general-b62-word-100256.png"
  },
  {
    "id": 85518,
    "reading": "ほばーくらふと",
    "word": "ホバークラフト",
    "meaning": "ジェットエンジンによってつくられるエアクッションにのって水上または陸上を走行することができる小船舶。",
    "expectedAsset": "assets/shiritori/general02-word-85518.png",
    "asset": "assets/shiritori/general02-word-85518.png",
    "alternate": "assets/shiritori/general-b62-word-101260.png"
  },
  {
    "id": 101260,
    "reading": "ほゔぁーくらふと",
    "word": "ホヴァークラフト",
    "meaning": "ジェットエンジンによってつくられるエアクッションにのって水上または陸上を走行することができる小船舶。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general02-word-85518.png",
    "alternate": "assets/shiritori/general-b62-word-101260.png"
  },
  {
    "id": 92294,
    "reading": "はだぶとん",
    "word": "肌布団",
    "meaning": "暖かい季節などに肌の上に掛ける、薄い布団。",
    "expectedAsset": "assets/shiritori/general1217-word-92294.png",
    "asset": "assets/shiritori/general1217-word-92294.png",
    "alternate": "assets/shiritori/general-b62-word-92500.png"
  },
  {
    "id": 92500,
    "reading": "はだがけぶとん",
    "word": "肌掛布団",
    "meaning": "暖かい季節などに肌の上に掛ける、薄い布団。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1217-word-92294.png",
    "alternate": "assets/shiritori/general-b62-word-92500.png"
  },
  {
    "id": 7184,
    "reading": "きがえ",
    "word": "着替え",
    "meaning": "きて いる ふくを ぬいで、べつの ふくを きる こと。",
    "expectedAsset": "assets/shiritori/expansion512-oct14-word-7184.png",
    "asset": "assets/shiritori/expansion512-oct14-word-7184.png",
    "alternate": "assets/shiritori/general-b62-word-93039.png"
  },
  {
    "id": 93039,
    "reading": "きがえ",
    "word": "着更え",
    "meaning": "きているふくをぬいで、べつのふくをきること。",
    "expectedAsset": null,
    "asset": "assets/shiritori/expansion512-oct14-word-7184.png",
    "alternate": "assets/shiritori/general-b62-word-93039.png"
  },
  {
    "id": 75883,
    "reading": "ようが",
    "word": "葉芽",
    "meaning": "花ではなく葉が出る芽。",
    "expectedAsset": "assets/shiritori/general1107b-word-75883.png",
    "asset": "assets/shiritori/general1107b-word-75883.png",
    "alternate": "assets/shiritori/general-b62-word-100557.png"
  },
  {
    "id": 100557,
    "reading": "はめ",
    "word": "葉芽",
    "meaning": "花ではなく葉が出る芽。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1107b-word-75883.png",
    "alternate": "assets/shiritori/general-b62-word-100557.png"
  },
  {
    "id": 73763,
    "reading": "かが",
    "word": "花芽",
    "meaning": "花だけが育つ芽。",
    "expectedAsset": "assets/shiritori/general1107b-word-73763.png",
    "asset": "assets/shiritori/general1107b-word-73763.png",
    "alternate": "assets/shiritori/general-b62-word-100603.png"
  },
  {
    "id": 100603,
    "reading": "はなめ",
    "word": "花芽",
    "meaning": "花だけが育つ芽。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1107b-word-73763.png",
    "alternate": "assets/shiritori/general-b62-word-100603.png"
  },
  {
    "id": 76481,
    "reading": "かいふう",
    "word": "海風",
    "meaning": "（日中）海から吹いてくる冷たい風。",
    "expectedAsset": "assets/shiritori/general1111b-word-76481.png",
    "asset": "assets/shiritori/general1111b-word-76481.png",
    "alternate": "assets/shiritori/general-b62-word-100640.png"
  },
  {
    "id": 100640,
    "reading": "うみかぜ",
    "word": "海風",
    "meaning": "（日中）海から吹いてくる冷たい風。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1111b-word-76481.png",
    "alternate": "assets/shiritori/general-b62-word-100640.png"
  },
  {
    "id": 75232,
    "reading": "ちゃば",
    "word": "茶葉",
    "meaning": "茶の葉を乾燥させたもの; 茶を作るのに使用される。",
    "expectedAsset": "assets/shiritori/general1107b-word-75232.png",
    "asset": "assets/shiritori/general1107b-word-75232.png",
    "alternate": "assets/shiritori/general-b62-word-100712.png"
  },
  {
    "id": 100712,
    "reading": "ちゃよう",
    "word": "茶葉",
    "meaning": "茶の葉を乾燥させたもの; 茶を作るのに使用される。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1107b-word-75232.png",
    "alternate": "assets/shiritori/general-b62-word-100712.png"
  },
  {
    "id": 5715,
    "reading": "ゆび",
    "word": "指",
    "meaning": "手や 足の 先から 分かれて 出ている ところ。手では ものを つかむ ときに つかう。",
    "expectedAsset": "assets/shiritori/wave8-word-5715.png",
    "asset": "assets/shiritori/wave8-word-5715.png",
    "alternate": "assets/shiritori/general-b62-word-125618.png"
  },
  {
    "id": 125618,
    "reading": "ゆうびんばこ",
    "word": "郵便箱",
    "meaning": "差し出す手紙などを入れる箱。郵便ポスト。",
    "expectedAsset": null,
    "asset": "assets/shiritori/wave8-word-5715.png",
    "alternate": "assets/shiritori/general-b62-word-125618.png"
  },
  {
    "id": 69734,
    "reading": "やかん",
    "word": "薬缶",
    "meaning": "煮込んだり沸騰させるための金属の鍋; 通例蓋がある。",
    "expectedAsset": "assets/shiritori/general1107-word-69734.png",
    "asset": "assets/shiritori/general1107-word-69734.png",
    "alternate": "assets/shiritori/general-b62-word-72889.png"
  },
  {
    "id": 72889,
    "reading": "けとる",
    "word": "ケトル",
    "meaning": "煮込んだり沸騰させるための金属の鍋; 通例蓋がある。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1107-word-69734.png",
    "alternate": "assets/shiritori/general-b62-word-72889.png"
  },
  {
    "id": 74333,
    "reading": "えんむ",
    "word": "煙霧",
    "meaning": "地上近くの大気中に浮遊している水蒸気の水滴。",
    "expectedAsset": "assets/shiritori/general1111-word-74333.png",
    "asset": "assets/shiritori/general1111-word-74333.png",
    "alternate": "assets/shiritori/general-b62-word-74834.png"
  },
  {
    "id": 74834,
    "reading": "さぎり",
    "word": "狭霧",
    "meaning": "地上近くの大気中に浮遊している水蒸気の水滴。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1111-word-74333.png",
    "alternate": "assets/shiritori/general-b62-word-74834.png"
  },
  {
    "id": 5019,
    "reading": "べると",
    "word": "ベルト",
    "meaning": "ズボンが ずり落ちないように 腰に まく 細長い帯。",
    "expectedAsset": "assets/shiritori/wave7r1-word-5019.png",
    "asset": "assets/shiritori/wave7r1-word-5019.png",
    "alternate": "assets/shiritori/general-b62-word-76434.png"
  },
  {
    "id": 76434,
    "reading": "おびかわ",
    "word": "帯皮",
    "meaning": "（通例ウェストのところで）体の周りを結んだりバックルで止めたりする帯。",
    "expectedAsset": null,
    "asset": "assets/shiritori/wave7r1-word-5019.png",
    "alternate": "assets/shiritori/general-b62-word-76434.png"
  },
  {
    "id": 74477,
    "reading": "かへい",
    "word": "花瓶",
    "meaning": "装飾や花を活けるのに使われるガラスや陶器の口の開いた壺。",
    "expectedAsset": "assets/shiritori/general1107-word-74477.png",
    "asset": "assets/shiritori/general1107-word-74477.png",
    "alternate": "assets/shiritori/general-b62-word-78522.png"
  },
  {
    "id": 78522,
    "reading": "はないれ",
    "word": "花入れ",
    "meaning": "装飾や花を活けるのに使われるガラスや陶器の口の開いた壺。",
    "expectedAsset": null,
    "asset": "assets/shiritori/general1107-word-74477.png",
    "alternate": "assets/shiritori/general-b62-word-78522.png"
  },
  {
    "id": 84482,
    "reading": "かいものぶくろ",
    "word": "買物袋",
    "meaning": "プラスチックであるか強い紙（しばしばハンドルがある）でできている袋; 買い物の後、商品を輸送するのに用いられる。",
    "expectedAsset": "assets/shiritori/science-sheet04-20261227-word-84482.png",
    "asset": "assets/shiritori/general1219t-word-92265.png",
    "alternate": null
  },
  {
    "id": 98423,
    "reading": "ちょきんばこ",
    "word": "ちょきんばこ",
    "meaning": "お金を入れて貯めておく箱。",
    "expectedAsset": null,
    "asset": "assets/shiritori/wave5-word-3518.png",
    "alternate": null
  },
  {
    "id": 77544,
    "reading": "じゅうか",
    "word": "住家",
    "meaning": "人が住む家。",
    "expectedAsset": "assets/shiritori/science-sheet04-20261227-word-77544.png",
    "asset": "assets/shiritori/model512-sol-s05-a02-word-67481.png",
    "alternate": null
  },
  {
    "id": 12747,
    "reading": "ふだんそう",
    "word": "ふだん草",
    "meaning": "葉や太い葉柄を食べる野菜。葉柄が赤色や黄色のものもある。",
    "expectedAsset": "assets/shiritori/biology20261017-word-12747.png",
    "asset": "assets/shiritori/biology20261017-word-12747.png",
    "alternate": "assets/shiritori/ordinary1229-03-word-129284.png"
  },
  {
    "id": 129284,
    "reading": "んすなばー",
    "word": "ンスナバー",
    "meaning": "沖縄本島で、葉と、それを支える太い部分を食べる野菜、フダンソウのこと。",
    "expectedAsset": "assets/shiritori/biology20261017-word-12747.png",
    "asset": "assets/shiritori/biology20261017-word-12747.png",
    "alternate": "assets/shiritori/ordinary1229-03-word-129284.png"
  }
];
  if (typeof module !== 'undefined') module.exports = imageComparisons;
  else root.ShiritoriImageComparisons = imageComparisons;
})(globalThis);
