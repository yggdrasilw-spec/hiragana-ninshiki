const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vocab = require('../shiritori-vocabulary.js');
const base = path.join(process.env.SHIRITORI_DATA_ROOT || path.join(__dirname, '..'), 'data/shiritori-delivery');
const editorial = require('../shiritori-reviewed-spellings.js').filter(group => !group.detailOnly);
const editorialRows = new Map();
const read = file => JSON.parse(fs.readFileSync(path.join(base, file), 'utf8'));
const index = read('index.json');
const counts = {};
let hydrangea;
let bridge;
const examples = new Map();

for (const chunk of index.chunks) {
  for (const row of read(chunk.file)) {
    for (const decision of vocab.variantDecisions(row)) {
      const label = decision.reason || 'compatible';
      counts[label] = (counts[label] || 0) + 1;
    }
    if (editorial.some(group => group.reading === row.reading)) editorialRows.set(row.reading, row);
    if (row.reading === 'あじさい') hydrangea = row;
    if (row.reading === 'はし') bridge = row;
    if (['あき','あいす','あめ'].includes(row.reading)) examples.set(row.reading, row);
  }
}
const untouched = JSON.stringify(hydrangea);
const result = vocab.collapseVariants(hydrangea);
assert.deepEqual(result.words, ['紫陽花', 'あじさい']);
assert.deepEqual(result.spellings, [['アジサイ'], []]);
assert.equal(result.imagequeries[0].asset, 'assets/shiritori/common-word-49.png');
assert.deepEqual(result.comparisonImages[0].map(image => image.asset), [
  'assets/shiritori/common-word-49.png', 'assets/shiritori/general1219v-word-96935.png',
]);

assert.equal(hydrangea.imagequeries[1].asset, 'assets/shiritori/general1219v-word-96935.png');
assert.equal(JSON.stringify(hydrangea), untouched);
assert.deepEqual(vocab.project(result, [0]).spellings, [['アジサイ']]);
assert.strictEqual(vocab.collapseVariants(result), result);
const bridgeView = vocab.collapseVariants(bridge);
assert.deepEqual(bridgeView.words, ['箸', '橋', '端', '階']);
assert.deepEqual(bridgeView.spellings, [[], ['はし'], [], []]);
for (const [i, word] of bridgeView.words.entries()) {
  const source = bridge.words.indexOf(word);
  assert.equal(bridgeView.meanings[i], bridge.meanings[source]);
  assert.equal(bridgeView.meaningLevels[i], bridge.meaningLevels[source]);
  assert.equal(bridgeView.genres[i], bridge.genres[source]);
  assert.deepEqual(bridgeView.imagequeries[i], bridge.imagequeries[source]);
}
assert.deepEqual(vocab.collapseVariants(bridge, [0, 1]).words, ['箸', '橋']);
const autumn = vocab.collapseVariants(examples.get('あき'));
const season = autumn.words.indexOf('秋');
assert.deepEqual(autumn.spellings[season], ['あき']);
assert.equal(autumn.comparisonImages, undefined);
assert.equal(autumn.meaningLevels[season], 1);
assert.equal(autumn.imagequeries[season].asset, 'assets/shiritori/wave2-a-word-19.png');
assert.ok(autumn.words.includes('明き'));
assert.equal(autumn.meanings.filter(m => m === 'なつがおわってすずしくなるきせつ').length, 1);
const ice = vocab.collapseVariants(examples.get('あいす'));
assert.deepEqual(ice.words, ['アイス', 'Ice']);
assert.deepEqual(ice.genres, ['food', 'fiction']);
const rain = vocab.collapseVariants(examples.get('あめ'));
assert.deepEqual(rain.words, ['雨', '飴', '雨']);
assert.deepEqual(rain.genres, ['nature', 'food', 'entertainment']);
assert.equal(read('japan-places/index.json').coreSha256, index.sourceSha256);

const amplitudeReading = 'しんぷく';
const amplitudeChunk = index.readings.find(([reading]) => reading === amplitudeReading)[2];
const amplitude = read(index.chunks[amplitudeChunk].file).find(row => row.reading === amplitudeReading);
const amplitudeSenses = amplitude.imagequeries.flatMap((query, i) =>
  query.synonym?.id === 'dictionary:34117' ? [i] : []);
