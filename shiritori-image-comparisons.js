/* Reviewed images shared by the same sense in the detail card. */
(function(root){
  const imageComparisons = [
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
