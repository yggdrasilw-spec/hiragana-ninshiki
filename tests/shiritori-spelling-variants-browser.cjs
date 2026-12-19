const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const root = path.resolve(process.env.SHIRITORI_ROOT || path.join(__dirname, '..'));
const production = process.env.SHIRITORI_SITE;
const worker = 'https://shiritori-images.yggdrasil-learning.workers.dev/';
const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript',
  '.mjs':'text/javascript', '.json':'application/json', '.css':'text/css', '.csv':'text/csv'};
const server = http.createServer((req, res) => {
  const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

async function checkComparison(page, origin, mobile) {
  await page.emulateMedia({reducedMotion: mobile ? 'reduce' : 'no-preference'});
  const primary = 'wave2-f-word-5354.png';
  const alternate = 'general1218h-word-81807.png';
  let requests = 0;
  await page.route('**/' + alternate, async route => {
    requests++;
    if (requests === 1) return route.fulfill({status:503,headers:{'cache-control':'no-store'},body:''});
    return route.continue();
  });
  await page.goto(origin + '/shiritori.html');
  await page.waitForFunction(() => ST.wlLoaded);
  if (await page.locator('#noticeStart').isVisible()) await page.locator('#noticeStart').click();
  await page.evaluate(async () => {
    document.getElementById('titleScreen')?.remove();
    showPage('game');
    ST.voice = false;
    ST.level = 1;
    switchIn('kbd');
    syncInput('みず');
    window.comparisonAnimations = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, timing) {
      if (this.classList.contains('img-frame')) window.comparisonAnimations.push(timing.duration);
      return animate.call(this, frames, timing);
    };
    await showDetail('みずたまり', await dictionary.reading('みずたまり'));
  });
  if (mobile) await page.locator('#mobTabRight').click();
  const gameState = () => page.evaluate(() => [ST.currentInput, ST.tail, ST.history.length, [...ST.used]]);
  const before = await gameState();
  const box = page.locator('#detImgBox');
  const button = box.getByRole('button', {name:'べつの え'});
  const activate = button => mobile ? button.tap() : button.press('Enter');
  const waitPicture = name => page.waitForFunction(file => {
    const box = document.getElementById('detImgBox');
    const images = box.querySelectorAll('.img-main');
    return images.length === 1 && images[0].src.endsWith(file)
      && images[0].complete && images[0].naturalWidth === 256;
  }, name);
  await waitPicture(primary);
  await button.waitFor();
  assert.equal(requests, 0, 'Alternate picture is requested only after interaction');
  const initialBox = await box.boundingBox();
  await activate(button);
  await box.getByRole('status').filter({hasText:'べつの えを よみこめませんでした'}).waitFor();
  await waitPicture(primary);
  assert.deepEqual(await box.boundingBox(), initialBox);
  assert.equal(requests, 1);

  await activate(button);
  await waitPicture(alternate);
  const back = box.getByRole('button', {name:'もとの え'});
  await back.waitFor();
  assert.deepEqual(await box.boundingBox(), initialBox);
  if (!mobile) assert.equal(await back.evaluate(el => el === document.activeElement), true);
  const report = await page.evaluate(() => {
    let report;
    const original = ShiritoriFeedback.open;
    try {
      ShiritoriFeedback.open = input => { report = input; };
      document.getElementById('detReport').click();
      return report;
    } finally {
      ShiritoriFeedback.open = original;
    }
  });
  assert.equal(report.word, 'みずたまり');
  assert.ok(report.imageUrl.endsWith(alternate));
  if (process.env.SHIRITORI_SCREENSHOT_DIR) {
    await page.screenshot({path:path.join(process.env.SHIRITORI_SCREENSHOT_DIR, 'comparison-'+(mobile?'mobile':'desktop')+'.png')});
  }
  await activate(back);
  await waitPicture(primary);
  assert.deepEqual(await box.boundingBox(), initialBox);
  assert.deepEqual(await gameState(), before);
  assert.deepEqual(await page.evaluate(() => window.comparisonAnimations), mobile ? [] : [160,160,160,160]);

  await page.evaluate(async () => { await showDetail('あき', await dictionary.reading('あき')); });
  await waitPicture('wave2-a-word-19.png');
  assert.equal(await box.getByRole('button').count(), 0);
  await checkSameDescription(page, mobile, waitPicture);
}

async function checkSameDescription(page, mobile, waitPicture) {
  const box = page.locator('#detImgBox');
  const activate = button => mobile ? button.tap() : button.press('Enter');
  const groups = require('../shiritori-reviewed-spellings.js').filter(g => g.comparisonIds);
  for (const group of groups) {
    const initial = group.members.find(m => m.id === group.representativeId);
    const alternate = group.members.find(m => m.id === group.comparisonIds[1]);
    const view = await page.evaluate(async ({reading, meaning, level, genre}) => {
      ST.level = level;
      const raw = await dictionary.reading(reading);
      const matching = rowForLevel(raw).meanings.filter(m => m === meaning);
      const pool = poolEntry(raw, level, [genre]);
      await showDetail(reading, raw);
      return {details:matching.length, pool:pool?.meanings.filter(m => m === meaning).length,
        position:detailView.words.findIndex((_, i) => detailView.meanings[i] === meaning)};
    }, {...initial, reading:group.reading});
    assert.equal(view.details, 1, group.reading);
    assert.equal(view.pool, 1, group.reading);
    assert.ok(view.position >= 0, group.reading);
    for (let i = 0; i < view.position; i++) await page.locator('#detNext').click();
    await waitPicture(initial.asset);
    if (alternate) {
      await activate(box.getByRole('button', {name:'べつの え'}));
      await waitPicture(alternate.asset);
      await activate(box.getByRole('button', {name:'もとの え'}));
      await waitPicture(initial.asset);
    } else {
      assert.equal(await box.getByRole('button', {name:'べつの え'}).count(), 0);
    }
    if (group.reading === 'すべりだい') assert.equal(await page.locator('#detNext').count(), 0);
  }

  const shipAsset = 'assets/shiritori/general1217b-word-124417.png';
  const ship = await page.evaluate(async asset => {
    const reading = 'すべりだい';
    const raw = await dictionary.reading(reading);
    const i = raw.imagequeries.findIndex(q => q.asset === asset);
    const genre = raw.genres[i];
    const eligible = [1, 3, 4].map(level => poolEntry(raw, level, [genre])?.imagequeries.some(q => q.asset === asset) || false);
    ST.level = 4;
    await showDetail(reading, raw);
    return {eligible, level:raw.meaningLevels[i], count:detailView.words.length};
  }, shipAsset);
  assert.deepEqual(ship, {eligible:[false,false,true],level:4,count:2});
  await page.locator('#detNext').click();
  await waitPicture(shipAsset);
  assert.match(await page.locator('.det-summary').innerText(), /船を造った場所/);
  assert.equal(await box.getByRole('button', {name:'べつの え'}).count(), 0);
}

async function check(page, origin, mobile) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = route.request().url();
    return url.startsWith(origin + '/') || url.startsWith(worker)
      ? route.continue() : route.fulfill({contentType: 'application/json', body: '{}'});
  });
  await page.goto(origin + '/shiritori.html');
  await page.waitForFunction(() => ST.wlLoaded);
  if (await page.locator('#noticeStart').isVisible()) await page.locator('#noticeStart').click();
  await page.evaluate(() => {
    document.getElementById('titleScreen')?.remove();
    showPage('game');
    ST.level = 1;
    ST.voice = false;
    ST.skipLinkAnimation = true;
    switchIn('kbd');
    // Keep the actual input, linking, state, rendering and report handlers.
    cpuTurn = async () => { ST.cpuBusy = false; updateWordBox(ST.currentInput); };
  });
  if (mobile) await page.locator('#mobTabCenter').click();

  const input = page.locator('#kbdInput');
  await input.fill('紫陽花');
  await input.press('Enter');
  await page.waitForFunction(() => !ST.cpuBusy);
  assert.equal(await page.evaluate(() => ST.history.length), 0);

  await page.evaluate(() => { ST.tail = 'か'; });
  await input.fill('アジサイ');
  await input.press('Enter');
  await page.waitForFunction(() => !ST.cpuBusy);
  assert.equal(await page.evaluate(() => ST.history.length), 0);

  await page.evaluate(() => { ST.tail = 'あ'; });
  await input.fill('アジサイ');
  await input.press('Enter');
  await page.waitForFunction(() => ST.used.has('あじさい') && !ST.cpuBusy);
  assert.equal(await page.evaluate(() => ST.tail), 'い');
  const record = await page.evaluate(() => ({words: ST.history[0].words, reading: ST.history[0].reading}));
  assert.deepEqual(record, {words: ['紫陽花'], reading: 'あじさい'});

  if (mobile) await page.locator('#mobTabRight').click();
  await page.locator('.det-spellings').waitFor();
  assert.match(await page.locator('.det-spellings').innerText(), /アジサイ/);
  assert.equal(await page.locator('#detNext').count(), 0);
  await page.waitForFunction(() => {
    const img = document.querySelector('#detImgBox .img-main');
    return img?.src.includes('/common-word-49.png') && img.complete && img.naturalWidth === 256;
  });
  await page.locator('#detReport').click();
  assert.equal(await page.locator('#reportWord').inputValue(), '紫陽花');
  await page.locator('#reportClose').click();

  if (mobile) await page.locator('#mobTabCenter').click();
  await input.fill('あじさい');
  await input.press('Enter');
  await page.waitForFunction(() => document.getElementById('scMain').textContent.includes('もうつかえません'));
  assert.deepEqual(await page.evaluate(() => [...ST.used]), ['あじさい']);

  await input.fill('いす');
  await input.press('Enter');
  await page.waitForFunction(() => ST.used.has('いす') && !ST.cpuBusy);
  assert.equal(await page.evaluate(() => ST.tail), 'す');

  await page.evaluate(async () => {
    const raw = await dictionary.reading('あじさい');
    window.testSourceHydrangeas = raw.words.slice();
    showDetail('はし', await dictionary.reading('はし'));
  });
  if (mobile) await page.locator('#mobTabRight').click();
  assert.deepEqual(await page.evaluate(() => window.testSourceHydrangeas), ['紫陽花', 'アジサイ', 'あじさい']);
  assert.equal(await page.locator('.det-word').innerText(), '箸');
  await page.locator('#detNext').click();
  assert.equal(await page.locator('.det-word').innerText(), '橋');
  assert.deepEqual(errors, []);

  await page.evaluate(() => showPage('settings'));
  await page.locator('#japanPlacePack').check();
  await page.waitForFunction(() => ST.japanPlaces && !ST.packBusy);
  await page.reload();
  await page.waitForFunction(() => ST.wlLoaded && ST.japanPlaces);
  if (await page.locator('#noticeStart').isVisible()) await page.locator('#noticeStart').click();
  await page.evaluate(() => {
    document.getElementById('titleScreen')?.remove();
    ST.voice = false;
    ST.level = 5;
    showPage('game');
  });
  if (mobile) await page.locator('#mobTabRight').click();
  const version = await page.evaluate(() => [dictionary.core.manifest.sourceSha256, dictionary.extra.manifest.coreSha256]);
  assert.ok(version[0] && version[0] === version[1]);

  async function details(reading) {
    return page.evaluate(async r => {
      const row = rowForLevel(await dictionary.reading(r));
      await showDetail(r, row);
      return row.words.map((word, i) => ({
        word, meaning: row.meanings[i], genre: row.genres[i], level: row.meaningLevels[i],
        asset: row.imagequeries[i].asset, aliases: row.spellings?.[i] || [],
      }));
    }, reading);
  }
  const homophones = await details('はし');
  assert.match(homophones.find(x => x.word === '箸').asset, /wave4-word-4408/);
  assert.match(homophones.find(x => x.word === '橋').asset, /hashi\.png/);
  const station = homophones.findIndex(x => x.word === '波子');
  assert.equal(homophones[station].genre, 'japanPlace');
  assert.match(homophones[station].meaning, /島根県.*鉄道の駅/);
  for (let i = 0; i < station; i++) await page.locator('#detNext').click();
  assert.equal(await page.locator('.det-word').innerText(), '波子');

  const autumn = await details('あき');
  const season = autumn.filter(x => x.meaning === 'なつがおわってすずしくなるきせつ');
  assert.deepEqual(season.map(x => [x.word, x.level, x.asset, x.aliases]), [
    ['秋', 1, 'assets/shiritori/wave2-a-word-19.png', ['あき']],
  ]);
  assert.ok(autumn.some(x => x.word === '明き' && x.meaning.includes('スペース')));
  assert.equal(await page.locator('.det-word').innerText(), '秋');
  await page.waitForFunction(() => {
    const img = document.querySelector('#detImgBox .img-main');
    return img?.src.includes('/wave2-a-word-19.png') && img.complete && img.naturalWidth === 256;
  });

  const ice = await details('あいす');
  assert.deepEqual(ice.map(x => [x.word, x.genre]), [['アイス', 'food'], ['Ice', 'fiction']]);
  await page.locator('#detNext').click();
  assert.match(await page.locator('.det-summary').innerText(), /漫画作品/);
  const rain = await details('あめ');
  assert.deepEqual(rain.map(x => [x.word, x.genre]), [['雨', 'nature'], ['飴', 'food'], ['雨', 'entertainment']]);
  assert.notEqual(rain[0].asset, rain[1].asset);
  await page.locator('#detPrev').click();
  assert.match(await page.locator('.det-summary').innerText(), /音楽作品/);

  const editorial = require('../shiritori-reviewed-spellings.js');
  for (const group of editorial) {
    const selected = group.members.find(member => member.id === group.representativeId);
    const others = group.members.filter(member => member !== selected);
    const actual = await details(group.reading);
    const i = actual.findIndex(entry => entry.word === selected.word && entry.meaning === selected.meaning);
    assert.ok(i >= 0, group.reading);
    assert.equal(actual[i].asset, selected.asset);
    assert.deepEqual(actual[i].aliases,
      [...new Set(others.map(member => member.word).filter(word => word !== selected.word))]);
    const extension = group.reviewedDetailExtension;
    if (!extension) for (let j = 0; j < i; j++) await page.locator('#detNext').click();
    const spellings = page.locator('.det-spellings');
    await spellings.waitFor();
    const picture = extension?.members.filter(member => member.image.asset)
      .sort((a, b) => a.id - b.id)[0]?.image.asset ?? selected.asset;
    const waitPicture = asset => page.waitForFunction(asset => {
      const img = document.querySelector('#detImgBox .img-main');
      return img?.src.endsWith(asset) && img.complete && img.naturalWidth === 256;
    }, asset);
    await waitPicture(picture);
    if (extension) {
      const added = extension.members.find(member => !group.members.some(original => original.id === member.id));
      assert.ok((await spellings.innerText()).includes(added.word));
      const toggle = page.locator('#detImgBox').getByRole('button', {name:'べつの え'});
      await (mobile ? toggle.tap() : toggle.press('Enter'));
      await waitPicture(selected.asset);
      const back = page.locator('#detImgBox').getByRole('button', {name:'もとの え'});
      await (mobile ? back.tap() : back.press('Enter'));
      await waitPicture(picture);
    }
    await page.locator('#detReport').click();
    assert.equal(await page.locator('#reportWord').inputValue(), selected.word);
    await page.locator('#reportClose').click();
  }
  const toy = await details('こま');
  assert.ok(toy.some(entry => entry.word === '駒' && entry.meaning.includes('盤')));
  assert.ok(toy.some(entry => entry.word === 'コマ' && entry.meaning.includes('彗星')));

  const frogConditions = await page.evaluate(async () => {
    resetGame();
    ST.voice = false;
    ST.tail = 'か';
    ST.cpuGenres = ['animal'];
    ST.cpuAllowN = false;
    ST.showHints = true;
    const prepared = await dictionary.prepare('か', 4, ['animal']);
    prepared.forEach(row => { if (row.reading !== 'かえる') ST.used.add(norm(row.reading)); });
    const results = [];
    for (const level of [4, 1]) {
      ST.level = level;
      await renderCandidates();
      const hints = [...document.querySelectorAll('#candPills .c-pill')].map(pill => pill.textContent);
      const cpu = await cpuChoose();
      results.push({level,hints,word:cpu?.words[0] ?? null,genre:cpu?.genres[0] ?? null,
                    asset:cpu?.imagequeries[0].asset ?? null});
      if (cpu) {
        await showDetail(cpu.reading, cpu);
        let report;
        const open = ShiritoriFeedback.open;
        try {
          ShiritoriFeedback.open = detail => { report = detail; };
          document.getElementById('detReport').click();
        } finally {
          ShiritoriFeedback.open = open;
        }
        results.at(-1).report = [report?.word, report?.meaning, report?.category];
      }
    }
    return results;
  });
  const frog = editorial.find(group => group.reading === 'かえる').members.find(member => member.word === '蛙');
  assert.deepEqual(frogConditions, [
    {level:4,hints:['蛙'],word:'蛙',genre:'animal',asset:frog.asset,report:['蛙',frog.meaning,'animal']},
    {level:1,hints:[],word:null,genre:null,asset:null},
  ]);

  // The raw image catalog must still reach the original alternate image by ID.
  await page.goto(origin + '/shiritori-image-review.html');
  await page.locator('#message').filter({hasText: '準備できました'}).waitFor();
  await page.locator('#scope').selectOption('all');
  await page.locator('#sort').selectOption('dictionary');
  await page.locator('#search').fill('アジサイ あじさい');
  let found = false;
  for (let i = 0; i < 20; i++) {
    if ((await page.locator('#asset').textContent()).includes('単語ID 96935 ／')) { found = true; break; }
    if (await page.locator('#next').isDisabled()) break;
    await page.locator('#next').click();
  }
  assert.ok(found);
  assert.match(await page.locator('#picture').getAttribute('src'), /general1219v-word-96935\.png/);
  await page.locator('#picture').evaluate(img => img.decode());
  await page.locator('#search').fill('水溜まり みずたまり');
  found = false;
  for (let i = 0; i < 20; i++) {
    if ((await page.locator('#asset').textContent()).includes('単語ID 81807 ／')) { found = true; break; }
    if (await page.locator('#next').isDisabled()) break;
    await page.locator('#next').click();
  }
  assert.ok(found);
  assert.match(await page.locator('#picture').getAttribute('src'), /general1218h-word-81807\.png/);
  await page.locator('#picture').evaluate(img => img.decode());
  await checkComparison(page, origin, mobile);
  assert.deepEqual(errors, []);
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = production || 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({headless: true, channel: process.env.QA_BROWSER || 'msedge'});
  try {
    for (const width of [1280, 390]) {
      const page = await browser.newPage({viewport: {width, height: 900}, hasTouch: width < 769, reducedMotion: 'reduce'});
      try {
        await check(page, origin, width < 769);
        console.log(JSON.stringify({origin, width, pass: true}));
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
