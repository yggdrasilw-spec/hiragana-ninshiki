/* Editorial approvals for a representative image. Dictionary assignments remain independent. */
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const LEDGER = 'data/shiritori-representative-images.json';
const FIELDS = ['reading', 'word', 'meaning'];
const key = row => JSON.stringify(FIELDS.map(field => row[field]));
const sha = text => createHash('sha256').update(text).digest('hex');
const senseHash = row => sha(key(row));
const hex = (text, length) => typeof text === 'string' && new RegExp('^[a-f0-9]{' + length + '}$').test(text);
const https = value => {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }
  catch { return false; }
};

function readDictionaryRows(csv) {
  const [header, ...lines] = csv.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
  if (!header.startsWith('reading,word,meaning,')) throw Error('Unexpected dictionary schema');
  return lines.map((line, index) => {
    const [reading, word, meaning, , level, , asset, mode] = line.split(',').map(field => field.trim());
    return { id: index + 1, reading, word, meaning, level: Number(level), asset: asset || '', mode };
  });
}

function singleRuntimeIndex(rows) {
  const result = new Map();
  for (const row of rows) row.words.forEach((word, index) => {
    const k = key({ reading: row.reading, word, meaning: row.meanings[index] });
    result.set(k, result.has(k) ? null : { row, index, query: row.imagequeries[index] });
  });
  return result;
}

function displayGroups(text) {
  const body = text.split(/const reviewedSpellingGroups\s*=\s*/)[1];
  if (!body) throw Error('Reviewed spelling ledger missing');
  return JSON.parse(body.slice(0, body.search(/;\r?\n/)));
}

function registerPlans({ ledger, dictionary, groups, rows, alternateKeys = new Set(), paintingKeys = new Set(), manifestAsset }) {
  if (ledger.version !== 1 || !Array.isArray(ledger.approvals)) throw Error('Invalid representative image schema');
  if (!ledger.approvals.length) return [];
  const byRepresentative = new Map(groups.map(group => [group.representativeId, group]));
  const runtime = singleRuntimeIndex(rows);
  const usedIds = new Set(), usedAssets = new Set(), plans = [];
  for (const approval of ledger.approvals) {
    const { representativeId, members, review, picture, caption = '' } = approval;
    const fail = reason => { throw Error('Representative ' + representativeId + ': ' + reason); };
    const group = byRepresentative.get(representativeId);
    if (!group?.displayOnly || group.reviewBasis !== 'same-reading-identical-definition') fail('requires a reviewed exact-equivalence display group');
    if (!review || !hex(review.baseCommit, 40) || !https(review.sourceUrl) ||
        !['original', 'verified-license'].includes(review.rights) ||
        typeof review.rationale !== 'string' || !review.rationale.trim() ||
        (review.rights === 'verified-license' && !https(review.licenseUrl))) fail('missing explicit content or rights approval');
    if (typeof caption !== 'string' || caption.length > 120 || /[\u0000-\u001F]/.test(caption)) fail('invalid caption');
    if (!Array.isArray(members) || members.length < 2 || !members.some(member => member.id === representativeId)) fail('members must include representative and at least one spelling');
    const representative = dictionary[representativeId - 1];
    if (!representative || !representative.meaning || group.reading !== representative.reading) fail('missing representative');
    for (const equivalent of dictionary) {
      if (equivalent.id === representativeId || equivalent.reading !== representative.reading || equivalent.meaning !== representative.meaning) continue;
      if (equivalent.asset || alternateKeys.has(key(equivalent))) fail('equivalent already has a primary or alternate image');
    }
    if (!picture || typeof picture !== 'object' || !['planned', 'ready'].includes(picture.state)) fail('invalid picture state');
    const isPainting = review.artwork !== undefined || members.some(member => dictionary[member.id - 1] && paintingKeys.has(key(dictionary[member.id - 1])));
    const artwork = review.artwork;
    if (isPainting && (picture.state !== 'ready' || review.rights !== 'verified-license' ||
        artwork?.sourceType !== 'official-work-image' || artwork.publicDomain !== true ||
        ![artwork.title, artwork.artist, artwork.holdingInstitution].every(value => typeof value === 'string' && value.trim()))) {
      fail('painting requires the licensed original work image');
    }
    const mapped = [];
    for (const member of members) {
      const original = dictionary[member.id - 1];
      const recorded = group.members.find(item => item.id === member.id);
      const located = original && runtime.get(key(original));
      if (!original || !recorded || !located || usedIds.has(member.id) ||
          original.meaning !== representative.meaning || original.reading !== group.reading ||
          recorded.word !== original.word || recorded.meaning !== original.meaning ||
          recorded.level !== located.row.meaningLevels[located.index] ||
          recorded.genre !== located.row.genres[located.index] ||
          member.dictionaryLevel !== original.level || member.runtimeLevel !== recorded.level ||
          member.senseSha256 !== senseHash(original)) fail('stale, ambiguous or overlapping meaning');
      if ((!isPainting && located.row.namedSenses?.[located.index]) || (located.query.source?.reviewStatus || '').endsWith('provisional')) fail('named or provisional meaning');
      if (original.mode === 'none' && member.reviewedPreviouslyUnillustrated !== true) fail('prior image policy requires explicit editorial review');
      if (alternateKeys.has(key(original)) || (member.id !== representativeId && (original.asset || located.query.asset))) fail('existing primary or alternate image');
      if (member.id === representativeId && original.asset && (picture.state !== 'ready' || picture.asset !== original.asset)) fail('representative already has a different image');
      usedIds.add(member.id);
      mapped.push(located);
    }
    if (picture.state === 'planned') {
      if (picture.asset || picture.sha256) fail('planned picture cannot supply an asset');
      plans.push({ representativeId, action: 'generate-representative', memberIds: members.map(member => member.id) });
      continue;
    }
    if (!/^assets\/shiritori\/[a-z0-9][a-z0-9._-]*\.(png|webp|jpg|jpeg)$/i.test(picture.asset || '') ||
        !hex(picture.sha256, 64) || usedAssets.has(picture.asset)) fail('invalid or reused picture');
    const stored = manifestAsset(picture.asset);
    if (!stored || stored.sha256 !== picture.sha256 || key(stored) !== key(representative) ||
        stored.status !== 'reviewed' || !stored.review || !stored.credit) fail('image provenance does not match the representative');
    if (isPainting && (stored.sourceType !== 'public-domain-artwork' || stored.sourceUrl !== review.sourceUrl ||
        stored.licenseUrl !== review.licenseUrl)) fail('painting provenance does not match the approved official source');
    usedAssets.add(picture.asset);
    const credit = isPainting ? [artwork.title, artwork.artist, artwork.holdingInstitution, stored.credit].join(' · ') : stored.credit;
    const payload = { asset: picture.asset, credit, caption, representativeId,
      sourceUrl: review.sourceUrl, licenseUrl: review.licenseUrl };
    if (mapped.length) plans.push({ representativeId, action: 'display-representative', memberIds: members.map(member => member.id), payload, mapped });
  }
  // A broken later approval must never leave a partially populated dictionary.
  for (const plan of plans) {
    for (const match of plan.mapped || []) {
      if (!match.query.asset) match.query.representativePicture = plan.payload;
    }
  }
  return plans.map(({ mapped, payload, ...plan }) => plan);
}

