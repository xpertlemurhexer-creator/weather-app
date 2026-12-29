/* Fast reader for model runs.
   The stock reader asks for each map hour in five steps, one after another. This one:
   1. lists the whole run once to learn every file's size,
   2. guesses where each file keeps its index from the last file it opened, and reads that in one go,
   3. reads all the data pieces it needs in parallel over several addresses of the same public bucket,
   4. keeps the compressed bytes in memory, so moving through time needs no network at all. */
const HOSTS=['https://openmeteo.s3.amazonaws.com/','https://openmeteo.s3.us-west-2.amazonaws.com/','https://s3.us-west-2.amazonaws.com/openmeteo/','https://openmeteo.s3.dualstack.us-west-2.amazonaws.com/','https://s3.dualstack.us-west-2.amazonaws.com/openmeteo/'];
const PER_HOST=6,GAP=65536,p2=n=>String(n).padStart(2,'0');
const stop=()=>new DOMException('Not needed any more','AbortError');

/* ── Network queue: maps on screen go first, the rest of the run fills in behind ── */
const act=HOSTS.map(()=>0),queue=[[],[]];export const stats={bytes:0,requests:0};
function pump(){for(;;){const busy=act.reduce((a,b)=>a+b,0),lane=queue[0].length?0:1;if(!queue[lane].length||(lane&&busy>=HOSTS.length*PER_HOST-3))return;
  let k=0;for(let i=1;i<act.length;i++)if(act[i]<act[k])k=i;if(act[k]>=PER_HOST)return;
  const job=queue[lane].shift();if(job.dead?.()){job.no(stop());continue}act[k]++;run(job,k).then(job.ok,job.no).finally(()=>{act[k]--;pump()})}}
async function run(job,k){for(let n=0;;n++){try{const c=new AbortController(),t=setTimeout(()=>c.abort(),25e3);try{const r=await fetch(HOSTS[(k+n)%HOSTS.length]+job.path,{headers:{Range:`bytes=${job.a}-${job.b-1}`},signal:c.signal});if(r.status===404||r.status===403)throw Object.assign(Error('File not found'),{gone:1});if(r.status!==206&&r.status!==200)throw Error('HTTP '+r.status);
      let u=new Uint8Array(await r.arrayBuffer());if(r.status===200)u=u.slice(job.a,job.b);if(u.length!==job.b-job.a)throw Error('Short read');stats.bytes+=u.length;stats.requests++;return u}finally{clearTimeout(t)}}
    catch(e){if(e.gone||n>=2)throw e;await new Promise(r=>setTimeout(r,250*(n+1)))}}}
const pull=(path,a,b,lane,dead)=>{const job={path,a,b,dead};job.p=new Promise((ok,no)=>{job.ok=ok;job.no=no});queue[lane].push(job);pump();return job};

