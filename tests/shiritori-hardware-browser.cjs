const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
const famicom='ふぁみりーこんぴゅーた',alias='ふぁみこん',superAlias='すーふぁみ';
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const [width,height] of [[390,844],[1280,800]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<769});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.fulfill({status:200,contentType:'application/json',body:'{}'}));
      await require('./shiritori-r2-fixture.cjs')(page);
      await page.goto(origin+'/shiritori.html');
      await page.waitForFunction(()=>ST.wlLoaded);
      await page.locator('#noticeStart').click();
      await page.evaluate(()=>{
        document.getElementById('titleScreen')?.remove();ST.voice=false;ST.skipLinkAnimation=true;
        getCpuDelay=()=>0;cpuTurn=async()=>{ST.cpuBusy=false;updateWordBox(ST.currentInput);};
        ST.level=5;ST.cpuGenres=Object.keys(ShiritoriVocabulary.categories);
        ST.linkRules={...ST.linkRules,allowNLink:true};
        resetGame(false);switchIn('kbd');
      });
      async function enter(reading){
        await page.locator('#kbdInput').fill(reading);
        await page.locator('#kbdInput').press('Enter');
        await page.waitForFunction(()=>!ST.cpuBusy);
      }
      async function isolateTurn(tail=''){
        await page.evaluate(t=>{ST.tail=t;updateWordBox(ST.currentInput);},tail);
      }
      async function latest(){
        return page.evaluate(()=>{const h=ST.history.at(-1);return [h.reading,h.tailAfter,h.words[0]];});
      }

      await enter(famicom);
      assert.deepEqual(await latest(),[famicom,'た','ファミリーコンピュータ']);
      if(width<769)await page.locator('#mobTabRight').click();
      await page.locator('.det-synonyms').waitFor();
      assert.match(await page.locator('.det-synonyms').innerText(),/ファミリーコンピュータ.*\n.*ファミコン/);
      const summary=await page.locator('.det-summary').textContent();
      if(width<769)await page.locator('#mobTabCenter').click();
      await isolateTurn('ふ');
      await enter(alias);
      assert.deepEqual(await latest(),[famicom,'た','ファミリーコンピュータ']);
      assert.match(await page.locator('#scMain').textContent(),/もうつかえません/);
      const pool=await page.evaluate(async ({famicom,alias})=>{
        const prepared=await dictionary.prepare('ふ',5,ST.cpuGenres);
        return [getPool(prepared).some(r=>[famicom,alias].includes(r.reading)),
          chooseCpuFromPool(prepared.filter(r=>[famicom,alias].includes(r.reading)))];
      },{famicom,alias});
      assert.deepEqual(pool,[false,null]);

      await page.evaluate(()=>resetGame(false));
      await enter(alias);
      assert.deepEqual(await latest(),[alias,'ん','ファミコン']);
      if(width<769)await page.locator('#mobTabRight').click();
      assert.equal(await page.locator('.det-summary').textContent(),summary);
      if(width<769)await page.locator('#mobTabCenter').click();
      await isolateTurn('ふ');
      await enter(famicom);
      assert.deepEqual(await latest(),[alias,'ん','ファミコン']);
      await isolateTurn('す');
      await enter(superAlias);
      assert.deepEqual(await latest(),[superAlias,'み','スーファミ']);

      await page.evaluate(async()=>{
        resetGame(false);
        const row=await dictionary.reading('すいっちつー');
        const other={reading:row.reading,words:['別のことば'],meanings:['同じ読みの別の意味。'],
          imagequeries:[{mode:'none'}],meaningLevels:[1],genres:['daily'],level:1};
        dictionary.add(dictionary.merge(row,other));
      });
      await enter('すいっちつー');
      await page.getByRole('button',{name:/別のことば/}).click();
      await page.waitForFunction(()=>ST.history.length===1&&!ST.cpuBusy);
      assert.deepEqual(await latest(),['すいっちつー','う','別のことば']);
      await isolateTurn('に');
      await enter('にんてんどーすいっちつー');
      assert.deepEqual(await latest(),['にんてんどーすいっちつー','う','Nintendo Switch 2']);
      assert.ok(await page.evaluate(async()=>{
        const row=await dictionary.reading('ぷれいすてーしょん');
        const collapsed=ShiritoriVocabulary.collapseVariants(row);
        return collapsed.words[0]==='PlayStation'&&collapsed.spellings[0].includes('プレイステーション')&&
          !readingUsed('にんてんどーすいっち')&&lastChar('ぴーえすふぁいぶ')==='ぶ'&&
          dictionaryReading('わたしのおと')==='わたしのね';
      }));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('Game hardware gameplay and display passed at '+width+'px');
    }
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