function apply(root, csv, rows, ledgerRoot = root) {
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  const file = path.join(ledgerRoot, LEDGER);
  if (!fs.existsSync(file)) return [];
  const ledger = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  if (ledger.version === 1 && Array.isArray(ledger.approvals) && ledger.approvals.length === 0) return [];
  const groups = displayGroups(read('shiritori-reviewed-spellings.js'));
  const comparisons = read('shiritori-image-comparisons.js').split(/const imageComparisons\s*=\s*/)[1];
  const alternate = JSON.parse(comparisons.slice(0, comparisons.search(/;\r?\n/)));
  const alternateKeys = new Set(alternate.filter(row => row.alternate).map(key));
  let assets, inventory;
  const manifestAsset = asset => {
    if (!assets) {
      const manifest = JSON.parse(read('assets/shiritori/manifest.json'));
      assets = new Map();
      inventory = new Map(JSON.parse(read('data/image-coverage/r2-assets.json')).entries.map(item => [item.key,item]));
      for (const shard of manifest.shards.assets) {
        for (const [name, row] of Object.entries(JSON.parse(read('assets/shiritori/' + shard)))) {
          assets.set('assets/shiritori/' + name, row);
        }
      }
    }
    const record = assets.get(asset);
    if (!record) return null;
    const mirror = inventory.get(asset);
    const local = path.join(root,asset);
    if (mirror?.bucket === 'shiritori-images' && mirror.sha256 === record.sha256 ||
        fs.existsSync(local) && sha(fs.readFileSync(local)) === record.sha256) return record;
    return null;
  };
  const paintingKeys = new Set();
  for (const name of ['2026-10-28-art-history.final-review.json', '2026-10-28-art-history-completion.review.json', '2026-10-28-art-history-supplement.review.json']) {
    const relative = 'data/dictionary-imports/' + name;
    if (!fs.existsSync(path.join(root,relative))) continue;
    for (const entry of JSON.parse(read(relative))) if (entry.category === '絵画作品') paintingKeys.add(key(entry));
  }
  return registerPlans({ ledger, dictionary: readDictionaryRows(csv), groups, rows, alternateKeys, paintingKeys, manifestAsset });
}
module.exports = { apply, displayGroups, key, readDictionaryRows, registerPlans, senseHash, singleRuntimeIndex };