/* ── One model file, held as the pieces read so far ── */
class ModelFile{
  constructor(path,size,dom,gap){Object.assign(this,{path,size,dom,gap,seg:[],wait:[],kids:{},open:new Set(),hi:0,used:0,bytes:0})}
  hit(a,n){for(const s of this.seg)if(s.a<=a&&s.a+s.u.length>=a+n)return s.u.subarray(a-s.a,a-s.a+n)}
  /* parts = the exact pieces wanted. Only those are kept, so the filler between them costs no memory. */
  async load(a,b,dead,parts){a=Math.max(0,a);b=Math.min(this.size,b);if(parts?parts.every(x=>this.hit(x.offset,x.size)):this.hit(a,b-a))return;
    const tag=parts?a+'-'+b+'-'+parts.length:'',w=this.wait.find(w=>w.a<=a&&w.b>=b&&(!w.tag||w.tag===tag));
    if(w){if(this.hi){const i=queue[1].indexOf(w.job);if(i>=0){queue[1].splice(i,1);w.job.dead=null;queue[0].push(w.job);pump()}}return w.p}
    const job=pull(this.path,a,b,this.hi?0:1,this.hi?null:dead),e={a,b,job,tag};this.wait.push(e);
    e.p=job.p.then(u=>{if(parts&&parts.length>1)for(const x of parts)this.keep(x.offset,u.slice(x.offset-a,x.offset-a+x.size));else this.keep(a,u)}).finally(()=>this.wait.splice(this.wait.indexOf(e),1));return e.p}
  keep(a,u){this.seg.push({a,u});this.bytes+=u.length}
  note(a,n){const f=this.size-a;if(this.learn&&f<16e5&&n<49152)this.learn.push([f,n])}
  /* The methods below are what the decoder calls. */
  async count(){return this.size}
  getCachedBytes(a,n){const u=this.hit(a,n);if(u)this.note(a,n);return u}
  isCached(a,n){return!!this.hit(a,n)}
  async getBytes(a,n){this.note(a,n);if(!this.hit(a,n)){this.missed=true;await this.load(a-1024,a+n+8192,this.dead)}return this.hit(a,n)??(await this.load(a,a+n),this.hit(a,n))}
  async collectPrefetchRanges(list){const r=list.filter(x=>!this.hit(x.offset,x.size)).sort((x,y)=>x.offset-y.offset),m=[];
    for(const x of r){const e=x.offset+x.size,q=m.at(-1);if(q&&x.offset-q.b<this.gap()&&e-q.a<3e6){q.b=Math.max(q.b,e);q.l.push(x)}else m.push({a:x.offset,b:e,l:[x]})}
    return m.map(q=>()=>this.load(q.a,q.b,this.dead,q.l))}
  async close(){}
  drop(){for(const k in this.kids)this.kids[k]?.then?.(c=>c?.dispose(),()=>{});this.reader?.then(r=>r.dispose(),()=>{});this.kids={};this.open.clear();this.reader=null;this.seg=[];this.bytes=0}
}