assert.equal(amplitudeSenses.length, 2);
const amplitudeAssets = [
  'assets/shiritori/science-vector-20261229-word-34117.png',
  'assets/shiritori/general1219x-word-42167.png',
];
assert.deepEqual(amplitudeSenses.map(i => amplitude.imagequeries[i].asset).sort(), [...amplitudeAssets].sort());
const imageAndCredit = query => ({asset: query.asset, credit: query.credit});
for (const [i, j] of [amplitudeSenses, [...amplitudeSenses].reverse()]) {
  const exact = vocab.collapseDetailVariants(amplitude, [i]);
  assert.deepEqual(imageAndCredit(exact.imagequeries[0]), imageAndCredit(amplitude.imagequeries[i]));
  assert.deepEqual(exact.comparisonImages[0].map(imageAndCredit),
    [amplitude.imagequeries[i], amplitude.imagequeries[j]].map(imageAndCredit));
}
assert.equal(vocab.collapseDetailVariants(amplitude, amplitudeSenses).words.length, 1);


assert.equal(counts.compatible + counts['reviewed-spelling'], 183);
assert.equal(counts['editorial-spelling'], editorial.length);
for (const group of editorial) {
  const raw = editorialRows.get(group.reading);
  const original = structuredClone(raw);
  const chosen = group.members.find(member => member.id === group.representativeId);
  const alternatives = group.members.filter(member => member !== chosen);
  const primaryAsset = group.members.filter(member => member.asset).sort((a,b)=>a.id-b.id)[0];
  const viewAsset = primaryAsset?.asset ?? null;
  const view = vocab.collapseVariants(raw);
  const i = view.words.findIndex((word,i)=>word===chosen.word && view.meanings[i]===chosen.meaning);
  assert.equal(view.meanings[i], chosen.meaning);
  assert.equal(view.imagequeries[i].asset, viewAsset);
  const pictures = group.comparisonIds?.map(id => group.members.find(member => member.id === id).asset)
    ?? [chosen.asset, ...alternatives.map(member => member.asset)];
  assert.deepEqual(view.comparisonImages?.[i]?.map(image => image.asset) || [], pictures);
  if (pictures.length) assert.deepEqual(vocab.project(view,[i]).comparisonImages,[view.comparisonImages[i]]);

  const expectedSpellings = alternatives.map(member => member.word).filter(word => word !== chosen.word);
  if (group.representativeId === 12747) {
    const additional = raw.words.findIndex((word, j) => word === '不断草'
      && raw.meanings[j] === '長い水分の多い白っぽい茎に大きな緑色の葉をつける。'
      && raw.imagequeries[j].synonym?.id === 'plant:12747');
    assert.ok(additional >= 0, '不断草 must be the already reviewed Swiss chard sense');
    assert.equal(raw.imagequeries.find(q => q.synonym?.id === 'plant:12747')?.synonym.id, 'plant:12747');
    expectedSpellings.unshift(raw.words[additional]);
  }
  assert.deepEqual(view.spellings[i], [...new Set(expectedSpellings)]);
  for (const member of group.members) {
    const index = raw.meanings.findIndex((meaning, j) => meaning === member.meaning && raw.words[j] === member.word
      && raw.imagequeries[j].asset === member.asset && raw.meaningLevels[j] === member.level);
    assert.equal(raw.imagequeries[index].asset, member.asset);
    const alone = vocab.collapseVariants(raw, [index]);
    assert.deepEqual(alone.words, [member.word]);
    assert.deepEqual(alone.meaningLevels, [member.level]);
    assert.deepEqual(alone.genres, [member.genre]);
    const retainsOwnAsset = group.representativeId === 12747;
    const expected = retainsOwnAsset ? raw.imagequeries[index] : primaryAsset?.asset
      ? {...raw.imagequeries[index],asset:primaryAsset.asset,mode:'asset',credit:group.members.filter(m=>m.asset)
          .sort((a,b)=>a.id-b.id)[0].credit ?? raw.imagequeries.find(q=>q.asset===primaryAsset.asset)?.credit}
      : raw.imagequeries[index];
    assert.deepEqual(alone.imagequeries, [expected]);
  }
  for (const member of alternatives) {
    assert.ok(!view.meanings.includes(member.meaning) || raw.meanings.filter(m => m === member.meaning).length > 1);
  }
  if (group.comparisonIds) {
    assert.equal(view.meanings.filter(meaning => meaning === chosen.meaning).length, 1, group.reading);
  }
  assert.deepEqual(raw, original);
  const exactMember = raw.words.findIndex((word,i)=>word===chosen.word && raw.meanings[i]===chosen.meaning);
  const staleCases = group.reviewBasis === 'same-reading-identical-definition' || group.reviewBasis === 'same-reading-reviewed-paraphrase'
    ? ['meaning','grade'] : group.displayOnly ? ['meaning','grade','source'] : ['meaning','grade'];
  for (const stale of staleCases) {
    const changed = structuredClone(raw);
    if (stale === 'meaning') changed.meanings[exactMember] += '改稿';
    if (stale === 'grade') changed.meaningLevels[exactMember] += 1;
    if (group.reviewBasis === 'same-reading-reviewed-paraphrase' && stale === 'meaning') {
      const changedSource = structuredClone(raw);
      changedSource.imagequeries[exactMember].source = { reviewStatus: 'changed-fixture' };
      assert.ok(!vocab.variantDecisions(changedSource).some(x => x.reason === 'editorial-spelling' && x.indices.includes(exactMember)), 'source status');
    }
    if (stale === 'source') changed.imagequeries[exactMember].source.jmdictIds = ['0000000'];
    assert.ok(!vocab.variantDecisions(changed).some(x => x.reason === 'editorial-spelling' && x.indices.includes(exactMember)), stale);
  }
}

