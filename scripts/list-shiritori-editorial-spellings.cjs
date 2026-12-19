/* List editorial review candidates without modifying any dictionary records. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const vocabulary = require(path.join(root, 'shiritori-vocabulary.js'));
const delivery = path.join(root, 'data/shiritori-delivery');
const read = file => JSON.parse(fs.readFileSync(path.join(delivery, file), 'utf8'));
const normalize = text => text.normalize('NFKC').replace(/\s/g, '')
  .replace(/[ァ-ヶ]/g, char => String.fromCharCode(char.charCodeAt(0) - 96));

function bigrams(meaning) {
  const text = meaning.normalize('NFC').replace(/[\s、。「」]/g, '');
  return new Set(Array.from({length: Math.max(0, text.length - 1)}, (_, i) => text.slice(i, i + 2)));
}

function similarity(a, b) {
  const left = bigrams(a);
  const right = bigrams(b);
  const shared = [...left].filter(gram => right.has(gram)).length;
  return Math.round(200 * shared / ((left.size + right.size) || 1));
}

function reason(row, i, j) {
  if (row.meaningLevels[i] !== row.meaningLevels[j]) return 'grade';
  if (row.genres[i] !== row.genres[j] || [i, j].some(k => vocabulary.namedAt(row, k))) return 'category';
  if ([i, j].some(k => row.imagequeries[k].source?.reviewStatus?.endsWith('provisional'))) return 'provisional';
  return 'reviewable';
}

const counts = {};
const pairs = [];
const held = [];
for (const chunk of read('index.json').chunks) {
  for (const row of read(chunk.file)) {
    const reading = normalize(row.reading);
    if (!/^[ぁ-ゖー]+$/.test(reading)) continue;
    const grouped = new Set(vocabulary.variantDecisions(row)
      .filter(decision => decision.representative !== undefined).flatMap(decision => decision.indices));
    for (let i = 0; i < row.words.length; i++) {
      for (let j = i + 1; j < row.words.length; j++) {
        const words = [row.words[i], row.words[j]];
        const level = [row.meaningLevels[i], row.meaningLevels[j]];
        const q = [row.imagequeries[i], row.imagequeries[j]];
        if (grouped.has(i) || grouped.has(j) || words[0] === words[1] || Math.min(...level) > 2
            || !words.some(word => normalize(word) === reading)
            || !q.every(image => image.asset) || q[0].asset === q[1].asset) continue;
        const disposition = reason(row, i, j);
        counts[disposition] = (counts[disposition] || 0) + 1;
        const m = [row.meanings[i], row.meanings[j]];
        const pair = {reading: row.reading, words, m, level, genre: row.genres[i], q, score: similarity(...m)};
        if (disposition === 'reviewable') pairs.push(pair);
        else held.push({...pair, reason: disposition});
      }
    }
  }
}
pairs.sort((a, b) => a.level[0] - b.level[0] || b.score - a.score || a.reading.localeCompare(b.reading, 'ja'));
process.stdout.write(JSON.stringify({counts, pairs, held}, null, 2));
