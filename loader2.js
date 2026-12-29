/* Fast, thrifty reader for model runs.
   - Learns where each file keeps its index and reads just that, then only the squares of the map it needs.
   - Watches how fast the connection is. On a slow one it asks for many small exact pieces and fewer at once,
     so the map on screen is never stuck behind background loading. On a fast one it takes bigger bites.
   - Keeps the compressed bytes in memory, and saves finished runs on the device for next time. */
const HOSTS=['https://openmeteo.s3.amazonaws.com/','https://openmeteo.s3.us-west-2.amazonaws.com/','https://s3.us-west-2.amazonaws.com/openmeteo/','https://openmeteo.s3.dualstack.us-west-2.amazonaws.com/','https://s3.dualstack.us-west-2.amazonaws.com/openmeteo/'];
const PER_HOST=6,p2=n=>String(n).padStart(2,'0'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const stop=()=>new DOMException('Not needed any more','AbortError');
const ls={get(k){try{return JSON.parse(localStorage.getItem('mb.'+k))}catch{return null}},set(k,v){try{localStorage.setItem('mb.'+k,JSON.stringify(v))}catch{}}};

/* ── Connection speed, in bytes per second, measured only while something is downloading ── */
export const link={bw:ls.get('bw')||9e5};let mark=null;
export const stats={bytes:0,requests:0};
function meter(n){const t=performance.now();if(!mark)mark={t,b:0};mark.b+=n;const d=t-mark.t;if(d>700&&mark.b>3e4){const v=mark.b/d*1e3;link.bw=link.bw*.5+v*.5;mark={t,b:0};ls.set('bw',Math.round(link.bw))}}

/* ── Network queue: the map on screen goes first, the rest of the run fills in behind ── */
const act=HOSTS.map(()=>0),queue=[[],[]];
const lowCap=()=>clamp(Math.round(link.bw/3e4),5,HOSTS.length*PER_HOST-3);
function pump(){for(;;){const busy=act.reduce((a,b)=>a+b,0),lane=queue[0].length?0:1;if(!busy)mark=null;if(!queue[lane].length||(lane&&busy>=lowCap()))return;
  let k=0;for(let i=1;i<act.length;i++)if(act[i]<act[k])k=i;if(act[k]>=PER_HOST)return;
  const job=queue[lane].shift();if(job.dead?.()){job.no(stop());continue}if(!mark)mark={t:performance.now(),b:0};act[k]++;run(job,k).then(job.ok,job.no).finally(()=>{act[k]--;pump()})}}
async function run(job,k){for(let n=0;;n++){try{const c=new AbortController(),t=setTimeout(()=>c.abort(),30e3);try{const r=await fetch(HOSTS[(k+n)%HOSTS.length]+job.path,{headers:{Range:`bytes=${job.a}-${job.b-1}`},signal:c.signal});if(r.status===404||r.status===403)throw Object.assign(Error('File not found'),{gone:1});if(r.status!==206&&r.status!==200)throw Error('HTTP '+r.status);
      let u=new Uint8Array(await r.arrayBuffer());if(r.status===200)u=u.slice(job.a,job.b);if(u.length!==job.b-job.a)throw Error('Short read');stats.bytes+=u.length;stats.requests++;meter(u.length);return u}finally{clearTimeout(t)}}
    catch(e){if(e.gone||n>=3)throw e;await new Promise(r=>setTimeout(r,400*(n+1)))}}}
const pull=(path,a,b,lane,dead)=>{const job={path,a,b,dead};job.p=new Promise((ok,no)=>{job.ok=ok;job.no=no});queue[lane].push(job);pump();return job};

/* ── One model file, held as the pieces read so far ── */
class ModelFile{
  constructor(path,size,dom,gap){Object.assign(this,{path,size,dom,gap,seg:[],wait:[],kids:{},open:new Set(),hi:0,bytes:0,fresh:0})}
  hit(a,n){for(const s of this.seg)if(s.a<=a&&s.a+s.u.length>=a+n)return s.u.subarray(a-s.a,a-s.a+n)}
  /* parts = the exact pieces wanted. Only those are kept, so the filler between them costs no memory. */
  async load(a,b,dead,parts){a=Math.max(0,a);b=Math.min(this.size,b);if(parts?parts.every(x=>this.hit(x.offset,x.size)):this.hit(a,b-a))return;
    const tag=parts?a+'-'+b+'-'+parts.length:'',w=this.wait.find(w=>w.a<=a&&w.b>=b&&(!w.tag||w.tag===tag));
    if(w){if(this.hi){const i=queue[1].indexOf(w.job);if(i>=0){queue[1].splice(i,1);w.job.dead=null;queue[0].push(w.job);pump()}}return w.p}
    const job=pull(this.path,a,b,this.hi?0:1,this.hi?null:dead),e={a,b,job,tag};this.wait.push(e);
    e.p=job.p.then(u=>{if(parts&&parts.length>1)for(const x of parts)this.keep(x.offset,u.slice(x.offset-a,x.offset-a+x.size));else this.keep(a,u)}).finally(()=>this.wait.splice(this.wait.indexOf(e),1));return e.p}
  keep(a,u){this.seg.push({a,u});this.bytes+=u.length;this.fresh+=u.length}
  note(a,n){const f=this.size-a;if(this.learn&&f<16e5&&n<49152)this.learn.push([f,n])}
  /* The methods below are what the decoder calls. */
  async count(){return this.size}
  getCachedBytes(a,n){const u=this.hit(a,n);if(u)this.note(a,n);return u}
  isCached(a,n){return!!this.hit(a,n)}
  async getBytes(a,n){this.note(a,n);if(!this.hit(a,n)){this.missed=true;await this.load(a-1024,a+n+6144,this.dead)}return this.hit(a,n)??(await this.load(a,a+n),this.hit(a,n))}
  async collectPrefetchRanges(list){const g=this.gap(),r=list.filter(x=>!this.hit(x.offset,x.size)).sort((x,y)=>x.offset-y.offset),m=[];
    for(const x of r){const e=x.offset+x.size,q=m.at(-1);if(q&&x.offset-q.b<g&&e-q.a<3e6){q.b=Math.max(q.b,e);q.l.push(x)}else m.push({a:x.offset,b:e,l:[x]})}
    return m.map(q=>()=>this.load(q.a,q.b,this.dead,q.l))}
  async close(){}
  drop(){for(const k in this.kids)this.kids[k]?.then?.(c=>c?.dispose(),()=>{});this.reader?.then(r=>r.dispose(),()=>{});this.kids={};this.open.clear();this.reader=null;this.seg=[];this.bytes=0}
}

/* ── Finished runs, saved on the device ── */
const db=()=>db.p??=new Promise((ok,no)=>{try{const q=indexedDB.open('millibar',1);q.onupgradeneeded=()=>q.result.createObjectStore('runs');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}catch(e){no(e)}});
const tx=async(mode,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('runs',mode),q=f(t.objectStore('runs'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};

export function makeLoader({OM,rd,metas,rules,cap,gap=()=>clamp(link.bw*.012,2048,24576)}){
  const files=new Map(),saved=ls.get('learn3')||{},learned=new Map(Object.entries(saved.w||{})),index=new Map(Object.entries(saved.i||{}));let Reader=null,noteT;
  const remember=()=>{clearTimeout(noteT);noteT=setTimeout(()=>ls.set('learn3',{w:Object.fromEntries([...learned].slice(-120)),i:Object.fromEntries([...index].slice(-300))}),1500)};
  const runPath=m=>{const r=new Date(m.ref);return`data_spatial/${m.dom}/${r.getUTCFullYear()}/${p2(r.getUTCMonth()+1)}/${p2(r.getUTCDate())}/${p2(r.getUTCHours())}${p2(r.getUTCMinutes())}Z/`};
  const nameOf=t=>{const d=new Date(t);return`${d.getUTCFullYear()}-${p2(d.getUTCMonth()+1)}-${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}.om`};
  const listing=async q=>{const x=await(await fetch(`${HOSTS[0]}?list-type=2&${q}`)).text(),o={};for(const c of x.split('<Contents>').slice(1)){const k=c.match(/<Key>[^<]*\/([^/<]+\.om)<\/Key>/),s=c.match(/<Size>(\d+)/);if(k&&s)o[k[1]]=+s[1]}return o};
  /* Every file size in the run, from one request. */
  function sizes(m){return m.sizes??=listing('prefix='+encodeURIComponent(runPath(m))).then(o=>m.known=o,()=>{m.sizes=null;return{}})}
  /* Pieces saved from an earlier visit, if they belong to this same run. */
  function restore(m){return m.back??=(async()=>{try{const s=await tx('readonly',o=>o.get(m.dom));if(!s||s.ref!==m.ref)return;for(const f of s.files){if(files.has(f.path))continue;const q=new ModelFile(f.path,f.size,m.dom,gap);for(const x of f.seg)q.keep(x.a,x.u);q.fresh=0;files.set(f.path,q)}}catch{}})()}
  async function save(m){try{const p=runPath(m),l=[...files.values()].filter(f=>f.path.startsWith(p)&&f.bytes);let n=0,fresh=0;for(const f of l){n+=f.bytes;fresh+=f.fresh}if(n>45e6||fresh<4e4)return;
    await tx('readwrite',o=>o.put({dom:m.dom,ref:m.ref,at:Date.now(),files:l.map(f=>({path:f.path,size:f.size,seg:f.seg.map(s=>({a:s.a,u:s.u.byteLength===s.u.buffer.byteLength?s.u:s.u.slice()}))}))},m.dom));for(const f of l)f.fresh=0;
    const all=await tx('readonly',o=>o.getAllKeys());if(all.length>7){const ages=await Promise.all(all.map(k=>tx('readonly',o=>o.get(k)).then(v=>[k,v.at])));ages.sort((a,b)=>a[1]-b[1]);for(const[k]of ages.slice(0,all.length-7))await tx('readwrite',o=>o.delete(k))}}catch{}}
  async function fileOf(path){let f=files.get(path);if(f){files.delete(path);files.set(path,f);return f}
    const dom=path.split('/')[1],m=metas[dom],nm=path.split('/').pop(),mine=m&&path.startsWith(runPath(m));if(mine){await restore(m);if((f=files.get(path)))return f}
    let size=0;if(mine){const all=sizes(m);size=m.known?m.known[nm]:await Promise.any([all.then(o=>o[nm]||Promise.reject()),listing('max-keys=1&prefix='+encodeURIComponent(path)).then(o=>o[nm]||Promise.reject())]).catch(()=>0)}
    if(!size){const r=await fetch(HOSTS[0]+path,{method:'HEAD'});if(!r.ok)throw Object.assign(Error('File not found'),{gone:1});size=+r.headers.get('content-length')}
    f=files.get(path);if(!f){f=new ModelFile(path,size,dom,gap);files.set(path,f)}return f}
  function trim(){let t=0;for(const f of files.values())t+=f.bytes;for(const[k,f]of files){if(t<=cap)break;if(f.hi||f.busy)continue;t-=f.bytes;f.drop();files.delete(k)}}
  /* Find a variable by the slot it had last time, and check the name, so the other few hundred are never read. */
  async function child(f,r,n){const k=f.dom+'|'+n,i=index.get(k);if(i!=null&&i<r.numberOfChildren()){const c=await r.getChild(i);if(c?.getName()===n)return c;c?.dispose()}
    f.missed=true;const c=await r.getChildByName(n);if(c)for(let j=0;j<r.numberOfChildren();j++){const q=await r.getChild(j),ok=q?.getName()===n;q?.dispose();if(ok){index.set(k,j);remember();break}}return c}
  /* Open a file: fetch its index in one round, then let the decoder parse it from memory. */
  async function open(f,names){const key=f.dom+'|'+names.join(),win=learned.get(key);
    if(!f.open.has(key)){await Promise.all((win||[[114688,114688]]).map(([e,n])=>f.load(f.size-e,f.size-e+n,f.dead)));f.open.add(key)}
    if(!Reader){const h=rd.backendPool.backend('start'+Math.random());h.count=()=>f.count();h.getBytes=(a,n)=>f.getBytes(a,n);const r=await h.asCachedReader(rd.cache);Reader=r.constructor;r.dispose()}
    if(!win)f.missed=true;
    f.reader??=Reader.create(f).catch(e=>{f.reader=null;throw e});const r=await f.reader;return Promise.all(names.map(n=>f.kids[n]??=child(f,r,n).catch(e=>{delete f.kids[n];throw e})))}
  /* After a file is in memory, walk its index once more and write down where every step landed, counted from the end of
     the file. The next files of this model keep theirs in almost the same place, so one small read gets it. */
  const busyKeys=new Set();
  async function learnt(f,names,ranges){const key=f.dom+'|'+names.join();if((learned.has(key)&&!f.missed)||busyKeys.has(key)||!names.every(n=>index.has(f.dom+'|'+n)))return;
    busyKeys.add(key);f.missed=false;const kids=[];let r;try{f.learn=[];r=await Reader.create(f);for(const n of names)kids.push(await r.getChild(index.get(f.dom+'|'+n)));const small=f.learn;f.learn=[];
      for(const k of kids)await k.readPrefetch({ranges,prefetchConcurrency:1});const lut=f.learn;
      const l=[...lut.map(([e,n])=>[e+5120,e-n-5120]),...small.map(([e,n])=>[e+512,e-n-512])].sort((a,b)=>b[0]-a[0]),m=[];
      for(const x of l){const q=m.at(-1);if(q&&q[1]-x[0]<8192)q[1]=Math.min(q[1],x[1]);else m.push([...x])}
      if(m.length){learned.set(key,m.map(([a,b])=>[a,a-Math.max(0,b)]));remember()}}catch{}finally{f.learn=null;busyKeys.delete(key);kids.forEach(k=>k?.dispose());r?.dispose()}}
  const pick=(v,c)=>{for(const r of rules){if(typeof r.pattern==='string'?!v.includes(r.pattern):v.search(r.pattern)<0)continue;const s=r.getSourceVars(c);if(s)return{r,s}}return{s:[v]}};
  const pathOf=u=>'data_spatial/'+u.split('?')[0].split('data_spatial/')[1];
  const last={};                                    // the slice of each grid the map last asked for
  async function read(url,v,ranges,signal,ctx={}){
    const f=await fileOf(pathOf(url)),m=metas[f.dom],c={variable:v,stored:m?.vars??new Set(),deltaTimeHours:ctx.deltaTimeHours,domain:ctx.domain},{r,s}=pick(v,c);last[f.dom]={ranges,runs:ctx.runs};
    f.hi++;try{const kids=await open(f,s);if(kids.some(k=>!k))throw Error('Not in this file');const dim=rd.getRanges(ranges,kids[0].getDimensions());
      const a=await Promise.all(kids.map(k=>rd.readArray(k,dim,ctx.runs,signal)));await learnt(f,s,dim);signal?.throwIfAborted?.();
      const scale=kids[0].scaleFactor(),o=r?r.process(a,c):{values:a[0],directions:undefined};o.scaleFactor=!r||r.scaleFactor==='primary'?scale:r.scaleFactor;
      if(OM.variableIsAccumulated(v)&&c.deltaTimeHours){const d=c.deltaTimeHours;if(d!==1)for(let i=0;i<o.values.length;i++)o.values[i]/=d;o.scaleFactor*=Math.max(1,d)}
      return o}finally{f.hi--;trim()}}
  /* Fetch the bytes for one map hour without drawing it. */
  async function warm(m,i,v,dead,slice){const l=slice||last[m.dom];if(!l)return false;const f=await fileOf(runPath(m)+nameOf(m.times[i])),{s}=pick(v,{variable:v,stored:m.vars});if(dead?.())throw stop();
    f.dead=dead;f.busy=(f.busy||0)+1;try{const kids=await open(f,s);await Promise.all(kids.map(async k=>{if(!k)return;const d=rd.getRanges(l.ranges,k.getDimensions()),lead=d.slice(0,-1),end=d.at(-1);
      const parts=l.runs?.length?l.runs.map(q=>({start:Math.max(end.start,q.start),end:Math.min(end.end,q.end)})).filter(q=>q.end>q.start):[end];
      await Promise.all(parts.map(q=>k.readPrefetch({ranges:[...lead,q],prefetchConcurrency:1000})))}));await learnt(f,s,rd.getRanges(l.ranges,kids[0].getDimensions()));return true}finally{f.busy--;trim()}}
  return{read,warm,sizes,save,restore,runPath,last,files,learned,index,held:m=>{let t=0;const p=m&&m.map(runPath);for(const[k,f]of files)if(!p||p.some(x=>k.startsWith(x)))t+=f.bytes;return t},cap}
}