export function makeLoader({OM,rd,metas,rules,cap,gap=()=>GAP}){
  const files=new Map(),learned=new Map();let Reader=null;
  const runPath=m=>{const r=new Date(m.ref);return`data_spatial/${m.dom}/${r.getUTCFullYear()}/${p2(r.getUTCMonth()+1)}/${p2(r.getUTCDate())}/${p2(r.getUTCHours())}${p2(r.getUTCMinutes())}Z/`};
  const nameOf=t=>{const d=new Date(t);return`${d.getUTCFullYear()}-${p2(d.getUTCMonth()+1)}-${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}.om`};
  /* Every file size in the run, from one request. */
  function sizes(m){return m.sizes??=(async()=>{const o={};try{const x=await(await fetch(`${HOSTS[0]}?list-type=2&prefix=${encodeURIComponent(runPath(m))}`)).text();for(const c of x.split('<Contents>').slice(1)){const k=c.match(/<Key>[^<]*\/([^/<]+\.om)<\/Key>/),s=c.match(/<Size>(\d+)/);if(k&&s)o[k[1]]=+s[1]}}catch{m.sizes=null}return o})()}
  async function fileOf(path){let f=files.get(path);if(f){files.delete(path);files.set(path,f);return f}
    const dom=path.split('/')[1],m=metas[dom],nm=path.split('/').pop();let size=m&&path.startsWith(runPath(m))?(await sizes(m))[nm]:0;
    if(!size){const r=await fetch(HOSTS[0]+path,{method:'HEAD'});if(!r.ok)throw Error('File not found');size=+r.headers.get('content-length')}
    f=files.get(path);if(!f){f=new ModelFile(path,size,dom,gap);files.set(path,f)}return f}
  function trim(){let t=0;for(const f of files.values())t+=f.bytes;for(const[k,f]of files){if(t<=cap)break;if(f.hi||f.busy)continue;t-=f.bytes;f.drop();files.delete(k)}}
  /* Open a file: fetch its index in one round, then let the decoder parse it from memory. */
  async function open(f,names){const key=f.dom+'|'+names.join(),win=learned.get(key);
    if(!f.open.has(key))await Promise.all((win||[[114688,114688]]).map(([e,n])=>f.load(f.size-e,f.size-e+n,f.dead)));f.open.add(key);
    if(!Reader){const h=rd.backendPool.backend('start'+Math.random());h.count=()=>f.count();h.getBytes=(a,n)=>f.getBytes(a,n);const r=await h.asCachedReader(rd.cache);Reader=r.constructor;r.dispose()}
    if(f.key!==key){f.key=key;f.learn=[];f.missed=!win}
    f.reader??=Reader.create(f).catch(e=>{f.reader=null;throw e});const r=await f.reader;return Promise.all(names.map(n=>f.kids[n]??=r.getChildByName(n).catch(e=>{delete f.kids[n];throw e})))}
  function learnt(f,names){if(!f.learn)return;if(!f.missed){f.learn=null;return}const l=f.learn.map(([e,n])=>[e+7168,e-n-7168]).sort((a,b)=>b[0]-a[0]),m=[];f.learn=null;for(const x of l){const q=m.at(-1);if(q&&q[1]-x[0]<49152)q[1]=Math.min(q[1],x[1]);else m.push([...x])}
    if(m.length)learned.set(f.dom+'|'+names.join(),m.map(([a,b])=>[a,a-Math.max(0,b)]))}
  const pick=(v,c)=>{for(const r of rules){if(typeof r.pattern==='string'?!v.includes(r.pattern):v.search(r.pattern)<0)continue;const s=r.getSourceVars(c);if(s)return{r,s}}return{s:[v]}};
  const pathOf=u=>'data_spatial/'+u.split('?')[0].split('data_spatial/')[1];
  const last={};                                    // the slice of each grid the map last asked for
  async function read(url,v,ranges,signal,ctx={}){
    const f=await fileOf(pathOf(url)),m=metas[f.dom],c={variable:v,stored:m?.vars??new Set(),deltaTimeHours:ctx.deltaTimeHours,domain:ctx.domain},{r,s}=pick(v,c);last[f.dom]={ranges,runs:ctx.runs};
    f.hi++;try{const kids=await open(f,s);if(kids.some(k=>!k))throw Error('Not in this file');const dim=rd.getRanges(ranges,kids[0].getDimensions());
      const a=await Promise.all(kids.map(k=>rd.readArray(k,dim,ctx.runs,signal)));learnt(f,s);signal?.throwIfAborted?.();
      const scale=kids[0].scaleFactor(),o=r?r.process(a,c):{values:a[0],directions:undefined};o.scaleFactor=!r||r.scaleFactor==='primary'?scale:r.scaleFactor;
      if(OM.variableIsAccumulated(v)&&c.deltaTimeHours){const d=c.deltaTimeHours;if(d!==1)for(let i=0;i<o.values.length;i++)o.values[i]/=d;o.scaleFactor*=Math.max(1,d)}
      return o}finally{f.hi--;trim()}}
  /* Fetch the bytes for one map hour without drawing it. */
  async function warm(m,i,v,dead){const l=last[m.dom];if(!l)return false;const f=await fileOf(runPath(m)+nameOf(m.times[i])),{s}=pick(v,{variable:v,stored:m.vars});if(dead?.())throw stop();
    f.dead=dead;f.busy=(f.busy||0)+1;try{const kids=await open(f,s);await Promise.all(kids.map(async k=>{if(!k)return;const d=rd.getRanges(l.ranges,k.getDimensions()),lead=d.slice(0,-1),end=d.at(-1);
      const parts=l.runs?.length?l.runs.map(q=>({start:Math.max(end.start,q.start),end:Math.min(end.end,q.end)})).filter(q=>q.end>q.start):[end];
      await Promise.all(parts.map(q=>k.readPrefetch({ranges:[...lead,q],prefetchConcurrency:1000})))}));learnt(f,s);return true}finally{f.busy--;trim()}}
  return{read,warm,sizes,runPath,last,files,held:m=>{let t=0;const p=m&&m.map(runPath);for(const[k,f]of files)if(!p||p.some(x=>k.startsWith(x)))t+=f.bytes;return t},cap}
}