// Adding or removing pictures must never split a source-confirmed spelling group.
const emptyBox = editorial.find(group => group.reading === 'あきばこ');
const emptyBoxRaw = editorialRows.get('あきばこ');
for (const pictureIds of [[], [96918], [92347], [92347, 96918]]) {
  const raw = structuredClone(emptyBoxRaw);
  const memberIndex = new Map(emptyBox.members.map(member => [
    member.id,raw.words.findIndex((word,i)=>word===member.word && raw.meanings[i]===member.meaning),
  ]));
  for (const [id,index] of memberIndex) {
    const assigned = pictureIds.includes(id);
    raw.imagequeries[index] = {...raw.imagequeries[index],asset:assigned ? 'assets/shiritori/fixture-'+id+'.png' : null,
      mode:assigned?'asset':'none',credit:assigned?'AI生成イラスト':null};
  }
  for (const current of [raw,vocab.project(raw,raw.words.map((_,i)=>i).reverse())]) {
    const original = structuredClone(current);
    const view = vocab.collapseVariants(current);
    const definition = emptyBox.members[0].meaning;
    assert.equal(view.meanings.filter(m=>m===definition).length,1);
    const i = view.meanings.indexOf(definition);
    const expectedAsset = pictureIds.length ? 'assets/shiritori/fixture-'+Math.min(...pictureIds)+'.png' : null;
    assert.equal(view.imagequeries[i].asset,expectedAsset);
    assert.deepEqual(view.meaningLevels.slice(i,i+1),[emptyBox.members.find(m=>m.word===view.words[i]).level]);
    assert.deepEqual(view.genres.slice(i,i+1),[emptyBox.members.find(m=>m.word===view.words[i]).genre]);
    assert.deepEqual(view.meanings.filter(m=>m!==definition),current.meanings.filter(m=>m!==definition));
    assert.deepEqual(view.comparisonImages?.[i]||[],[]);
    assert.deepEqual(current,original);
  }
}
// Same-reading, identical-definition reviews stay integrated without images and
// always display the lowest-ID configured image, regardless of row order.
const reviewedMulti = editorial.find(group => group.reviewBasis === 'same-reading-identical-definition'
  && group.members.filter(member => member.asset).length > 1);
