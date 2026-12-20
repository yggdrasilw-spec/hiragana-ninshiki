const assert = require('node:assert/strict');
const path = require('node:path');
const vocabulary = require('../shiritori-vocabulary.js');
const registry = require('../shiritori-reviewed-spellings.js');
const delivery = path.join(__dirname, '..', 'data', 'shiritori-delivery');
const index = require(path.join(delivery, 'index.json'));

function rowFor(reading) {
  const entry = index.readings.find(([value]) => value === reading);
  return require(path.join(delivery, index.chunks[entry[2]].file)).find(row => row.reading === reading);
}
const reading = 'めざましどけい';
const representativeId = 92346;
const addedId = 6491;
const group = registry.find(group => group.representativeId === representativeId);
const extension = group.reviewedDetailExtension;
const row = rowFor(reading);
const unchanged = structuredClone(row);
const representative = group.members.find(member => member.id === representativeId);
const added = extension.members.find(member => member.id === addedId);
assert.equal(group.reading, reading);
assert.deepEqual(group.members.map(member => member.id), [92346, 96446]);
const extensions = registry.filter(group => group.reviewedDetailExtension);
assert.equal(new Set(extensions.map(group => group.reading)).size, extensions.length);
const memberIds = new Set(registry.flatMap(group => group.members.map(member => member.id)));
const addedIds = new Set();
for (const entry of extensions) {
  const {members, sources, basis} = entry.reviewedDetailExtension;
  const additions = members.filter(member => !entry.members.some(original => original.id === member.id));
  assert.equal(additions.length, 1, entry.reading);
  const [addition] = additions;
  assert(!memberIds.has(addition.id) && !addedIds.has(addition.id), entry.reading);
  addedIds.add(addition.id);
  assert(sources.length && basis, entry.reading);

  const data = rowFor(entry.reading);
  const normal = vocabulary.collapseVariants(data);
  const detail = vocabulary.collapseDetailVariants(data);
  const original = members.find(member => member.id === entry.representativeId);
  const match = view => view.words.findIndex((word, i) => word === original.word && view.meanings[i] === original.meaning);
  const normalIndex = match(normal);
  const detailIndex = match(detail);
  assert(normalIndex >= 0 && detailIndex >= 0, entry.reading);
  assert(normal.words.includes(addition.word), entry.reading);
  assert.deepEqual(detail.spellings[detailIndex], [...normal.spellings[normalIndex], addition.word], entry.reading);
  assert.equal(detail.meaningLevels[detailIndex], original.level, entry.reading);
  assert.equal(detail.genres[detailIndex], original.genre, entry.reading);
  assert.deepEqual(detail.imagequeries[detailIndex].source, original.image.source, entry.reading);
  const orderedImages = members.filter(member => member.image.asset).sort((a,b) => a.id-b.id).map(member => member.image);
  assert.equal(orderedImages.length, 2, entry.reading);
  assert.equal(detail.imagequeries[detailIndex].asset, orderedImages[0].asset, entry.reading);
  assert.deepEqual(detail.comparisonImages[detailIndex], orderedImages, entry.reading);
}
assert.equal(registry.some(group => group.members.some(member => member.id === addedId)), false);
assert.ok(extension.sources.length && extension.basis);
assert.equal(vocabulary.hasReviewedDetailExtension(reading), true);

const oldImage = 'assets/shiritori/general1218o-word-92346.png';
const newImage = 'assets/shiritori/wave3-word-6520.png';
const pictureMembers = extension.members.filter(member => member.image.asset).sort((a, b) => a.id - b.id);
assert.deepEqual(pictureMembers.map(member => [member.id, member.image.asset]),
  [[addedId, newImage], [representativeId, oldImage]]);
const candidateAt = row.words.indexOf(added.word);
const representativeAt = row.words.indexOf(representative.word);
const kanaAt = row.words.indexOf(reading);
let gameCases = 0;
for (const level of [1, 2, 3, 4, 5]) {
  const eligible = row.words.flatMap((_, i) => row.meaningLevels[i] <= level ? [i] : []);
  const detail = vocabulary.collapseDetailVariants(row, eligible);
  assert.deepEqual(detail.words, [representative.word]);
  assert.deepEqual(detail.meanings, [representative.meaning]);
  assert.deepEqual(detail.meaningLevels, [1]);
  assert.deepEqual(detail.genres, ['daily']);
  assert.deepEqual(detail.imagequeries[0].source, row.imagequeries[representativeAt].source);
  assert.equal(detail.imagequeries[0].asset, newImage);
  assert.deepEqual(detail.comparisonImages[0].map(image => image.asset), [newImage, oldImage]);
  assert.deepEqual(detail.spellings, [[reading, added.word]]);

  for (const genres of [[], ['other'], ['daily'], ['daily', 'other']]) {
    const selected = eligible.filter(i => genres.includes(row.genres[i]));
    const game = vocabulary.collapseVariants(row, selected);
    const expected = [
      ...(genres.includes('other') ? [candidateAt] : []),
      ...(genres.includes('daily') ? [representativeAt] : []),
    ];
    assert.deepEqual(game.words, expected.map(i => row.words[i]));
    assert.deepEqual(game.meanings, expected.map(i => row.meanings[i]));
    assert.deepEqual(game.meaningLevels, expected.map(i => row.meaningLevels[i]));
    assert.deepEqual(game.genres, expected.map(i => row.genres[i]));
    assert.deepEqual(game.imagequeries, expected.map(i => row.imagequeries[i]));
    if (genres.length < 2) assert.deepEqual(vocabulary.collapseDetailVariants(row, selected), game);
    gameCases++;
  }
}
assert.deepEqual(vocabulary.variantDecisions(row).filter(group => group.representative !== undefined).map(group => group.indices),
  [[representativeAt, kanaAt]]);
let staleCases = 0;
for (const i of [candidateAt, representativeAt, kanaAt]) {
  for (const mutate of [
    copy => { copy.words[i] += '改稿'; },
    copy => { copy.meanings[i] += '改稿'; },
    copy => { copy.meaningLevels[i] = 5; },
    copy => { copy.genres[i] = 'school'; },
    copy => { copy.imagequeries[i].asset = 'changed-image.png'; },
    copy => { copy.imagequeries[i].source = {reviewStatus: 'changed-source'}; },
  ]) {
    const stale = structuredClone(row);
    mutate(stale);
    assert.deepEqual(vocabulary.collapseDetailVariants(stale), vocabulary.collapseVariants(stale));
    staleCases++;
  }
}
const homophones = rowFor('こま');
assert.deepEqual(vocabulary.collapseDetailVariants(homophones), vocabulary.collapseVariants(homophones));
assert.deepEqual(row, unchanged);
console.log(JSON.stringify({reading, representativeId, addedId, gameCases, detailLevels: 5, staleCases}));
