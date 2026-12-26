const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

function auditDictionary() {
  const context = vm.createContext({});
  context.window = context;
  for (const name of ['shiritori-vocabulary', 'shiritori-image-policy', 'shiritori-grade-policy',
    'shiritori-meaning-sources', 'shiritori-synonyms']) vm.runInContext(read(name + '.js'), context);
  const html = read('shiritori.html');
  vm.runInContext(html.slice(html.indexOf('function parseCSV('), html.indexOf('const ST =')), context);
  const fallback = new Map(context.parseCSV(read('whitelist.csv'), true).map(row => [row.reading, row]));
  const base = 'data/shiritori-delivery/';
  const index = JSON.parse(read(base + 'index.json'));
  const byReading = new Map(index.readings.map(entry => [entry[0], entry[2]]));
  const records = JSON.parse(read('data/meaning-review/source-check-2026-12-26-transformers-marvel-batch1.json')).additions;
  const chunks = new Map();
  const group = new Map();
  const locate = (row, record) => row.words.findIndex((word, i) => word === record.word && row.meanings[i] === record.meaning);
  for (const record of records) {
    const chunk = byReading.get(record.reading);
    assert.notEqual(chunk, undefined, record.reading);
    if (!chunks.has(chunk)) chunks.set(chunk, JSON.parse(read(base + index.chunks[chunk].file)));
    const rows = [fallback.get(record.reading), chunks.get(chunk).find(row => row.reading === record.reading)];
    const [firstId, secondId] = rows.map(row => {
      const i = locate(row, record);
      assert.ok(i >= 0, record.word);
      const query = row.imagequeries[i];
      assert.equal(row.meaningLevels[i], 5, record.word);
      assert.equal(query.mode, 'none', record.word);
      assert.ok(!query.asset, record.word);
      assert.equal(query.source.url, record.sources[0], record.word);
      return query.synonym.id;
    });
    assert.equal(firstId, secondId);
    group.set(record.word + '\t' + firstId, record.meaning);
  }
  assert.equal(records.length, 123);
  assert.equal(group.size, 123);
  const rocket = fallback.get('ろけっと');
  assert.ok(rocket.imagequeries.some(query => query.asset === 'assets/shiritori/wave3-word-6029.png'));
  assert.ok(fallback.get('うるとらまん').imagequeries.some(query => query.synonym?.id === 'ultraman:ultraman'));
  console.log('123 exact senses verified through CSV and chunk delivery');
}

const server = http.createServer((request, response) => {
  const file = path.resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  response.setHeader('Content-Type', (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8');
  fs.createReadStream(file).pipe(response);
});

async function play(browser, origin) {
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
      resetGame(false);
      switchIn('kbd');
    });
    const input = page.locator('#kbdInput');
    const choices = page.locator('#wordSuggestions');
    const status = page.locator('#scMain');
    async function enter(word, tail) {
      await page.evaluate(tail => { ST.tail = tail; updateWordBox(ST.currentInput); }, tail);
      await input.fill(word);
      await input.press('Enter');
      await page.waitForFunction(() => !ST.cpuBusy);
    }
    const latest = () => page.evaluate(() => {
      const entry = ST.history.at(-1);
      return entry && [entry.reading, entry.tailAfter, entry.words[0]];
    });

    await enter('オライオンパックス', 'お');
    assert.deepEqual(await latest(), ['おらいおんぱっくす', 'す', 'オライオンパックス']);
    await enter('オプティマスプライム', 'お');
    assert.deepEqual(await latest(), ['おぷてぃますぷらいむ', 'む', 'オプティマスプライム']);
    await enter('こんぼい', 'こ');
    assert.equal(await choices.getByRole('button', { name: /トラック/ }).count(), 0);
    await choices.getByRole('button', { name: /ゴリラ/ }).click();
    await page.waitForFunction(() => ST.history.length === 3 && !ST.cpuBusy);
    assert.deepEqual(await latest(), ['こんぼい', 'い', 'コンボイ']);

    await enter('トニー・スターク', 'と');
    assert.deepEqual(await latest(), ['とにーすたーく', 'く', 'トニー・スターク']);
    await enter('アイアンマン', 'あ');
    assert.equal(await choices.getByRole('button', { name: /パワードスーツ/ }).count(), 0);
    await choices.getByRole('button', { name: /トライアスロン/ }).click();
    await page.waitForFunction(() => ST.gameOver);
    assert.match(await status.textContent(), /「ん」でおわった/);
    await page.evaluate(() => resetGame(false));
    await enter('アイアンマン', 'あ');
    await choices.getByRole('button', { name: /パワードスーツ/ }).click();
    await page.waitForFunction(() => ST.gameOver);
    assert.match(await page.locator('.det-word').textContent(), /アイアンマン/);

    await page.evaluate(() => resetGame(false));
    await enter('バンブルビー', 'ば');
    await choices.getByRole('button', { name: /地下都市/ }).click();
    await page.waitForFunction(() => ST.history.length === 1 && !ST.cpuBusy);
    assert.deepEqual(await latest(), ['ばんぶるびー', 'い', 'バンブルビー']);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

(async () => {
  auditDictionary();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    await play(browser, 'http://127.0.0.1:' + server.address().port);
    console.log('Reviewed spellings, aliases, homophones and game endings verified');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