assert.ok(reviewedMulti);
const reviewedMultiRaw = editorialRows.get(reviewedMulti.reading);
for (const pictureIds of [[], [Math.max(...reviewedMulti.members.filter(m=>m.asset).map(m=>m.id))],
  reviewedMulti.members.filter(m=>m.asset).map(m=>m.id)]) {
  const raw = structuredClone(reviewedMultiRaw);
  const memberIndices = new Map(reviewedMulti.members.map(member => [member.id,
    raw.words.findIndex((word,i)=>word===member.word && raw.meanings[i]===member.meaning)]));
  for (const [id,index] of memberIndices) {
    const member=reviewedMulti.members.find(m=>m.id===id), assigned=pictureIds.includes(id);
    raw.imagequeries[index]={...raw.imagequeries[index],asset:assigned?'assets/shiritori/fixture-'+id+'.png':null,
      mode:assigned?'asset':'none',credit:assigned?'fixture-credit':null};
  }
  for (const current of [raw,vocab.project(raw,raw.words.map((_,i)=>i).reverse())]) {
    const original=structuredClone(current), view=vocab.collapseVariants(current);
    const target=reviewedMulti.members[0].meaning;
    assert.equal(view.meanings.filter(m=>m===target).length,1,reviewedMulti.reading);
    const i=view.meanings.indexOf(target);
    const expectedId=pictureIds.length?Math.min(...pictureIds):null;
    assert.equal(view.imagequeries[i].asset,expectedId===null?null:'assets/shiritori/fixture-'+expectedId+'.png');
    assert.deepEqual(view.comparisonImages?.[i]||[],[]);
    const chosen=reviewedMulti.members.find(m=>m.word===view.words[i]&&m.meaning===view.meanings[i]);
    assert.equal(view.meaningLevels[i],chosen.level);assert.equal(view.genres[i],chosen.genre);
    assert.deepEqual(current,original);
  }
}

const riverRaw = editorialRows.get('かわ');
const river = vocab.collapseVariants(riverRaw);
assert.deepEqual(river.words, ['川', '皮', '革']);
assert.deepEqual(river.spellings[0], ['河']);
assert.deepEqual(river.meaningLevels, [1, 1, 3]);
assert.deepEqual(river.spellings[2], ['かわ']);
assert.ok(riverRaw.words.includes('かわ'));

const soySauceRaw = editorialRows.get('しょうゆ');
const soySauce = vocab.collapseVariants(soySauceRaw);
assert.deepEqual(soySauce.words, ['醤油']);
assert.deepEqual(soySauce.spellings[0], ['しょうゆ', 'しょう油', '正油', '醬油']);
assert.equal(soySauceRaw.imagequeries.filter(query => query.asset).length, 3);
assert.equal(soySauceRaw.imagequeries.filter(query => !query.asset).length, 2);
assert.equal(soySauce.comparisonImages[0].length, 2);

const children = vocab.collapseVariants(editorialRows.get('こども'));
assert.equal(children.words.filter(word => word === '子ども').length, 2);
const young = children.meanings.findIndex(meaning => meaning.includes('なっていない'));
const family = children.meanings.findIndex(meaning => meaning.includes('おとなに なっても'));
assert.deepEqual(children.spellings[young], ['子供']);
assert.deepEqual(children.spellings[family], []);
for (const word of ['こども', '子共', '小供']) {
  assert.ok(children.words.includes(word), 'Mixed definition remains independent: ' + word);
}

const slide = editorialRows.get('すべりだい');
const slides = vocab.collapseVariants(slide);
assert.deepEqual(slides.words, ['すべり台', '滑り台']);
assert.deepEqual(slides.meaningLevels, [1, 4]);
assert.equal(slides.imagequeries[1].asset, 'assets/shiritori/general1217b-word-124417.png');
assert.equal(slides.comparisonImages[1], null);

