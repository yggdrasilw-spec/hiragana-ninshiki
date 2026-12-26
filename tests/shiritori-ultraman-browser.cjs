const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const root = path.resolve(__dirname, '..');
const server = http.createServer((request, response) => {
  const file = path.resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return response.writeHead(404).end();
  }
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  response.setHeader('Content-Type', (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8');
  fs.createReadStream(file).pipe(response);
});

function verifyCsvParser() {
  const read = name => fs.readFileSync(path.join(root, name), 'utf8');
  const context = vm.createContext({});
  context.window = context;
  for (const file of ['shiritori-vocabulary.js', 'shiritori-image-policy.js', 'shiritori-grade-policy.js',
    'shiritori-meaning-sources.js', 'shiritori-synonyms.js']) {
    vm.runInContext(read(file), context);
  }
  const html = read('shiritori.html');
  vm.runInContext(html.slice(html.indexOf('function parseCSV('), html.indexOf('const ST =')), context);
  const rows = context.parseCSV(read('whitelist.csv'), true);
  const full = rows.find(row => row.reading === 'うるとらまんこすもす');
  const sameReading = rows.find(row => row.reading === 'こすもす');
  const alias = sameReading.imagequeries.findIndex(query => query.synonym?.id === full.imagequeries[0].synonym.id);
  assert.equal(full.meaningLevels[0], 5);
  assert.equal(full.imagequeries[0].source.url, 'https://tsuburaya-prod.com/heroes/ultraman-cosmos');
  assert.equal(sameReading.words[alias], 'コスモス');
  assert.equal(sameReading.imagequeries[alias].mode, 'none');
  assert.ok(sameReading.imagequeries.some(query => query.asset === 'assets/shiritori/wave9-word-2247.png'));
  console.log('Ultraman source, grade, images and synonym verified in the CSV parser');
}

async function verify(browser, origin) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.route('**/*', route => {
      const url = route.request().url();
      if (!url.startsWith(origin)) return route.fulfill({ status: 404, body: '' });
      return route.continue();
    });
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
    async function enter(word) {
      await input.fill(word);
      await input.press('Enter');
      await page.waitForFunction(() => !ST.cpuBusy);
    }
    async function tail(value) {
      await page.evaluate(value => { ST.tail = value; updateWordBox(ST.currentInput); }, value);
    }
    async function latest() {
      return page.evaluate(() => {
        const entry = ST.history.at(-1);
        return entry && [entry.reading, entry.tailAfter, entry.words[0]];
      });
    }

    const lookup = await page.evaluate(async () => {
      const canon = await dictionary.reading('うるとらまんこすもす');
      const alias = await dictionary.reading('こすもす');
      const flower = alias.meanings.findIndex(meaning => meaning.includes('しょくぶつ'));
      const hero = alias.imagequeries.findIndex(query => query?.synonym?.id === canon.imagequeries[0].synonym.id);
      const first = await dictionary.reading('うるとらまん');
      const z = await dictionary.reading('うるとらまんぜっと');
      const monster = await dictionary.reading('ぜっとん');
      return {
        official: canon.words[0],
        grade: canon.meaningLevels[0],
        source: canon.imagequeries[0].source.url,
        flowerImage: alias.imagequeries[flower].asset,
        heroMode: alias.imagequeries[hero].mode,
        brand: first.meanings.some(meaning => meaning.includes('商品ブランド')),
        firstHero: first.meanings.some(meaning => meaning.includes('ハヤタ')),
        separate: z.imagequeries[0].synonym.id !== monster.imagequeries[0]?.synonym?.id
      };
    });
    assert.deepEqual(lookup, {
      official: 'ウルトラマンコスモス',
      grade: 5,
      source: 'https://tsuburaya-prod.com/heroes/ultraman-cosmos',
      flowerImage: 'assets/shiritori/wave9-word-2247.png',
      heroMode: 'none',
      brand: true,
      firstHero: true,
      separate: true
    });

    await tail('こ');
    await enter('コスモス');
    await page.locator('#wordSuggestions').getByRole('button', { name: /春野ムサシ/ }).click();
    await page.waitForFunction(() => ST.history.length === 1 && !ST.cpuBusy);
    assert.deepEqual(await latest(), ['こすもす', 'す', 'コスモス']);
    await tail('う');
    await enter('うるとらまんこすもす');
    assert.match(await page.locator('#scMain').textContent(), /もうつかえません/);

    await page.evaluate(() => resetGame(false));
    await tail('こ');
    await enter('ウルトラマンコスモス');
    assert.match(await page.locator('#scMain').textContent(), /はじまる/);
    await tail('う');
    await enter('ウルトラマンコスモス');
    assert.deepEqual(await latest(), ['うるとらまんこすもす', 'す', 'ウルトラマンコスモス']);
    await tail('こ');
    await enter('コスモス');
    const choices = page.locator('#wordSuggestions');
    assert.equal(await choices.getByRole('button', { name: /春野ムサシ/ }).count(), 0);
    await choices.getByRole('button', { name: /しょくぶつ/ }).click();
    await page.waitForFunction(() => ST.history.length === 2 && !ST.cpuBusy);

    await tail('ぞ');
    await enter('ゾフィー');
    assert.deepEqual(await latest(), ['ぞふぃー', 'い', 'ゾフィー']);
    await tail('ご');
    await enter('ごもら');
    assert.deepEqual(await latest(), ['ごもら', 'ら', 'ゴモラ']);
    await tail('ぜ');
    await enter('ゼットン');
    await page.waitForFunction(() => ST.gameOver);
    assert.match(await page.locator('#scMain').textContent(), /「ん」でおわった/);
    assert.equal(await page.locator('.det-word').textContent(), 'ゼットン');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

(async () => {
  verifyCsvParser();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    await verify(browser, origin);
    console.log('Ultraman lookup and gameplay passed (chunk delivery)');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
