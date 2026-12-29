const assert=require('node:assert/strict');
const Catalog=require('../shiritori-dictionary.js');
const row=(reading,word=reading)=>({reading,level:1,words:[word],meanings:['meaning'],meaningLevels:[1],genres:['general'],imagequeries:[{}]});
const manifest=(file,reading='あ',sha='a',extra={})=>({schema:1,sourceSha256:sha,readings:[[reading,1,0]],chunks:[{file,head:reading[0],count:1,profiles:[[[['general',1]],1]]}],...extra});
const ok=x=>({ok:true,status:200,json:async()=>structuredClone(x)});
const status=n=>({ok:false,status:n,json:async()=>null});
const base='./data/shiritori-delivery/';
let tested=0;
async function run(){
  for(const cause of ['http','json','payload','network','timeout']){
    const calls=[];let fail=true;
    const d=new Catalog({fetcher:async(url,opt)=>{
      calls.push([url,opt.cache]);
      if(url.endsWith('index.json'))return ok(manifest('a.json'));
      if(fail){fail=false;
        if(cause==='http')return status(404);
        if(cause==='json')return {ok:true,json:async()=>{throw SyntaxError()}};
        if(cause==='payload')return ok([row('い')]);
        if(cause==='network')throw TypeError('network');
        if(cause==='timeout')return new Promise((_,reject)=>opt.signal.addEventListener('abort',()=>reject(new Error('abort'))));
      }
      return ok([row('あ')]);
    }});
    await d.init();
    let timer;
    if(cause==='timeout'){timer=global.setTimeout;global.setTimeout=(fn,ms,...a)=>timer(fn,5,...a);}
    try{
      const [a,b]=await Promise.all([d.reading('あ'),d.prepare('あ',1,['general'])]);
      assert.equal(a.reading,'あ');assert.equal(b.length,1);
      assert.deepEqual(calls.filter(c=>c[0].endsWith('a.json')).map(c=>c[1]),['force-cache','reload']);
      await d.prepare('あ',1,['general']);await d.reading('あ');assert.equal(calls.length,3);tested++;
    }finally{if(timer)global.setTimeout=timer}
  }
  // A changed manifest points to a new content-addressed shard. Permanent
  // failure must reject (never return an incomplete pool or a false win).
  let revision='a';let calls=[];
  const d=new Catalog({fetcher:async(url,opt)=>{calls.push([url,opt.cache]);if(url.endsWith('index.json'))return ok(manifest(revision+'.json','あ',revision));return revision==='a'?status(404):ok([row('あ','new')])}});
  await d.init();d.add(row('い','learned'));
  await assert.rejects(d.prepare('あ',1,['general']),e=>e.code==='http'&&e.status===404);
  assert.deepEqual(d.poolRows('あ',1,['general']),[]);assert.equal(d.pending.size,0);
  revision='b';await d.init();assert.equal((await d.reading('あ')).words[0],'new');assert.equal((await d.reading('い')).words[0],'learned');tested++;
  // Malformed index recovery uses a fresh fetch, and optional pack swap
  // rejects inconsistent revisions while retaining the last usable snapshot.
  let idxCount=0,coreSha='a',packCore='a';
  const g=new Catalog({fetcher:async(url,opt)=>{
    if(url===base+'index.json'){idxCount++;return idxCount===1?ok({schema:0}):ok(manifest(coreSha+'.json','あ',coreSha))}
    if(url===base+'japan-places/index.json')return ok(manifest('geo.json','い','geo',{coreSha256:packCore,overlapProfiles:[]}));
    if(url.endsWith('geo.json'))return ok([row('い','geo')]);
    return ok([row('あ',coreSha)]);
  }});
  await g.init({japanPlaces:true});assert.equal(idxCount,2);
  const previous=g.core,oldPack=g.extra;
  coreSha='b';await assert.rejects(g.init({japanPlaces:true}),e=>e.code==='revision');
  assert.equal(g.core,previous);assert.equal(g.extra,oldPack);assert.equal(g.manifest.sourceSha256,'a');
  packCore='b';await g.init({japanPlaces:true});assert.equal(g.manifest.sourceSha256,'b');assert.equal((await g.reading('い')).words[0],'geo');tested++;
  // A successful read from an old snapshot must not be returned after swap.
  let release,requested,revision2='a';const requestedGate=new Promise(r=>requested=r);
  const h=new Catalog({fetcher:async(url,opt)=>{
    if(url.endsWith('index.json'))return ok(manifest(revision2+'.json','あ',revision2));
    if(url.endsWith('a.json')){requested();return new Promise(r=>release=()=>r(ok([row('あ','old')])))}
    return ok([row('あ','new')]);
  }});
  await h.init();const reading=h.reading('あ');await requestedGate;
  revision2='b';await h.init();release();assert.equal((await reading).words[0],'new');tested++;
  console.log(tested+' dictionary recovery scenarios pass');
}
run().catch(e=>{console.error(e);process.exitCode=1});
