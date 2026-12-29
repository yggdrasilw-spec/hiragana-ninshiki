/* CPU vocabulary policy. Grade bands are conservative editorial selections,
   independent of the legacy CSV levels. Unreviewed meanings stay at level 4. */
(function(root){
  const categories={chemistry:'化学',physics:'物理',biology:'生物',earthScience:'地学',animal:'動物・虫・魚',plant:'植物',food:'食べ物・料理',daily:'くらし・道具',body:'体・健康',school:'学校・学習',nature:'自然・宇宙',place:'地名・国',japanPlace:'日本の地名・駅名',sport:'スポーツ・遊び',arts:'芸術・音楽',entertainment:'芸能・映画・番組',society:'社会・仕事',technology:'科学・技術',fiction:'物語・キャラクター',company:'企業・お店',brand:'商品・ブランド',onomatopoeia:'オノマトペ',other:'その他'};
  function category(word,meaning,query=''){
    const t=word+' '+meaning+' '+query;
    if(/^(?:企業名|店名・ブランド)。/.test(meaning))return 'company';
    if(/^商品ブランド。/.test(meaning))return 'brand';
    // Classify the sense before looking at words inside stage names or titles.
    if(/^(?:音楽作品|音楽バンド|音楽家|映画作品|テレビ番組|ライブ公演|お笑い芸人|お笑いグループ|芸能グループ|タレント|俳優|声優|落語家)[。：]/.test(meaning))return 'entertainment';
    if(/キャラクター/.test(meaning))return 'fiction';
    if(/商品名|ブランド|商標|メーカー|製品名|チェーン店/.test(t))return 'brand';
    if(/ポケモン|ガンダム|プリキュア|アニメ|漫画|まんが|キャラクター|妖怪|神話|物語|昔話|童話/.test(t))return 'fiction';
    if(/料理|食べ物|食べもの|食品|お菓子|おかし|飲み物|のみもの|パン|スープ|調味料|食材|果物|くだもの|野菜|やさい/.test(t))return 'food';
    const bio=root.ShiritoriImagePolicy?.category(word,meaning,query);
    if(bio==='animal')return 'animal';
    if(bio==='plant'||bio==='fungi')return 'plant';
    if(/都道府県|地方の県|県。|市。|町。|村。|島国|国。|首都|都市|地名|ヨーロッパ|アフリカ/.test(t))return 'place';
    if(/スポーツ|競技|球技|遊び|あそび|ゲーム|運動|ボール|選手/.test(t))return 'sport';
    if(/楽器|音楽|歌|曲|絵画|芸術|美術|演奏/.test(t))return 'arts';
    if(/体の|からだ|身体|病気|医療|筋肉|骨|内臓|健康/.test(t))return 'body';
    if(/授業|学校|教室|学習|算数|国語|漢字|計算|文房具/.test(t))return 'school';
    if(/科学|化学|電子|電気|機械|装置|通信|コンピュータ|プログラム|原子|分子/.test(t))return 'technology';
    if(bio==='nature'||/自然|天気|季節|きせつ|宇宙|太陽|月|星|地球|気象/.test(t))return 'nature';
    if(/仕事|職業|会社|政治|法律|経済|社会|働く|はたらく/.test(t))return 'society';
    if(/道具|どうぐ|使う|つかう|服|衣|家|いえ|部屋|へや|家具|乗り物|のりもの/.test(t))return 'daily';
    return 'other';
  }
  function isNamedSense(word,meaning=''){
    if(/^(?:ディズニー|ピクサー)のアニメ映画[。：]/.test(meaning)||/漫画。描いたのは|ゆるキャラグランプリに登録したキャラクター|(?:ゆかりのある|という)ご当地キャラクター|^原作・制作名義[。：]/.test(meaning))return true;
    return /^(?:音楽作品|音楽バンド|音楽家|映画作品|テレビ番組|ライブ公演|お笑い芸人|お笑いグループ|芸能グループ|タレント|俳優|声優|落語家|アニメ作品|漫画作品|漫画作品の名前|漫画の作者|原作者|アニメ原作者|マンガ作品|小説作品|文学作品|ゲーム作品|企業名|店名・ブランド|商品ブランド|アニメ・小説作品の略称)[。：]/.test(meaning)
      || /ポケモン|プリキュア|ガンダム|の登場人物|が発表した|が歌う|の楽曲|の曲。|という曲|という作品|という漫画|というアニメ|サンリオのキャラクター|(?:サッカー|バスケットボール)クラブの名前/.test(meaning)
      || /[「『].+[」』].*(?:アニメ|漫画|まんが|小説|映画|作品|主人公|登場)/.test(meaning);
  }
  const variantReading = value => value.normalize('NFKC').replace(/\s/g, '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
  const imageCredit = 'AI生成イラスト';
  const reviewedGroups = typeof module !== 'undefined'
    ? require('./shiritori-reviewed-spellings.js')
    : root.ShiritoriReviewedSpellingGroups || [];
  const groupsByReading = new Map();
  for (const group of reviewedGroups) {
    const key = variantReading(group.reading);
    if (!groupsByReading.has(key)) groupsByReading.set(key, []);
    groupsByReading.get(key).push(group);
  }

  function reviewedPictures(row, members, indexById, comparisonIds) {
    let displayPictureIndex;
    let firstAssetId = Infinity;
    for (const [id, index] of indexById) {
      const image = row.imagequeries[index];
      if (id < firstAssetId && image?.mode === 'asset' && image.asset) {
        firstAssetId = id;
        displayPictureIndex = index;
      }
    }
    const matchesApprovedImage = id => {
      const approved = members.find(member => member.id === id)?.asset;
      return Boolean(approved && row.imagequeries[indexById.get(id)]?.asset === approved);
    };
    const comparisonIndices = comparisonIds.length === 2 && comparisonIds.every(matchesApprovedImage)
      ? comparisonIds.map(id => indexById.get(id)) : [];
    return {displayPictureIndex, comparisonIndices};
  }

  function editorialDecisions(row, detailOnly = false) {
    return (groupsByReading.get(variantReading(row.reading)) || []).flatMap(group => {
      if (Boolean(group.detailOnly) !== detailOnly || (detailOnly && group.reading !== row.reading)) return [];
      const indices = [];
      const indexById = new Map();
      const displayOnly = group.displayOnly === true;
      const definitionReview = group.reviewBasis === 'same-reading-identical-definition';
      const paraphraseReview = group.reviewBasis === 'same-reading-reviewed-paraphrase';
      const explicitMetadata = group.comparisonIds !== undefined;
      const comparisonIds = displayOnly && !detailOnly ? [] : group.comparisonIds ?? group.members.map(member => member.id);
      let representative;
      for (const member of group.members) {
        const matches = row.words.flatMap((word, i) => {
          return word === member.word && row.meanings[i] === member.meaning
            && row.meaningLevels?.[i] === member.level && row.genres?.[i] === (member.genre ?? group.genre)
            ? [i] : [];
        });
        if (matches.length !== 1) return [];
        const [i] = matches;
        const image = row.imagequeries?.[i];
        if (indices.includes(i) || namedAt(row, i)) return [];
        const source = image?.source;
        if (displayOnly && (definitionReview || paraphraseReview)) {
          if (variantReading(group.reading) !== variantReading(row.reading)
              || (definitionReview && member.meaning.normalize('NFC').trim() !== group.members[0].meaning.normalize('NFC').trim())) return [];
        } else if (displayOnly) {
          const entryIds = source?.jmdictIds || (source?.jmdictId ? [source.jmdictId] : []);
          if (entryIds.length !== 1 || String(entryIds[0]) !== group.sourceEntryId
              || source.verification !== member.sourceVerification) return [];
        }
        const sourceStatus = source?.reviewStatus ?? null;
        if (definitionReview || paraphraseReview) {
          if (member.sourceStatus !== undefined && sourceStatus !== member.sourceStatus) return [];
        } else if (explicitMetadata ? sourceStatus !== member.sourceStatus : sourceStatus?.endsWith('provisional')) return [];
        indices.push(i);
        indexById.set(member.id, i);
        if (member.id === group.representativeId) representative = i;
      }
      if (representative === undefined || indices.length < 2) return [];
      indices.sort((a, b) => a - b);
      return [{indices, representative: displayOnly && !detailOnly ? indices[0] : representative,
        reason: 'editorial-spelling', ...(detailOnly ? {detailOnly: true} : {}),
        ...reviewedPictures(row, group.members, indexById, comparisonIds)}];
    });
  }

  function variantDecisions(row) {
    if (!row?.words || row._indexOnly || row.words.length < 2) return [];
    const groups = new Map();
    row.meanings.forEach((meaning, i) => {
      const key = meaning.trim().normalize('NFC');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(i);
    });
    const exact = [...groups].flatMap(([meaning, indices]) => {
      if (indices.length < 2) return [];
      const words = indices.map(i => row.words[i]);
      const queries = indices.map(i => row.imagequeries?.[i] || {});
      const levels = indices.map(i => row.meaningLevels?.[i]);
      const genres = indices.map(i => row.genres?.[i]);
      const review = knownSpellingDecision(row, meaning, indices);
      if (review) return [review];

      const reading = variantReading(row.reading);
      const kanaWords = words.filter(word => variantReading(word) === reading);
      const sources = queries.map(q => q.source || null);
      const assets = queries.filter(q => q.asset);
      const hasStableSource = sources.every(s => /^wnja-\d{8}-[nvars]$/.test(s?.synset || '')
        || (s?.jmdictIds?.length === 1 && /^\d+$/.test(s.jmdictIds[0])));
      const noImageCount = queries.filter(q => q.mode === 'none').length;
      const reason =
        new Set(words).size !== words.length || !/^[ぁ-ゖー]+$/.test(reading) ? 'duplicate-or-non-kana-record'
        : meaning.length < 12 || /未確定|要確認|不明|特殊な読み|古い時代や用法|のことです[。]?$/.test(meaning) ? 'ambiguous-explanation'
        : levels.includes(undefined) || new Set(levels).size !== 1 ? 'grade-conflict'
        : genres.includes(undefined) || new Set(genres).size !== 1 || indices.some(i => namedAt(row, i)) ? 'category-or-named-sense'
        : new Set(assets.map(q => q.asset)).size > 1 || new Set(assets.map(q => q.credit)).size > 1 ? 'image-conflict'
        : sources.some(s => s?.reviewStatus?.endsWith('provisional')) ? 'provisional-source'
        : new Set(sources.map(s => JSON.stringify(s))).size !== 1 ? 'source-conflict'
        : !hasStableSource && (!kanaWords.length || words.length - kanaWords.length > 1) ? 'unconfirmed-spelling-equivalence'
        : noImageCount && (noImageCount !== queries.length || assets.length) ? 'explicit-image-policy'
        : assets.some(q => q.credit !== imageCredit || q.mode !== 'asset') ? 'unverified-image-provenance'
        : null;
      const preferred = assets.length ? indices.find(i => row.imagequeries[i].asset) : indices[0];
      return [{indices, ...(reason ? {reason} : {representative: preferred})}];
    });
    const grouped = new Set(exact.flatMap(g => g.representative === undefined ? [] : g.indices));
    const reviews = editorialDecisions(row).filter(g => g.indices.every(i => !grouped.has(i)));
    return [...exact, ...reviews];
  }

  // Display-only reviews. Match both original records so edited metadata
  // goes through the conservative default rules again.
  const reviewedSpellings = new Map([
    ['あじさい', {words: ['紫陽花', 'アジサイ'], meaning: '青やむらさき、ピンクの花がさく木。',
      ids: [49, 96935],
      genre: 'plant', firstAsset: 'assets/shiritori/common-word-49.png',
      secondAsset: 'assets/shiritori/general1219v-word-96935.png', sourceId: '1311730'}],
    ['あき', {words: ['秋', 'あき'], meaning: 'なつがおわってすずしくなるきせつ',
      ids: [19, 92521],
      genre: 'nature', firstAsset: 'assets/shiritori/wave2-a-word-19.png',
      secondAsset: null, sourceId: '1332650'}],
  ]);

  function knownSpellingDecision(row, meaning, indices) {
    const review = reviewedSpellings.get(row.reading);
    if (!review || indices.length !== 2 || meaning !== review.meaning) return;
    const first = indices.find(i => row.words[i] === review.words[0]);
    const second = indices.find(i => row.words[i] === review.words[1]);
    if (first === undefined || second === undefined) return;
    const a = row.imagequeries?.[first], b = row.imagequeries?.[second];
    if (row.meaningLevels?.[first] === 1 && row.meaningLevels?.[second] === 4
        && row.genres?.[first] === review.genre && row.genres?.[second] === review.genre
        && !namedAt(row, first) && !namedAt(row, second)
        && !a?.source
        && b.source?.url === 'https://www.edrdg.org/jmdictdb/cgi-bin/entr.py?svc=jmdict&seq=' + review.sourceId
        && b.source?.verification === 'same-single-dictionary-noun-sense'
        && b.source?.jmdictIds?.length === 1 && b.source.jmdictIds[0] === review.sourceId) {
      const [firstId,secondId] = review.ids;
      const members = [{id:firstId,asset:review.firstAsset},{id:secondId,asset:review.secondAsset}];
      const indexById = new Map([[firstId,first],[secondId,second]]);
      return {indices, representative:first, reason:'reviewed-spelling',
        ...reviewedPictures(row, members, indexById, review.secondAsset ? review.ids : [])};
    }
  }

  function reviewedDetailGroup(reading) {
    if (typeof reading !== 'string') return undefined;
    const groups = (groupsByReading.get(variantReading(reading)) || [])
      .filter(group => group.reading === reading && group.reviewedDetailExtension);
    return groups.length === 1 ? groups[0] : undefined;
  }

  function matchesReviewedDetailMember(row, member, i) {
    return row.words[i] === member.word && row.meanings[i] === member.meaning
      && row.meaningLevels[i] === member.level && row.genres[i] === member.genre && !namedAt(row, i)
      && JSON.stringify(row.imagequeries[i]) === JSON.stringify(member.image);
  }

  // Apply one documented extension to an intact editorial group in the detail
  // panel. The original decisions stay in use for game input and eligibility.
  function reviewedDetailDecisions(row, active, eligible) {
    const group = reviewedDetailGroup(row.reading);
    const extension = group?.reviewedDetailExtension;
    if (!extension?.basis || !extension.sources?.length) return active;
    const indexById = new Map();
    for (const member of extension.members) {
      const matches = row.words.flatMap((_, i) => matchesReviewedDetailMember(row, member, i) ? [i] : []);
      if (matches.length !== 1 || indexById.has(member.id)) return active;
      indexById.set(member.id, matches[0]);
    }
    if (indexById.size !== group.members.length + 1 || new Set(indexById.values()).size !== indexById.size) return active;

    const existing = group.members.map(member => indexById.get(member.id));
    if (existing.includes(undefined)) return active;
    const added = [...indexById.values()].find(i => !existing.includes(i));
    const representative = indexById.get(group.representativeId);
    const original = active.find(decision => decision.reason === 'editorial-spelling'
      && decision.representative === representative && decision.indices.length === existing.length
      && decision.indices.every(i => existing.includes(i)));
    if (!original || active.some(decision => decision.indices.includes(added))
        || existing.some(i => row.words[i] === row.words[added])
        || (eligible && (!eligible.includes(added) || !eligible.includes(representative)))) return active;

    const comparisonIndices = [...indexById.values()].filter(i => row.imagequeries[i].asset);
    if (comparisonIndices.length !== 2 || !comparisonIndices.includes(representative) || !comparisonIndices.includes(added)
        || !comparisonIndices.every(i => row.imagequeries[i].mode === 'asset' && row.imagequeries[i].credit === imageCredit)
        || row.imagequeries[representative].asset === row.imagequeries[added].asset) return active;
    const {displayPictureIndex} = reviewedPictures(row, extension.members, indexById, []);
    return active.map(decision => decision === original
      ? {...original, indices: [...original.indices, added], displayPictureIndex, comparisonIndices}
      : decision);
  }

  function applyDetailOnlyReview(row, active, eligible) {
    const proposed = editorialDecisions(row, true);
    if (proposed.length !== 1) return active;
    const [decision] = proposed;
    const members = new Set(decision.indices);
    if (eligible && decision.indices.some(i => !eligible.includes(i))) return active;

    const overlaps = active.filter(group => group.indices.some(i => members.has(i)));
    if (overlaps.some(group => group.reason === 'editorial-spelling' || group.reason === 'reviewed-spelling'
        || group.indices.some(i => !members.has(i)))) return active;
    return [...active.filter(group => !overlaps.includes(group)), decision];
  }

  const sharedPictures = typeof module !== 'undefined'
    ? require('./shiritori-image-comparisons.js')
    : root.ShiritoriImageComparisons || [];
  const sharedPicturesBySense = new Map(sharedPictures.map(entry => [
    JSON.stringify([entry.reading, entry.word, entry.meaning]), entry
  ]));

  function collapseDetailVariants(row, eligible) {
    const view = collapseVariants(row, eligible, true);
    if (!view?.words || view._indexOnly) return view;
    const keys = view.words.map((word, i) => JSON.stringify([view.reading, word, view.meanings[i]]));
    const entries = keys.map((key, i) => {
      const entry = sharedPicturesBySense.get(key);
      const current = view.imagequeries[i];
      return entry && keys.indexOf(key) === keys.lastIndexOf(key)
        && (!entry.alternate || entry.alternate !== entry.asset)
        && !view.comparisonImages?.[i] && (current?.asset || null) === entry.expectedAsset && !namedAt(view, i)
        && (!current?.asset || (current.mode === 'asset' && current.credit === (entry.expectedCredit || imageCredit))) ? entry : null;
    });
    if (!entries.some(Boolean)) return view;
    const savedImage = (asset, credit = imageCredit) => ({mode:'asset', asset, credit});
    return {
      ...view,
      imagequeries: view.imagequeries.map((query, i) => entries[i]
        ? {...query, ...savedImage(entries[i].asset, entries[i].assetCredit)} : query),
      comparisonImages: entries.map((entry, i) => view.comparisonImages?.[i]
        || (entry?.alternate ? [savedImage(entry.asset, entry.assetCredit), savedImage(entry.alternate, entry.alternateCredit)] : null)),
    };
  }

  function collapseVariants(row, eligible, detail = false) {
    const active = variantDecisions(row).filter(g => g.representative !== undefined);
    const reviewed = detail && row?.words && !row._indexOnly
      ? applyDetailOnlyReview(row, reviewedDetailDecisions(row, active, eligible), eligible)
      : active;
    const bySynonym = new Map();
    row?.imagequeries?.forEach((query,i)=>{
      const id=query?.synonym?.id;
      if(!id)return;
      if(!bySynonym.has(id))bySynonym.set(id,[]);
      bySynonym.get(id).push(i);
    });
    const synonyms=[...bySynonym.values()].filter(indices=>indices.length>1);
    const groups=[
      ...reviewed.filter(group=>!synonyms.some(indices=>indices.some(i=>group.indices.includes(i)))),
      ...synonyms.map(indices=>{
        const spelling = reviewed.find(group =>
          (group.reason === 'editorial-spelling' || group.reason === 'reviewed-spelling')
          && group.indices.length === indices.length
          && group.indices.every(i => indices.includes(i)));
        // Keep the approved image and comparison when both groups cover the same readings.
        return spelling ?? {indices, representative:indices[0], reason:'reviewed-synonym'};
      })
    ];
    if (!groups.length && !eligible) return row;
    const allowed = new Set(eligible || row.words.map((_, i) => i));
    const choices = new Map();
    const members = new Set();
    const spellingByIndex = new Map();
    const picturesByIndex = new Map();
    const displayImages = new Map();
    for (const group of groups) {
      const visible = group.indices.filter(i => allowed.has(i));
      if (!visible.length) continue;
      const chosen = allowed.has(group.representative) ? group.representative : visible[0];
      choices.set(visible[0], chosen);
      visible.forEach(i => members.add(i));
      spellingByIndex.set(chosen, [...new Set(group.indices
        .map(i => row.words[i]).filter(word => word !== row.words[chosen]))]);
      if (group.displayPictureIndex !== undefined && group.displayPictureIndex !== chosen) {
        const {asset, mode, credit} = row.imagequeries[group.displayPictureIndex];
        displayImages.set(chosen, {...row.imagequeries[chosen], asset, mode, credit});
      }
      if (group.reason === 'editorial-spelling' || group.reason === 'reviewed-spelling') {
        const comparison = group.comparisonIndices ?? group.indices;
        const primary = group.displayPictureIndex ?? chosen;
        const pictures = (group.detailOnly || comparison.includes(chosen)) && comparison.includes(primary)
          ? [primary, ...comparison.filter(i => i !== primary)].map(i => row.imagequeries[i])
          : [];
        if (pictures.length === 2 && pictures.every(q => q?.mode === 'asset' && q.asset && q.credit === imageCredit)
            && pictures[0].asset !== pictures[1].asset) picturesByIndex.set(chosen, pictures);
      }
    }
    const chosen = [...allowed].flatMap(i => choices.has(i) ? [choices.get(i)] : members.has(i) ? [] : [i]);
    const view = project(row, chosen);
    if (displayImages.size) view.imagequeries = chosen.map(i => displayImages.get(i) || row.imagequeries[i]);
    if (groups.length) view.spellings = chosen.map(i => spellingByIndex.get(i) || row.spellings?.[i] || []);
    if (picturesByIndex.size) view.comparisonImages = chosen.map(i => picturesByIndex.get(i) || row.comparisonImages?.[i] || null);
    return view;
  }

  function preferGeneral(row){
    if(!row?.words||row.words.length<2)return row;
    const indices=row.words.map((_,i)=>i).sort((a,b)=>Number(namedAt(row,a))-Number(namedAt(row,b)));
    if(indices.every((i,j)=>i===j))return row;
    const result={...row};
    for(const key of ['words','meanings','meaningLevels','imagequeries','genres','namedSenses','spellings','comparisonImages'])if(Array.isArray(row[key]))result[key]=indices.map(i=>row[key][i]);
    return result;
  }
  function namedAt(row,i){
    const synonym = row.imagequeries?.[i]?.synonym;
    return row.namedSenses?.[i] ?? ((Boolean(synonym) && synonym.named !== false) || isNamedSense(row.words[i],row.meanings[i]));
  }
  function namedOnly(row){return !!row?.words?.length&&row.words.every((w,i)=>namedAt(row,i));}
  function compareGeneral(a,b){return Number(namedOnly(a))-Number(namedOnly(b));}
  function project(row,indices){
    return {...row,level:Math.min(...indices.map(i=>row.meaningLevels?.[i]||row.level||4)),words:indices.map(i=>row.words[i]),meanings:indices.map(i=>row.meanings[i]),
      meaningLevels:indices.map(i=>row.meaningLevels?.[i]||row.level||4),imagequeries:indices.map(i=>row.imagequeries[i]),
      ...(row.genres?{genres:indices.map(i=>row.genres[i])}:{}),...(row.namedSenses?{namedSenses:indices.map(i=>row.namedSenses[i])}:{}),
      ...(row.spellings?{spellings:indices.map(i=>row.spellings[i])}:{}),
      ...(row.comparisonImages?{comparisonImages:indices.map(i=>row.comparisonImages[i])}:{})};
  }
  // Optimal string alignment distance: one missing/extra/wrong kana or swapped pair.
  function distance(a,b){
    const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
    for(let i=0;i<=a.length;i++)d[i][0]=i;
    for(let j=0;j<=b.length;j++)d[0][j]=j;
    for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
    }
    return d[a.length][b.length];
  }
  function suggestions(input,rows,{tail='',used=new Set(),level=5,head=reading=>reading[0]}={}){
    if(input.length<2||input.length>30)return [];
    const kanaKey=s=>s.normalize('NFD').replace(/[\u3099\u309a]/g,'').replace(/[ぁぃぅぇぉゃゅょっゎ]/g,c=>({'ぁ':'あ','ぃ':'い','ぅ':'う','ぇ':'え','ぉ':'お','ゃ':'や','ゅ':'ゆ','ょ':'よ','っ':'つ','ゎ':'わ'}[c]));
    const rank=reading=>(kanaKey(input)===kanaKey(reading)?0:1)+(input[0]===reading[0]?0:0.5)+(input.length===reading.length?0:0.25);
    return rows.filter(r=>!used.has(r.reading)&&(!tail||head(r.reading)===tail)&&Math.abs(r.reading.length-input.length)<=1)
      .map(row=>({row,distance:distance(input,row.reading)})).filter(x=>x.distance===1)
      .sort((a,b)=>rank(a.row.reading)-rank(b.row.reading)||(a.row.level>level)-(b.row.level>level)||a.row.level-b.row.level||a.row.reading.localeCompare(b.row.reading,'ja'))
      .slice(0,3).map(x=>x.row);
  }
  root.ShiritoriVocabulary={categories,category,isNamedSense,namedAt,variantDecisions,collapseVariants,collapseDetailVariants,hasReviewedDetailExtension:reading=>Boolean(reviewedDetailGroup(reading) ||
    (typeof reading === 'string' && (groupsByReading.get(variantReading(reading)) || [])
      .some(group => group.detailOnly && group.reading === reading))),preferGeneral,namedOnly,compareGeneral,project:(row,indices)=>preferGeneral(project(row,indices)),distance,suggestions};
  if(typeof module!=='undefined')module.exports=root.ShiritoriVocabulary;
})(typeof window==='undefined'?globalThis:window);
