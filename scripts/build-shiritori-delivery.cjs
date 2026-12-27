/* Compile CSV/editorial decisions into a reading index and bounded payloads. */
const fs=require('node:fs'), path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function build(root,{representativeLedgerRoot=root}={}){
  const read=f=>fs.readFileSync(path.join(root,f),'utf8');
  const csv=read('whitelist.csv'),html=read('shiritori.html');
  const context=vm.createContext({});context.window=context;
  for(const file of ['shiritori-image-policy.js','shiritori-vocabulary.js','shiritori-grade-policy.js','shiritori-mrs-details.js','shiritori-meaning-sources.js','shiritori-synonyms.js'])vm.runInContext(read(file),context);
  if(context.ShiritoriGradePolicy.sourceSha256!==hash(csv))throw Error('Grade policy is stale: rebuild grade bands before delivery');
  const parser=html.match(/function parseCSV\([\s\S]*?return Array.from\(map.values\(\)\);\s*}/)?.[0];
  if(!parser)throw Error('CSV parser not found');
  vm.runInContext(parser,context);
  const rows=context.parseCSV(csv,true);
  const synonyms=new Set();
  for(const row of rows)row.imagequeries.forEach((query,i)=>{
    if(!query.synonym)return;
    const key=[row.reading,row.words[i],row.meanings[i]].join('\t');
    if(synonyms.has(key))throw Error('Duplicate dictionary sense in synonyms: '+key);
    synonyms.add(key);
  });
  if(synonyms.size!==context.ShiritoriSynonyms.size)throw Error('Synonyms contain unmatched exact meanings');
  const attached=rows.reduce((count,row)=>count+row.words.filter((word,i)=>
    context.ShiritoriMrsDetails.get(row.reading,word,row.meanings[i])).length,0);
  if(attached!==context.ShiritoriMrsDetails.entries.length)throw Error('Mrs. GREEN APPLE details are stale: unmatched exact meanings');
  const scienceFile=path.join(root,'data/science/entries.jsonl');
  const science=new Map(fs.existsSync(scienceFile)?fs.readFileSync(scienceFile,'utf8').trim().split('\n').filter(Boolean).map(line=>{const e=JSON.parse(line);return [[e.reading,e.word,e.meaning].join('\t'),e];}):[]);
  const mangaFile=path.join(root,'data/manga/entries.jsonl');
  const manga=new Map(fs.existsSync(mangaFile)?fs.readFileSync(mangaFile,'utf8').trim().split('\n').filter(Boolean).map(line=>{const e=JSON.parse(line);return [[e.reading,e.word,e.meaning].join('\t'),e];}):[]);
  const companyFile=path.join(root,'data/companies-brands/entries.jsonl');
  const companies=new Map(fs.existsSync(companyFile)?fs.readFileSync(companyFile,'utf8').trim().split('\n').filter(Boolean).map(line=>{const e=JSON.parse(line);return [[e.reading,e.word,e.meaning].join('\t'),e];}):[]);
  const companyMatched=new Set();
  const geoFile=path.join(root,'data/geohistory5000/entries.jsonl');
  const geo=new Map(fs.existsSync(geoFile)?fs.readFileSync(geoFile,'utf8').trim().split('\n').filter(Boolean).map(line=>{const e=JSON.parse(line);return [[e.reading,e.word,e.meaning].join('\t'),e];}):[]);
  const geoMatched=new Set();
  const mangaMatched=new Set();
  const generalFile=path.join(root,'data/general10000/entries.jsonl');
  const general=new Map(fs.existsSync(generalFile)?fs.readFileSync(generalFile,'utf8').trim().split('\n').filter(Boolean).map(line=>{const e=JSON.parse(line);return [[e.reading,e.word,e.meaning].join('\t'),e];}):[]);
  const generalMatched=new Set();
  const onomatopoeiaFile=path.join(root,'data/onomatopoeia/entries.jsonl');
  const onomatopoeia=new Map(fs.existsSync(onomatopoeiaFile)?fs.readFileSync(onomatopoeiaFile,'utf8').trim().split('\n').filter(Boolean).map(line=>{const e=JSON.parse(line);return [[e.reading,e.word,e.meaning].join('\t'),e];}):[]);
  const onomatopoeiaMatched=new Set();
  const relatedNames=['2026-11-16-common4262.entries.json','2026-11-15-request-related.entries.json','2026-11-16-modern-safe.entries.json','2026-11-16-life-family.entries.json','2026-11-16-life-family-02.entries.json',
    ...fs.readdirSync(path.join(root,'data/dictionary-imports')).filter(file=>/^2026-11-16-related-closure(?:-\d+)?\.entries\.json$/.test(file)).sort()];
  const relatedFiles=relatedNames.map(file=>path.join(root,'data/dictionary-imports',file));
  const related=new Map(relatedFiles.flatMap(file=>fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')).filter(e=>!e.withdrawn).map(e=>[[e.reading,e.word,e.meaning].join('\t'),e]):[]));
  const relatedMatched=new Set();
  const matched=new Set();
  for(const row of rows)row.genres=row.words.map((w,i)=>{
    const key=[row.reading,w,row.meanings[i]].join('\t'),entry=science.get(key);
    if(entry){
      if(!context.ShiritoriVocabulary.categories[entry.genre]||!entry.source?.url?.startsWith('https://'))throw Error('Invalid science metadata: '+w);
      row.imagequeries[i].source=entry.source;matched.add(key);return entry.genre;
    }
    const addition=related.get(key);
    if(addition){
      if(!context.ShiritoriVocabulary.categories[addition.genre]||!addition.source?.url?.startsWith('https://'))throw Error('Invalid related-vocabulary metadata: '+w);
      row.imagequeries[i].source=addition.source;relatedMatched.add(key);return addition.genre;
    }
    const company=companies.get(key);
    if(company){
      if(!['company','brand'].includes(company.genre)||!company.source?.url?.startsWith('https://'))throw Error('Invalid company/brand source: '+w);
      row.imagequeries[i].source=company.source;companyMatched.add(key);return company.genre;
    }
    const comic=manga.get(key);
    if(comic){
      if(comic.genre!=='fiction'||!comic.source?.url?.startsWith('https://ndlsearch.ndl.go.jp/books/R100000002-'))throw Error('Invalid manga metadata: '+w);
      row.imagequeries[i].source=comic.source;mangaMatched.add(key);return comic.genre;
    }
    const historical=geo.get(key);
    if(historical){
      if(!['society','place'].includes(historical.genre)||!/^https:\/\/www\.wikidata\.org\/wiki\/Q[0-9]+$/.test(historical.source?.url||''))throw Error('Invalid geography/history metadata: '+w);
      row.imagequeries[i].source=historical.source;geoMatched.add(key);return historical.genre;
    }
    const mimetic=onomatopoeia.get(key);
    if(mimetic){
      if(mimetic.genre!=='onomatopoeia'||!mimetic.source?.url?.startsWith('https://'))throw Error('Invalid onomatopoeia source: '+w);
      row.imagequeries[i].source=mimetic.source;onomatopoeiaMatched.add(key);return mimetic.genre;
    }
    const ordinary=general.get(key);
    if(ordinary){
      if(!ordinary.source?.url?.startsWith('https://')||!ordinary.source.jmdictIds?.length)throw Error('Invalid general vocabulary source: '+w);
      row.imagequeries[i].source=ordinary.source;generalMatched.add(key);
    }
    return context.ShiritoriVocabulary.category(w,row.meanings[i],row.imagequeries[i]?.ja);
  });
  if(relatedMatched.size!==related.size)throw Error('Related-vocabulary metadata is stale: unmatched exact meanings');
  if(onomatopoeiaMatched.size!==onomatopoeia.size)throw Error('Onomatopoeia metadata is stale: unmatched exact meanings');
  if(generalMatched.size!==general.size)throw Error('General vocabulary metadata is stale: unmatched exact meanings');
  if(geoMatched.size!==geo.size)throw Error('Geography/history metadata is stale: unmatched exact meanings');
  if(matched.size!==science.size)throw Error('Science metadata is stale: unmatched exact meanings');
  if(mangaMatched.size!==manga.size)throw Error('Manga metadata is stale: unmatched exact meanings');
  if(companyMatched.size!==companies.size)throw Error('Company/brand metadata is stale: unmatched exact meanings');
  // Researched corrections take precedence over inherited source labels. The
  // same exact-key supplement is applied by the CSV fallback parser above.
  for(const row of rows)row.words.forEach((word,i)=>{
    const source=context.ShiritoriMeaningSources.get(row.reading,word,row.meanings[i]);
    if(source)row.imagequeries[i].source={...(row.imagequeries[i].source||{}),...source};
  });
  const senseCatalog=require('./shiritori-named-senses.cjs');
  const named=senseCatalog.load(root),reviewedGeneral=senseCatalog.loadReviewedGeneral(root);
  for(const row of rows){
    const flags=row.words.map((word,i)=>{
      const meaning=row.meanings[i],key=senseCatalog.key({reading:row.reading,word,meaning});
      if(reviewedGeneral.has(key))return false;
      return named.has(key)||context.ShiritoriVocabulary.namedAt(row,i)||null;
    });
    if(flags.some(flag=>flag!==null))row.namedSenses=flags;
  }
  const representativePlans = require('./shiritori-representative-images.cjs').apply(root,csv,rows,representativeLedgerRoot);
  return { ...compileRows(rows,hash(csv)), representativePlans };
}
function profiles(list){
  const counts=new Map();
  for(const r of list){const p={};r.genres.forEach((g,i)=>p[g]=Math.min(p[g]||6,r.meaningLevels[i]));
    const key=JSON.stringify(Object.entries(p).sort());counts.set(key,(counts.get(key)||0)+1);}
  return [...counts].map(([p,count])=>[JSON.parse(p),count]);
}
function compileRows(rows,sourceSha256){
  const small={'ぁ':'あ','ぃ':'い','ぅ':'う','ぇ':'え','ぉ':'お','ゃ':'や','ゅ':'ゆ','ょ':'よ','っ':'つ','ゎ':'わ','ゕ':'か','ゖ':'け'};
  const head=s=>small[s[0]]||s[0],groups=new Map(),index=[],chunks=[],files=new Map();
  for(const row of rows){const h=head(row.reading);if(!groups.has(h))groups.set(h,[]);groups.get(h).push(row);}
  for(const [h,list] of groups){
    for(let start=0;start<list.length;start+=128){
      const batch=list.slice(start,start+128),body=JSON.stringify(batch)+'\n',id=chunks.length;
      const file=`chunks/${h.codePointAt(0).toString(16)}-${hash(body).slice(0,20)}.json`;
      files.set(file,body);chunks.push({head:h,file,bytes:Buffer.byteLength(body),count:batch.length,profiles:profiles(batch)});
      batch.forEach(r=>index.push([r.reading,r.level,id]));
    }
  }
  const manifest={schema:1,sourceSha256,readings:index,chunks};
  files.set('index.json',JSON.stringify(manifest)+'\n');
  return {files,rows,manifest};
}
function run(root,check=false){
  const result=build(root),out=path.join(root,'data/shiritori-delivery');
  for(const [name,body] of result.files){const dest=path.join(out,name);
    if(check){if(!fs.existsSync(dest)||fs.readFileSync(dest,'utf8')!==body)throw Error(`Stale delivery file: ${name}`);}
    else {fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,body);}}
  console.log(JSON.stringify({check,readings:result.rows.length,chunks:result.manifest.chunks.length,indexBytes:Buffer.byteLength(result.files.get('index.json')),maxChunkBytes:Math.max(...result.manifest.chunks.map(c=>c.bytes)),sourceBytes:fs.statSync(path.join(root,'whitelist.csv')).size}));
  if(fs.existsSync(path.join(root,'data/japan-places/metadata.json')))require('./build-shiritori-geography.cjs').run(root,result,check);
  return result;
}
module.exports={build,run,compileRows,profiles};
if(require.main===module){
  const root=path.resolve(__dirname,'..');
  if(process.argv.includes('--representative-preflight')){
    const option=process.argv.indexOf('--source-root');
    if(option>=0 && !process.argv[option+1])throw Error('--source-root requires a local checkout path');
    const sourceRoot=option>=0 ? path.resolve(process.argv[option+1]) : root;
    const { representativePlans, manifest }=build(sourceRoot,{representativeLedgerRoot:root});
    console.log(JSON.stringify({dictionarySha256:manifest.sourceSha256,representativePlans},null,2));
  }else run(root,process.argv.includes('--check'));
}
