const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const root = path.resolve(__dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(root,
  'data/meaning-review/source-check-2026-12-28-story-characters-batch1.json'), 'utf8'));

function verifyCsv() {
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  const context = vm.createContext({});
  context.window = context;
  for (const file of ['shiritori-vocabulary.js', 'shiritori-image-policy.js', 'shiritori-grade-policy.js',
    'shiritori-meaning-sources.js', 'shiritori-synonyms.js']) {
    vm.runInContext(read(file), context);
  }
  const html = read('shiritori.html');
  vm.runInContext(html.slice(html.indexOf('function parseCSV('), html.indexOf('const ST =')), context);
  const rows = new Map(context.parseCSV(read('whitelist.csv'), true).map(row => [row.reading, row]));
  for (const entry of [...fixture.additions, ...fixture.retained]) {
    const row = rows.get(entry.reading);
    const index = row.words.findIndex((word, i) => word === entry.word && row.meanings[i] === entry.meaning);
    assert.ok(index >= 0, entry.word);
    const sense = row.imagequeries[index];
    assert.equal(sense.synonym.id, entry.senseId);
    assert.equal(sense.mode, 'none');
    assert.equal(sense.source.url, entry.sources[0]);
    assert.equal(row.meaningLevels[index], 5);
  }
  assert.ok(rows.get('あな').imagequeries.some(query => query.asset === 'assets/shiritori/wave2-a-word-77.png'));
  assert.ok(rows.get('じゃすみん').imagequeries.some(query => query.asset === 'assets/shiritori/common20261109-word-89890.png'));
  console.log('CSV parser preserved existing images and verified 80 reviewed entries.');
}

const server = http.createServer((request, response) => {
  const file = path.resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return response.writeHead(404).end();
  }
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  response.setHeader('Content-Type', (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8');
  fs.createReadStream(file).pipe(response);
});

async function verifyGame(browser, origin) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.route('**/*', route => route.request().url().startsWith(origin)
      ? route.continue() : route.fulfill({ status: 404, body: '' }));
    await require('./shiritori-r2-fixture.cjs')(page);
    await page.goto(origin + '/shiritori.html');
    await page.waitForFunction(() => ST.wlLoaded);
    await page.locator('#noticeStart').click();
    await page.evaluate(() => {
      document.getElementById('titleScreen')?.remove();
      ST.voice = false;
      ST.skipLinkAnimation = true;
      cpuTurn = async () => { ST.cpuBusy = false; updateWordBox(ST.currentInput); };
      ST.level = 5;
      ST.cpuGenres = Object.keys(ShiritoriVocabulary.categories);
      ST.linkRules = { ...ST.linkRules, allowNLink: true };
      resetGame(false);
      switchIn('kbd');
    });
    async function tail(value) {
      await page.evaluate(next => { ST.tail = next; updateWordBox(ST.currentInput); }, value);
    }
    async function enter(word) {
      const input = page.locator('#kbdInput');
      await input.fill(word);
      await input.press('Enter');
      await page.waitForFunction(() => !ST.cpuBusy);
    }
    async function latest() {
      return page.evaluate(() => {
        const entry = ST.history.at(-1);
        return entry && [entry.reading, entry.tailAfter, entry.words[0]];
      });
    }

    const adapted = await page.evaluate(async () => {
      const row = await dictionary.reading('あらじん');
      const ids = row.imagequeries.map(query => query?.synonym?.id);
      const rapunzel = await dictionary.reading('らぷんつぇる');
      const ariel = await dictionary.reading('ありえる');
      return {
        aladdin: ids.includes('literature:lamp:aladdin') && ids.includes('disney:aladdin:aladdin'),
        film: row.meanings.some(meaning => meaning.startsWith('ディズニーのアニメ映画。')),
        rapunzel: new Set(rapunzel.imagequeries.map(query => query?.synonym?.id).filter(Boolean)).size,
        arielImage: ariel.imagequeries.some(query => query.asset === 'assets/shiritori/expansion1024f-word-10670.png')
      };
    });
    assert.deepEqual(adapted, { aladdin: true, film: true, rapunzel: 2, arielImage: true });

    await tail('し');
    await enter('シンドバッド');
    assert.deepEqual(await latest(), ['しんどばっど', 'ど', 'シンドバッド']);
    await tail('ふ');
    await enter('ふなのりしんどばっど');
    assert.match(await page.locator('#scMain').textContent(), /もうつかえません/);

    await page.evaluate(() => resetGame(false));
    await tail('あ');
    await enter('ありおうじ');
    assert.deepEqual(await latest(), ['ありおうじ', 'じ', 'アリ王子']);
    await tail('あ');
    await enter('アラジン');
    const choices = page.locator('#wordSuggestions');
    assert.equal(await choices.getByRole('button', { name: /アグラバーで暮らし/ }).count(), 0);
    await choices.getByRole('button', { name: /説話に登場/ }).click();
    await page.waitForFunction(() => ST.history.length === 2 && !ST.cpuBusy);
    assert.deepEqual(await latest(), ['あらじん', 'ん', 'アラジン']);

    await tail('ぶ');
    await enter('ブライアローズ');
    assert.deepEqual(await latest(), ['ぶらいあろーず', 'ず', 'ブライア・ローズ']);
    await tail('お');
    await enter('おーろらひめ');
    assert.match(await page.locator('#scMain').textContent(), /もうつかえません/);

    await tail('あ');
    await enter('アリエル');
    await page.locator('#wordSuggestions').getByRole('button', { name: /人魚の王女/ }).click();
    await page.waitForFunction(() => ST.history.length === 4 && !ST.cpuBusy);
    assert.deepEqual(await latest(), ['ありえる', 'る', 'アリエル']);

    await page.evaluate(() => {
      ST.linkRules = { ...ST.linkRules, allowNLink: false };
      resetGame(false);
    });
    await enter('あかずきんちゃん');
    await page.waitForFunction(() => ST.gameOver);
    assert.match(await page.locator('#scMain').textContent(), /「ん」でおわった/);
    assert.equal(await page.locator('.det-word').textContent(), '赤ずきんちゃん');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

(async () => {
  verifyCsv();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    await verifyGame(browser, origin);
    console.log('Story characters: lookups, aliases, distinct adaptations and ending rules passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
