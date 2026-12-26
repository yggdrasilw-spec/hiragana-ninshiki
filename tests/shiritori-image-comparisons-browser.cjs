const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const entries = require('../shiritori-image-comparisons.js');

const root = path.resolve(__dirname, '..');
const representative = entries.find(entry => entry.id === 857);
const synonym = entries.find(entry => entry.id === 87519);
assert(representative?.alternate && synonym?.asset === representative.asset && synonym.alternate === representative.alternate);
const images = { [representative.asset]: process.env.SHIRITORI_PRIMARY_PICTURE,
  [representative.alternate]: process.env.SHIRITORI_ALTERNATE_PICTURE };
const type = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.json':'application/json',
  '.css':'text/css', '.csv':'text/csv', '.png':'image/png'};
const server = http.createServer((req, response) => {
  const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).slice(1);
  const file = path.resolve(root, name);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.setHeader('Content-Type', type[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(response);
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = process.env.SHIRITORI_SITE || 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({headless:true, channel:process.env.QA_BROWSER || 'chrome'});
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    let alternateRequests = 0;
    await page.route('**/assets/shiritori/*.png', async route => {
      const key = new URL(route.request().url()).pathname.split('assets/shiritori/').at(-1);
      const asset = 'assets/shiritori/' + key;
      if (asset === representative.alternate) alternateRequests++;
      if (images[asset]) return route.fulfill({path:images[asset],contentType:'image/png'});
      return route.continue();
    });
    await page.goto(origin + '/shiritori.html');
    await page.waitForFunction(() => ST.wlLoaded);
    if (await page.locator('#noticeStart').isVisible()) await page.locator('#noticeStart').click();
    await page.evaluate(async entry => {
      document.getElementById('titleScreen')?.remove();
      showPage('game');
      ST.voice = false;
      ST.level = 1;
      const row = await dictionary.reading(entry.reading);
      await showDetail(entry.reading, row);
    }, representative);
    const area = page.locator('#detImgBox');
    const waitPicture = asset => page.waitForFunction(name => {
      const pictures = [...document.querySelectorAll('#detImgBox .img-main')];
      return pictures.length === 1 && pictures[0].src.endsWith(name)
        && pictures[0].complete && pictures[0].naturalWidth === 256;
    }, asset);
    await waitPicture(representative.asset);
    assert.equal(alternateRequests,0,'Alternate must remain unloaded before the control is used');
    await area.getByRole('button',{name:'べつの え'}).click();
    await waitPicture(representative.alternate);
    assert(alternateRequests > 0);
    await area.getByRole('button',{name:'もとの え'}).click();
    await waitPicture(representative.asset);
    console.log(JSON.stringify({representative:representative.id,primary:representative.asset,alternate:representative.alternate,pass:true}));
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); server.close(); process.exitCode=1; });