for (const [reading, memberCount, assetCount, pictured] of [
  ['ささ',5,4,2], ['かみひこうき',4,4,2], ['てぶくろ',3,1,0],
]) {
  const raw = editorialRows.get(reading);
  const group = editorial.find(g => g.reading === reading && g.comparisonIds);
  const decision = vocab.variantDecisions(raw).find(g => g.reason === 'editorial-spelling');
  assert.equal(decision.indices.length, memberCount);
  assert.equal(decision.indices.filter(i => raw.imagequeries[i].asset).length, assetCount);
  assert.equal(decision.comparisonIndices.length, pictured);
}

// Identical semantic keys cannot identify distinct source rows by their pictures.
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../shiritori-vocabulary.js'), 'utf8');
const toyReview = structuredClone(editorial.find(g => g.reading === 'すべりだい'));
const slideRaw = structuredClone(slide);
const originalAlt = slideRaw.words.findIndex((word, i) =>
  word === toyReview.members[1].word && slideRaw.meanings[i] === toyReview.members[1].meaning);
slideRaw.words[originalAlt] = toyReview.members[0].word;
toyReview.members[1].word = toyReview.members[0].word;
const context = vm.createContext({ShiritoriReviewedSpellingGroups:[toyReview]});
vm.runInContext(source, context);
const duplicate = context.ShiritoriVocabulary.collapseVariants(slideRaw);
assert.deepEqual(Array.from(duplicate.words), ['すべり台', 'すべり台', '滑り台']);
assert.equal(duplicate.comparisonImages, undefined);
assert.equal(vocab.collapseVariants(slideRaw).words.length, 3);

const tops = vocab.collapseVariants(editorialRows.get('こま'));
assert.ok(tops.words.includes('駒') && tops.meanings.some(m => m.includes('彗星')));
const giraffes = vocab.collapseVariants(editorialRows.get('きりん'));
assert.ok(giraffes.meanings.some(m => m.includes('中国の伝説')));
const frogs = editorialRows.get('かえる');
const animalFrog = frogs.words.indexOf('蛙');
assert.deepEqual([frogs.meaningLevels[animalFrog], frogs.genres[animalFrog]], [4, 'animal']);
assert.ok(vocab.collapseVariants(frogs).words.includes('帰る'));
const cicadas = vocab.collapseVariants(editorialRows.get('せみ'));
assert.ok(cicadas.meanings.some(m => m.includes('滑車')));
const elephants = vocab.collapseVariants(editorialRows.get('ぞう'));
assert.ok(['像', '増', '蔵'].every(word => elephants.words.includes(word)));




const normal = {
  reading: 'らっこ',
  words: ['海獺', 'ラッコ', 'らっこ'],
  meanings: ['水に浮かんで貝などを食べる海の動物。', '水に浮かんで貝などを食べる海の動物。', '別の説明として残す。'],
  meaningLevels: [3, 3, 4],
  genres: ['animal', 'animal', 'other'],
  imagequeries: [
    {asset: null, mode: 'fallback'},
    {asset: 'assets/shiritori/example.png', mode: 'asset', credit: 'AI生成イラスト'},
    {asset: null, mode: 'fallback'},
  ],
};
assert.deepEqual(vocab.collapseVariants(normal).words, ['ラッコ', 'らっこ']);
assert.deepEqual(vocab.collapseVariants(normal).spellings, [['海獺'], []]);

for (const [reason, change] of [
  ['grade-conflict', r => { r.meaningLevels[1] = 2; }],
  ['image-conflict', r => { r.imagequeries[0].asset = 'assets/shiritori/another.png'; }],
  ['source-conflict', r => { r.imagequeries[0].source = {url: 'https://example.org/source'}; }],
  ['provisional-source', r => { r.imagequeries[0].source = {reviewStatus: 'source-checked-provisional'}; }],
  ['category-or-named-sense', r => { r.genres[1] = 'plant'; }],
  ['ambiguous-explanation', r => { r.meanings[0] = r.meanings[1] = '動物。'; }],
  ['duplicate-or-non-kana-record', r => { r.words[0] = r.words[1]; }],
]) {
  const fixture = structuredClone(normal);
  change(fixture);
  assert.equal(vocab.variantDecisions(fixture)[0].reason, reason);
  assert.strictEqual(vocab.collapseVariants(fixture), fixture);
}
console.log(JSON.stringify({passed: true, groups: counts}));
