/* The full dictionary and grade-policy script are build inputs, never startup downloads. */
(function(root){
  class DictionaryError extends Error {
    constructor(code,file='',status=0){super('Dictionary '+code+(status?' HTTP '+status:''));this.name='DictionaryError';this.code=code;this.file=file;this.status=status;}
  }
  class Dictionary {
    constructor({normalize=s=>s,head=s=>s[0]||'',fetcher=(...args)=>fetch(...args),base='./data/shiritori-delivery/'}={}){
      this.normalize=normalize;this.head=head;this.fetcher=fetcher;this.base=base;
      this.index=new Map();this.loaded=new Map();this.pending=new Map();this.learned=new Map();this.pool=null;
    }
    async json(file,revalidate=false,validate=value=>value){
      // Content-addressed immutable shards stay cached on ordinary turns. On
      // transport, HTTP, parse or payload failure retry once without using the
      // cached response. The index is larger than a shard.
      let error;
      for(let attempt=0;attempt<2;attempt++){
        const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),file==='index.json'?30000:20000);
        try{
          const response=await this.fetcher(this.base+file,{cache:attempt?'reload':revalidate?'no-cache':'force-cache',signal:controller.signal});
          if(!response.ok)throw new DictionaryError('http',file,response.status);
          let body;try{body=await response.json();}catch(e){if(controller.signal.aborted)throw e;throw new DictionaryError('json',file);}
          return validate(body);
        }catch(e){
          error=e instanceof DictionaryError?e:new DictionaryError(controller.signal.aborted?'timeout':'network',file);
        }finally{clearTimeout(timer);}
      }
      throw error;
    }
    init(){
      if(this.initializing)return this.initializing;
      this.initializing=this.loadIndex().finally(()=>{this.initializing=null;});return this.initializing;
    }
    async loadIndex(){
      const {manifest,index}=await this.json('index.json',true,manifest=>{
        if(manifest?.schema!==1||!Array.isArray(manifest.readings)||!Array.isArray(manifest.chunks)||
          manifest.chunks.some(c=>!c||typeof c.file!=='string'||!Number.isInteger(c.count)||!Array.isArray(c.profiles)))
          throw new DictionaryError('index','index.json');
        const index=new Map();
        for(const entry of manifest.readings){
          if(!Array.isArray(entry))throw new DictionaryError('index','index.json');
          const [reading,level,chunk]=entry;
          if(typeof reading!=='string'||!manifest.chunks[chunk])throw new DictionaryError('index','index.json');
          index.set(this.normalize(reading),{reading,level,chunk,_indexOnly:true,words:[reading],meanings:[''],meaningLevels:[level],imagequeries:[]});
        }
        return {manifest,index};
      });
      this.manifest=manifest;this.index=index;this.loaded=new Map();this.pending=new Map();this.pool=null;this.poolSequence=0;
      return [...index.values()];
    }
    eligible(chunk,level,genres){return chunk.profiles.reduce((sum,[profile,count])=>sum+(profile.some(([g,l])=>l<=level&&genres.includes(g))?count:0),0);}
    count(level,genres){return this.manifest?.chunks.reduce((n,c)=>n+this.eligible(c,level,genres),0)||0;}
    heads(level,genres){return [...new Set((this.manifest?.chunks||[]).filter(c=>this.eligible(c,level,genres)).map(c=>c.head))];}
    poolKey(head,level,genres){return JSON.stringify([head,level,[...genres].sort()]);}
    poolRows(head,level,genres){return this.pool?.key===this.poolKey(head,level,genres)?this.pool.rows:[];}
    lookup(value){
      const n=this.normalize(value),entry=this.index.get(n);
      if(this.learned.has(n))return this.learned.get(n);
      if(!entry)return null;
      return this.loaded.get(entry.chunk)?.find(r=>this.normalize(r.reading)===n)||this.pool?.rows.find(r=>this.normalize(r.reading)===n)||entry;
    }
    async chunk(id){
      if(this.loaded.has(id)){const rows=this.loaded.get(id);this.loaded.delete(id);this.loaded.set(id,rows);return rows;}
      if(this.pending.has(id))return this.pending.get(id);
      const descriptor=this.manifest?.chunks[id],index=this.index,loaded=this.loaded,pending=this.pending;
      if(!descriptor)throw new DictionaryError('index','index.json');
      const promise=this.json(descriptor.file,false,rows=>{
        if(!Array.isArray(rows)||rows.length!==descriptor.count||rows.some(r=>!r||index.get(this.normalize(r.reading))?.chunk!==id||!Array.isArray(r.genres)||!Array.isArray(r.words)||!Array.isArray(r.meanings)||!Array.isArray(r.meaningLevels)||!Array.isArray(r.imagequeries)))
          throw new DictionaryError('payload',descriptor.file);
        return rows;
      }).then(rows=>{
        loaded.set(id,rows);while(loaded.size>12)loaded.delete(loaded.keys().next().value);return rows;
      }).finally(()=>pending.delete(id));
      this.pending.set(id,promise);return promise;
    }
    async reading(value){
      const row=this.lookup(value);if(!row?._indexOnly)return row;
      const rows=await this.chunk(row.chunk);return rows.find(r=>this.normalize(r.reading)===this.normalize(value))||null;
    }
    async prepare(head,level,genres){
      if(!this.manifest)throw new DictionaryError('not-ready','index.json');
      const key=this.poolKey(head,level,genres);if(this.pool?.key===key)return this.pool.rows;
      const index=this.index,sequence=++this.poolSequence;
      const ids=this.manifest.chunks.flatMap((c,i)=>c.head===head&&this.eligible(c,level,genres)?[i]:[]);
      // Bound simultaneous requests when a large geographical dictionary shares a head.
      const batches=[];for(let start=0;start<ids.length;start+=4)batches.push(...await Promise.all(ids.slice(start,start+4).map(id=>this.chunk(id))));
      const rows=batches.flat();if(index===this.index&&sequence===this.poolSequence)this.pool={key,rows};return rows;
    }
    add(row){this.learned.set(this.normalize(row.reading),row);}
  }
  // Optional packs have their own indexes; ordinary games never fetch their catalogs.
  class Catalog {
    constructor(options={}){
      this.options=options;this.core=new Dictionary(options);this.extra=null;this.index=new Map();
    }
    get manifest(){return this.core.manifest;}
    get loaded(){return this.core.loaded;}
    get pending(){return this.core.pending;}
    get learned(){return this.core.learned;}
    get pool(){return this.core.pool;}
    set pool(value){this.core.pool=value;if(this.extra)this.extra.pool=value;}
    reindex(){
      const index=new Map(this.core.index);
      if(this.extra)for(const [key,row] of this.extra.index){
        const current=index.get(key);
        index.set(key,current?{...current,level:Math.min(current.level,row.level),meaningLevels:[Math.min(current.level,row.level)]}:row);
      }
      for(const [key,row] of this.learned)index.set(key,row);
      this.index=index;return [...index.values()];
    }
    init({japanPlaces=false}={}){
      if(this.initializing)return this.initializing;
      // Never modify live core/pack separately: an interrupted deployment can
      // otherwise leave their revisions mixed. Copy session-learned words at
      // the instant of the successful swap (not at network start).
      this.initializing=(async()=>{
        const core=new Dictionary(this.options);await core.init();
        let extra=null;
        if(japanPlaces){
          extra=await this.loadPlacePack(core);
        }
        core.learned=new Map(this.core.learned);
        this.core=core;this.extra=extra;
        return this.reindex();
      })().finally(()=>{this.initializing=null;});
      return this.initializing;
    }
    async loadPlacePack(core){
      const pack=new Dictionary({...this.options,base:(this.options.base===undefined?'./data/shiritori-delivery/':this.options.base)+'japan-places/'});
      await pack.init();
      if(pack.manifest.coreSha256!==core.manifest.sourceSha256)throw new DictionaryError('revision','japan-places/index.json');
      return pack;
    }
    async setJapanPlaces(enabled){
      if(this.initializing){try{await this.initializing;}catch{/* retain a usable prior snapshot */}}
      if(!this.core.manifest)return this.init({japanPlaces:enabled});
      if(enabled&&(!this.extra||this.extra.manifest.coreSha256!==this.core.manifest.sourceSha256)){
        try{this.extra=await this.loadPlacePack(this.core);}
        catch(error){if(error.code==='revision')return this.init({japanPlaces:true});throw error;}
      }else if(!enabled)this.extra=null;
      return this.reindex();
    }
    merge(a,b){
      if(!a)return b||null;if(!b)return a;
      if(a._indexOnly||b._indexOnly)return {...a,_indexOnly:true};
      const row={reading:a.reading,words:[],meanings:[],meaningLevels:[],imagequeries:[],genres:[],namedSenses:[],level:Math.min(a.level,b.level)},seen=new Set();
      for(const source of [a,b])source.words.forEach((word,i)=>{
        const key=word+'\t'+source.meanings[i];if(seen.has(key))return;seen.add(key);
        row.words.push(word);row.meanings.push(source.meanings[i]);row.meaningLevels.push(source.meaningLevels[i]);row.imagequeries.push(source.imagequeries[i]);row.genres.push(source.genres?.[i]);row.namedSenses.push(source.namedSenses?.[i]??null);
      });return row;
    }
    mergeRows(a,b){
      const rows=new Map(a.map(r=>[r.reading,r]));for(const row of b)rows.set(row.reading,this.merge(rows.get(row.reading),row));return [...rows.values()];
    }
    lookup(value){return this.merge(this.core.lookup(value),this.extra?.lookup(value));}
    async reading(value){
      const core=this.core,extra=this.extra;
      try{
        const [a,b]=await Promise.all([core.reading(value),extra?.reading(value)]);
        if(core!==this.core||extra!==this.extra)return this.reading(value);
        return this.merge(a,b);
      }catch(error){if(core!==this.core||extra!==this.extra)return this.reading(value);throw error;}
    }
    chunk(id){return this.core.chunk(id);}
    count(level,genres){
      const overlap=level>=5&&genres.includes('japanPlace')&&this.extra
        ?this.extra.eligible({profiles:this.extra.manifest.overlapProfiles},level,genres):0;
      return this.core.count(level,genres)+(this.extra?.count(level,genres)||0)-overlap;
    }
    heads(level,genres){return [...new Set([...this.core.heads(level,genres),...(this.extra?.heads(level,genres)||[])])];}
    poolRows(head,level,genres){return this.mergeRows(this.core.poolRows(head,level,genres),this.extra?.poolRows(head,level,genres)||[]);}
    async prepare(head,level,genres){
      const core=this.core,extra=this.extra;
      try{
        const [a,b]=await Promise.all([core.prepare(head,level,genres),extra?.prepare(head,level,genres)]);
        if(core!==this.core||extra!==this.extra)return this.prepare(head,level,genres);
        return this.mergeRows(a,b||[]);
      }catch(error){if(core!==this.core||extra!==this.extra)return this.prepare(head,level,genres);throw error;}
    }
    add(row){this.core.add(row);this.index.set(this.core.normalize(row.reading),row);}
  }

  root.ShiritoriDictionary=Catalog;
  if(typeof module!=='undefined')module.exports=Catalog;
})(typeof window==='undefined'?globalThis:window);
