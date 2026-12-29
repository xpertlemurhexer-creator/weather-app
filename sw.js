/* Keeps the app, the background map and fonts on the phone so it opens on a weak signal. Weather is saved by the app itself. */
const C='millibar-v2',T='millibar-tiles-1',LIB=/\/lib\/|\/loader\.js\?v=|fonts\.(googleapis|gstatic)\.com/,TILE=/^https:\/\/tiles\.openfreemap\.org\/.+\.(pbf|png|json|webp)/;
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==C&&k!==T)await caches.delete(k);await clients.claim()})()));
let n=0;const trim=async c=>{if(++n%60)return;const k=await c.keys();if(k.length>900)await Promise.all(k.slice(0,k.length-700).map(x=>c.delete(x)))};
const first=async(q,name)=>{const c=await caches.open(name),h=await c.match(q.url);if(h)return h;const r=await fetch(q);if(r.ok&&r.type!=='opaque'){c.put(q.url,r.clone());if(name===T)trim(c)}return r};
addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||q.headers.has('range'))return;
  if(LIB.test(q.url))e.respondWith(first(q,C));
  else if(TILE.test(q.url))e.respondWith(first(q,T));
  /* The list of map tiles changes about weekly: use the saved one now and refresh it for next time. */
  else if(/^https:\/\/tiles\.openfreemap\.org\//.test(q.url))e.respondWith((async()=>{const c=await caches.open(T),h=await c.match(q.url),f=fetch(q).then(r=>{if(r.ok)c.put(q.url,r.clone());return r});if(h){e.waitUntil(f.catch(()=>{}));return h}return f})());
  else if(q.mode==='navigate'&&new URL(q.url).pathname.endsWith('/'))e.respondWith((async()=>{const c=await caches.open(C),h=await c.match('home'),f=fetch(q).then(r=>{if(r.ok)c.put('home',r.clone());return r});if(!h)return f;e.waitUntil(f.catch(()=>{}));return Promise.race([f.catch(()=>h),new Promise(r=>setTimeout(()=>r(h.clone()),2500))])})())});
