const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(process.env.SHIRITORI_TEST_ROOT||path.resolve(__dirname,'..')),dataRoot=process.env.SHIRITORI_TEST_DATA||root;
const server=http.createServer((req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'');
 const file=[root,dataRoot].map(dir=>path.resolve(dir,name)).find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());
 if(!file)return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.json')?'application/json':'text/plain; charset=utf-8'});fs.createReadStream(file).pipe(res);
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({headless:true,channel:'chrome'});try{
 for(const width of [1280,390]){
  const p=await b.newPage({viewport:{width,height:900},hasTouch:width<769}),calls=[],errors=[];
  let block=null,mode='',once=false,indexFailures=1;
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const url=r.request().url();
   if(!url.startsWith(origin))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
   if(url.includes('/shiritori-delivery/'))calls.push(url);
   if(indexFailures>0&&url.endsWith('/shiritori-delivery/index.json')){indexFailures--;return r.fulfill({status:503,body:'temporarily unavailable'})}
   if(block&&url.includes(block)){
    if(mode==='once'&&!once){once=true;return r.fulfill({status:200,contentType:'application/json',body:'[]'})}
    if(mode==='always')return r.fulfill({status:404,body:'missing'});
   }return r.continue();
  });
  await p.goto(origin+'/shiritori.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>ST.wlLoaded,null,{timeout:90000});
  assert.equal(calls.filter(x=>x.endsWith('/shiritori-delivery/index.json')).length,2);
  await p.evaluate(()=>{ST.voice=false;ST.showHints=false;document.getElementById('titleScreen')?.remove();});
  if(await p.locator('#noticeStart').isVisible())await p.locator('#noticeStart').click();
  const reset=async()=>p.evaluate(()=>{resetGame();ST.voice=false;ST.showHints=false;ST.skipLinkAnimation=true;ST.level=1;ST.cpuGenres=Object.keys(ShiritoriVocabulary.categories);dictionary.loaded.clear();dictionary.pool=null;});
  const errorButton=p.locator('#linkMessage button[data-dictionary-error]');
  const game=()=>p.evaluate(()=>({history:ST.history.map(h=>[h.speaker,h.reading]),busy:ST.cpuBusy,over:ST.gameOver,score:ST.score,input:ST.currentInput}));
  const submit=()=>p.evaluate(()=>{syncInput('りんご');submitWord()});
  const complete=()=>p.waitForFunction(()=>ST.history.length===2&&!ST.cpuBusy,null,{timeout:60000});
  const file=()=>p.evaluate(()=>dictionary.manifest.chunks[dictionary.index.get('りんご').chunk].file);
  // Invalid cached shard gets one uncached retry automatically.
  await reset();block=await file();mode='once';once=false;await submit();await complete();assert(once);assert.equal((await game()).history[0][1],'りんご');
  // Player: persistent failing shard cannot commit or call AI. Retry validates
  // a new coherent index and preserves user's draft.
  await reset();block=await file();mode='always';await submit();await errorButton.waitFor();
  let state=await game();assert.equal(state.history.length,0);assert.equal(state.input,'りんご');assert.equal(state.busy,false);assert.equal(state.over,false);
  const indexBefore=calls.filter(x=>x.endsWith('/shiritori-delivery/index.json')).length;
  block=null;await errorButton.click();await complete();
  assert.equal(calls.filter(x=>x.endsWith('/shiritori-delivery/index.json')).length,indexBefore+1);
  // CPU: failure after player's committed turn retains that turn, score and tail.
  await reset();block='/chunks/3054-';mode='always';await submit();await errorButton.waitFor();
  state=await game();assert.equal(state.history.length,1);assert.equal(state.history[0][1],'りんご');assert.equal(state.busy,true);assert.equal(state.over,false);assert.equal(state.score.you,1);
  await errorButton.click();await errorButton.waitFor();assert.equal((await game()).history.length,1);assert.equal((await game()).score.you,1);
  block=null;await errorButton.click();await complete();assert.equal((await game()).history[0][1],'りんご');
  // Failed startup before CPU opening can recover instead of looping forever.
  await reset();await p.evaluate(()=>{ST.wlLoaded=false;startCpuOpeningRound()});await errorButton.waitFor();assert.equal((await game()).history.length,0);
  await errorButton.click();await p.waitForFunction(()=>ST.history.length===1&&!ST.cpuBusy,null,{timeout:60000});
  // Reset while retry is fetching must discard the old turn.
  await reset();block=await file();mode='always';await submit();await errorButton.waitFor();block=null;
  await p.evaluate(()=>{document.querySelector('#linkMessage button[data-dictionary-error]').click();resetGame();});
  await p.waitForFunction(()=>!dictionary.initializing,null,{timeout:60000});state=await game();
  assert.equal(state.history.length,0);assert.equal(state.busy,false);assert.equal(state.input,'');
  assert.deepEqual(errors,[]);console.log('recovery browser passed:',width, 'startup + player + CPU + opening + reset');await p.close();
 }
 }finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
