const {test}=require('node:test');
const assert=require('node:assert/strict');
const {key,senseHash,registerPlans}=require('../scripts/shiritori-representative-images.cjs');

const A='assets/shiritori/rep-test.png';
function fixture(){
  const dictionary=[
    {id:1,reading:'はし',word:'橋',meaning:'水の上などをわたるための通り道。',level:1,mode:'none',asset:''},
    {id:2,reading:'はし',word:'はし',meaning:'水の上などをわたるための通り道。',level:3,mode:'none',asset:''},
    {id:3,reading:'はし',word:'箸',meaning:'物を食べるときに使う二本の細い棒。',level:1,mode:'asset',asset:'assets/shiritori/chopsticks.png'}
  ];
  const rows=[{reading:'はし',level:1,words:dictionary.map(r=>r.word),meanings:dictionary.map(r=>r.meaning),meaningLevels:[2,4,1],
    genres:['other','other','other'],imagequeries:dictionary.map(r=>({ja:r.word,mode:r.mode,asset:r.asset}))}];
  const groups=[{reading:'はし',displayOnly:true,reviewBasis:'same-reading-identical-definition',representativeId:1,
    members:dictionary.slice(0,2).map((r,i)=>({id:r.id,word:r.word,meaning:r.meaning,level:[2,4][i],genre:'other'}))}];
  const asset={...dictionary[0],sha256:'a'.repeat(64),status:'reviewed',review:'checked',credit:'教材図'};
  const ledger={version:1,approvals:[{representativeId:1,
    members:dictionary.slice(0,2).map((r,i)=>({id:r.id,senseSha256:senseHash(r),dictionaryLevel:r.level,runtimeLevel:[2,4][i],
      reviewedPreviouslyUnillustrated:true})),
    review:{baseCommit:'b'.repeat(40),sourceUrl:'https://example.org/source',rights:'original',rationale:'同じ意味を示す絵'},
    picture:{state:'ready',asset:A,sha256:asset.sha256},caption:'川を わたるための みち。'}]};
  return {dictionary,rows,groups,ledger,asset,alternateKeys:new Set(),manifestAsset:path=>path===A?asset:null};
}

test('only approved exact meaning gains an image reference; levels and homonyms remain intact',()=>{
  const f=fixture(), before=structuredClone(f.rows);
  assert.deepEqual(registerPlans(f),[{representativeId:1,action:'display-representative',memberIds:[1,2]}]);
  for(const i of [0,1]){
    const q=f.rows[0].imagequeries[i];
    assert.equal(q.representativePicture.asset,A);
    assert.equal(q.representativePicture.caption,'川を わたるための みち。');
    delete q.representativePicture;
  }
  assert.deepEqual(f.rows,before);
});

test('ordinary image planner is untouched; explicit planned approval has no published image',()=>{
  const f=fixture(), before=structuredClone(f.rows);
  f.ledger.approvals[0].picture={state:'planned'};
  assert.deepEqual(registerPlans(f),[{representativeId:1,action:'generate-representative',memberIds:[1,2]}]);
  assert.deepEqual(f.rows,before);
  f.ledger.approvals=[];
  assert.deepEqual(registerPlans(f),[]);
});

for(const [name, mutate, error] of [
  ['no equivalence approval', f=>{f.groups[0].reviewBasis='unreviewed';},/exact-equivalence/],
  ['wrong sense at same spelling',f=>{f.dictionary[1].meaning='別の意味';},/stale/],
  ['different reading',f=>{f.dictionary[1].reading='ばし';},/stale/],
  ['changed level',f=>{f.rows[0].meaningLevels[1]=5;},/stale/],
  ['duplicate runtime sense',f=>{f.rows.push(structuredClone(f.rows[0]));},/ambiguous/],
  ['prior explanation-only decision',f=>{delete f.ledger.approvals[0].members[1].reviewedPreviouslyUnillustrated;},/prior image policy/],
  ['existing primary',f=>{f.dictionary[1].asset='assets/shiritori/original.png';},/equivalent already/],
  ['existing alternate',f=>{f.alternateKeys.add(key(f.dictionary[1]));},/alternate image/],
  ['ambiguous named meaning',f=>{f.rows[0].namedSenses=[false,true,false];},/named or provisional/],
  ['provisional source',f=>{f.rows[0].imagequeries[0].source={reviewStatus:'science-provisional'};},/provisional/],
  ['rights unknown',f=>{f.ledger.approvals[0].review.rights='unverified';},/rights approval/],
  ['wrong uploaded image',f=>{f.asset.meaning='違う意味';},/provenance/],
  ['overlapping approvals do not apply a partial result',f=>{f.ledger.approvals.push(structuredClone(f.ledger.approvals[0]));},/overlapping/],
]){
  test(name,()=>{
    const f=fixture();
    mutate(f);
    assert.throws(()=>registerPlans(f),error);
    assert.ok(f.rows.every(row=>row.imagequeries.every(query=>!query.representativePicture)));
  });
}
test('paintings cannot be approved for AI generation; official scans retain rights credit',()=>{
  const f=fixture();
  f.paintingKeys=new Set([key(f.dictionary[0])]);
  const approval=f.ledger.approvals[0];
  const ready=approval.picture;
  approval.picture={state:'planned'};
  assert.throws(()=>registerPlans(f),/painting requires/);
  approval.picture=ready;
  Object.assign(approval.review,{rights:'verified-license',licenseUrl:'https://example.org/license',
    artwork:{sourceType:'official-work-image',publicDomain:true,title:'作品',artist:'作者',holdingInstitution:'所蔵館'}});
  assert.throws(()=>registerPlans(f),/official source/);
  Object.assign(f.asset,{sourceType:'public-domain-artwork',sourceUrl:approval.review.sourceUrl,licenseUrl:approval.review.licenseUrl});
  registerPlans(f);
  assert.match(f.rows[0].imagequeries[1].representativePicture.credit,/作品.*作者.*所蔵館/);
});
module.exports={fixture};


const fs=require('node:fs'), vm=require('node:vm'),path=require('node:path');
test('the app renderer displays the approved local asset and safely escapes its caption', async()=>{
  const page=fs.readFileSync(path.join(__dirname,'..','shiritori.html'),'utf8');
  const functionSource=name=>page.match(new RegExp('^(?:async )?function '+name+'\\([^]*?^\\}', 'm'))[0];
  const context=vm.createContext({
    canLoadImage:async url=>!url.includes('missing'),localImageAsset:asset=>asset||null,IMG_CACHE:new Map(),
    // The app escapes metadata before interpolation in the image caption.
    escH:text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  });
  vm.runInContext(functionSource('fetchImg')+'\n'+functionSource('renderImgHtml'),context);
  const picture={asset:A,credit:'教材図',caption:'<川を わたる>'};
  const image=await context.fetchImg({mode:'none',representativePicture:picture});
  assert.equal(image.url,A);
  const rendered=context.renderImgHtml(image.url,image.credit);
  assert.match(rendered,/representative-image-caption/);
  assert.match(rendered,/&lt;川を わたる&gt;/);
  assert.doesNotMatch(rendered,/<川を わたる>/);
  assert.equal((await context.fetchImg({mode:'none',representativePicture:{...picture,asset:'missing'}})).url,null);
  assert.equal((await context.fetchImg({mode:'none'})).url,null);
  const prior=await context.fetchImg({mode:'asset',asset:'assets/shiritori/existing.png',representativePicture:picture});
  assert.equal(prior.url,'assets/shiritori/existing.png');
});
