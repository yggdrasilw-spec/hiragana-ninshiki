/* Build only validated geography entries. Never append them to whitelist.csv. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const {compileRows,profiles}=require('./build-shiritori-delivery.cjs');

const MAP_SOURCE='https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html';
const MAP_LICENSE='https://creativecommons.org/licenses/by/4.0/';
function mapRegistrations(root){
  const file=path.join(root,'data/japan-places/map-assets.json');
  if(!fs.existsSync(file))return {byId:new Map(),text:''};
  const text=fs.readFileSync(file,'utf8');
  const data=JSON.parse(text);
  if(data.schema!==1||!Array.isArray(data.items))throw Error('Invalid Japan place map registry');
  const byId=new Map(),usedCodes=new Set(),usedHashes=new Set();
  let published;
  for(const record of data.items){
    const {id,code,prefecture,county,word,asset,files,source,licenseUrl,credit}=record;
    const image=files?.webp;
    if(!/^jp-[a-f0-9]{24}$/.test(id)||byId.has(id)||!/^\d{5}$/.test(code)||usedCodes.has(code)||
       typeof prefecture!=='string'||typeof county!=='string'||typeof word!=='string'||
       asset!=='assets/shiritori/jp-n03-2026-'+code+'.webp'||
       source!==MAP_SOURCE||licenseUrl!==MAP_LICENSE||typeof credit!=='string'||!credit||
       !image||path.posix.basename(asset)!==image.filename||
       !/^[0-9a-f]{64}$/.test(image.sha256)||usedHashes.has(image.sha256))
      throw Error('Invalid or repeated Japan place map: '+id);
    const localFile=path.join(root,asset);
    if(fs.existsSync(localFile)){
      const bytes=fs.readFileSync(localFile);
      if(hash(bytes)!==image.sha256||bytes.length!==image.bytes)throw Error('Japan place map hash mismatch: '+id);
    }else{
      // Map assets are stored in R2 and are absent from a clean Git checkout.
      published??=new Map(JSON.parse(fs.readFileSync(path.join(root,'data/image-coverage/r2-assets.json'),'utf8'))
        .entries.map(entry=>[entry.key,entry]));
      const item=published.get(asset);
      if(item?.bucket!=='shiritori-images'||item.contentType!=='image/webp'||
         item.sha256!==image.sha256||item.bytes!==image.bytes)
        throw Error('Japan place map differs from the R2 inventory: '+id);
    }
    usedCodes.add(code);usedHashes.add(image.sha256);byId.set(id,record);
  }
  return {byId,text};
}
function mapImageQuery(entry,source,registration){
  const map=registration.byId.get(entry.id);
  if(!map)return {ja:entry.word,en:null,asset:null,mode:'none',credit:null,category:'other',source};
  const prefix=map.prefecture+map.county;
  const isMunicipality=entry.kind==='municipality'&&entry.locations.length===1&&entry.locations[0]===prefix&&
    entry.sources.every(record=>record.dataset==='japan-post'&&record.code===map.code)&&map.mapsQuery===prefix+entry.word;
  const isPrefecture=entry.kind==='prefecture'&&entry.locations.length===1&&entry.locations[0]==='日本'&&
    map.prefecture===entry.word&&map.county===''&&map.codeKind==='JIS X 0401'&&
    /^(0[1-9]|[1-3]\d|4[0-7])$/.test(map.prefectureCode)&&map.code===map.prefectureCode+'000'&&
    entry.sources.every(record=>record.dataset==='japan-post'&&/^\d{5}$/.test(record.code)&&record.code.startsWith(map.prefectureCode))&&
    map.mapsQuery===entry.word;
  if(map.kind!==entry.kind||entry.word!==map.word||entry.reading!==map.reading||entry.meaning!==map.meaning||
     (!isMunicipality&&!isPrefecture))
    throw Error('Japan place map differs from the dictionary: '+entry.id);
  registration.byId.delete(entry.id);
  return {ja:entry.word,en:null,asset:map.asset,mode:'asset',credit:map.credit,category:'other',
    source:{...source,mapQuery:map.mapsQuery,references:[...(source.references||[]),
      {title:map.credit+'（CC BY 4.0）',url:MAP_SOURCE},
      {title:'行政区域データのライセンス',url:MAP_LICENSE}]}};
}

function build(root,core){
  const read=f=>fs.readFileSync(path.join(root,f),'utf8');
  const text=read('data/japan-places/entries.jsonl'),metadata=JSON.parse(read('data/japan-places/metadata.json'));
  if(metadata.entriesSha256!==hash(text))throw Error('Geography entry hash mismatch');
  const legacyEntries=text.trim().split('\n').map(JSON.parse);
  if(legacyEntries.length!==metadata.entries||new Set(legacyEntries.map(entry=>entry.reading)).size!==metadata.readings)
    throw Error('Geography count mismatch');
  const roadText=read('data/japan-places/road-stations.json'),road=JSON.parse(roadText);
  if(road.schema!==1||road.entries.length+road.coreSupplements.length!==road.registered)
    throw Error('Road station count mismatch');
  const coreByReading=new Map(core.rows.map(row=>[row.reading,row]));
  for(const supplement of road.coreSupplements){
    const row=coreByReading.get(supplement.reading);
    if(!row?.words.some((word,i)=>word===supplement.word&&row.meanings[i]===supplement.meaning&&row.imagequeries[i].source?.details))
      throw Error('Road station supplement is stale: '+supplement.word);
  }
  const entries=[...legacyEntries,...road.entries],grouped=new Map(),ids=new Set();
  const registration=mapRegistrations(root);
  for(const entry of entries){
    if(ids.has(entry.id)||entry.level!==5||!/^[ぁ-ゖー]{2,}$/.test(entry.reading)||!entry.sources.length)throw Error('Invalid geography entry: '+entry.id);ids.add(entry.id);
    let row=grouped.get(entry.reading);
    if(!row){row={reading:entry.reading,words:[],meanings:[],meaningLevels:[],imagequeries:[],genres:[],level:5};grouped.set(entry.reading,row);}
    const station=entry.kind==='station';
    let source=station?{title:'station_database / Seo-4d696b75（地名・読みを加工）',url:'https://github.com/Seo-4d696b75/station_database',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'}:{title:'日本郵便 郵便番号データ（地名・読みを加工）',url:'https://www.post.japanpost.jp/service/search/zipcode/download/utf-zip.html'};
    if(entry.kind==='road-station'){
      const [record]=entry.sources;
      if(record.dataset!=='mlit-road-stations'||entry.locations.length!==1||!record.readingEvidence)
        throw Error('Invalid road station source: '+entry.id);
      source={...road.source,checkedAt:road.checkedAt,
        references:[...road.source.references,...record.references]};
    }
    row.words.push(entry.word);row.meanings.push(entry.meaning);row.meaningLevels.push(5);row.genres.push('japanPlace');
    row.imagequeries.push(mapImageQuery(entry,source,registration));
  }
  if(registration.byId.size)throw Error('Unmatched Japan place map registrations');
  const sourceText=text+'\0'+roadText+(registration.text?'\0'+registration.text:'');
  const result=compileRows([...grouped.values()],hash(sourceText));
  result.manifest.coreSha256=core.manifest.sourceSha256;
  result.manifest.overlapProfiles=profiles(core.rows.filter(r=>grouped.has(r.reading)));
  result.manifest.name=metadata.name;result.manifest.meanings=entries.length;
  result.files.set('index.json',JSON.stringify(result.manifest)+'\n');
  return result;
}
function run(root,core,check=false){
  const result=build(root,core),out=path.join(root,'data/shiritori-delivery/japan-places');
  for(const [name,body] of result.files){const dest=path.join(out,name);
    if(check){if(!fs.existsSync(dest)||fs.readFileSync(dest,'utf8')!==body)throw Error('Stale geography payload: '+name);}
    else {fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,body);}}
  console.log(JSON.stringify({pack:'japan-places',readings:result.rows.length,meanings:result.manifest.meanings,chunks:result.manifest.chunks.length,indexBytes:Buffer.byteLength(result.files.get('index.json')),maxChunkBytes:Math.max(...result.manifest.chunks.map(c=>c.bytes))}));
  return result;
}
module.exports={build,run};
if(require.main===module){const root=path.resolve(__dirname,'..');run(root,require('./build-shiritori-delivery.cjs').build(root),process.argv.includes('--check'));}
