const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'shiritori.html'),'utf8');
for(const script of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
const context=vm.createContext({});
vm.runInContext(html.slice(html.indexOf('const VOWEL_MAP='),html.indexOf('function escH('))+html.slice(html.indexOf('function splitMora('),html.indexOf('function renderDetailSlide(')),context);
const run=code=>vm.runInContext(code,context);
const cases=[['ロープウェー','え'],['ノルウェー','え'],['パーティー','い'],['サーモグラフィー','い'],['マフティー','い'],['ピッチャー','あ'],['カルチャー','あ'],['バーベキュー','う'],['アップリュー','う'],['カイリュー','う'],['ハクリュー','う'],['ピチュー','う'],['モグリュー','う'],['カマスジョー','お'],['ティー','い'],['トロフィー','い'],['インタビュー','う'],['スキー','い'],['コーヒー','い']];
for(const [word,tail]of cases){
  assert.equal(run(`lastChar(${JSON.stringify(word)})`),tail,word);
  assert.equal(run(`lastChar(norm(${JSON.stringify(word)}))`),tail,word+' hiragana');
  assert.equal(run(`splitMora(${JSON.stringify(word)}).at(-1)`),`（${tail}）`,word+' explanation');
}
for(const [word,tail]of [['おもちゃ','や'],['あくしゅ','ゆ'],['きんぎょ','よ'],['パルフェ','え'],['りす','す'],['','']])assert.equal(run(`lastChar(${JSON.stringify(word)})`),tail,word);
for(const [small,vowel]of [['ぁ','あ'],['ぃ','い'],['ぅ','う'],['ぇ','え'],['ぉ','お'],['ゃ','あ'],['ゅ','う'],['ょ','お'],['ゎ','あ']])assert.equal(run(`lastChar('${small}ー')`),vowel);
const rows=fs.readFileSync(path.join(root,'whitelist.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(line=>({reading:line.split(',')[0]}));
context.rows=rows;
assert.equal(run(`rows.filter(r=>!isEndWord(r.reading)&&(!/^[あ-ゖ]$/.test(lastChar(r.reading))||SMALL[lastChar(r.reading)])).length`),0,'All dictionary tails are ordinary kana');
// Exercise real delivery shards shared by CPU turns and hints.
vm.runInContext(html.slice(html.indexOf('function dictionaryReading('),html.indexOf('const dictionary ='))+
  html.slice(html.indexOf('function poolHead('),html.indexOf('// Keep each homophone'))+
  html.slice(html.indexOf('function chooseWeightedWord('),html.indexOf('async function cpuTurn(')),context);
const Dictionary=require('../shiritori-dictionary.js');
const vocabulary=require('../shiritori-vocabulary.js');
context.ShiritoriVocabulary=vocabulary;
context.dictionary=new Dictionary({
  base:'',
  normalize:value=>run(`norm(${JSON.stringify(value)})`),
  fetcher:async file=>({ok:true,json:()=>JSON.parse(fs.readFileSync(path.join(root,'data/shiritori-delivery',file),'utf8'))}),
});
context.ST={round:0,level:5,cpuGenres:Object.keys(vocabulary.categories),used:new Set(),usedSynonyms:new Set(),tail:'',cpuAllowN:false};
context.dictionaryError=()=>assert.fail('CPU dictionary lookup failed');

(async()=>{
  await context.dictionary.init();
  async function checkContinuation(word,tail,expectedShard){
    context.ST.tail=run(`lastChar(${JSON.stringify(word)})`);
    assert.equal(context.ST.tail,tail,word);
    assert.equal(run('poolHead()'),expectedShard);
    const pick=await run('cpuChoose()');
    assert.ok(pick,word+' has a next CPU word');
    assert.equal(run(`firstChar(${JSON.stringify(pick.reading)})`),tail);
    const hints=run('getPool()');
    assert.ok(hints.some(row=>row.reading===pick.reading),'CPU and hints use the same shard');
    assert.ok(hints.every(row=>run(`firstChar(${JSON.stringify(row.reading)})`)===tail),'Hints obey the full connection');
  }
  for(const [word,tail]of cases)await checkContinuation(word,tail,tail);
  run("activeLinkRules={longMark:'previous',exactYoon:false}");
  await checkContinuation('スキー','き','き');
  assert.equal(run("lastChar('ピッチャー')"),'や');
  run("activeLinkRules={longMark:'vowel',exactYoon:true}");
  await checkContinuation('きんぎょ','ぎょ','ぎ');
  assert.equal(run("lastChar('ピッチャー')"),'あ');
  assert.equal(run("firstChar('ギョウザ')"),'ぎょ');
  assert.equal(run("firstChar('ぎたー')"),'ぎ');
  assert.equal(run("firstChar('ようかい')"),'よ');
  assert.ok(run("ShiritoriVocabulary.suggestions('ぎょうさ',rows,{tail:'ぎょ',head:firstChar}).some(r=>r.reading==='ぎょうざ')"));
  run("activeLinkRules={longMark:'previous',exactYoon:true}");
  await checkContinuation('ピッチャー','ちゃ','ち');
  assert.equal(run("lastChar('スキーー')"),'き');
  assert.equal(run("splitMora('ピッチャー').at(-1)"),'（あ）');
  context.ST.tail='';
  context.mikan=await context.dictionary.reading('みかん');
  assert.equal(run("isEndWord('ミカン')"),true);
  assert.equal(run('chooseCpuFromPool([mikan])'),null);
  run('activeLinkRules.allowNLink=true');
  assert.equal(run("isEndWord('ミカン')"),false);
  assert.equal(run('chooseCpuFromPool([mikan]).reading'),'みかん');
  await checkContinuation('ミカン','ん','ん');
  assert.ok(run("getPool().some(row=>row.reading==='んじゃめな')"),'The dictionary suggests N’Djamena');
  assert.equal(run("firstChar('ンジャメナ')"),'ん');
  console.log(`PASS: local rules, long-vowel explanations, CPU and hints, and ${rows.length} dictionary rows`);
})().catch(error=>{console.error(error);process.exitCode=1;});
