/* Keeps the map code and fonts on the device so the app opens fast. Weather data is never cached here. */
const C='millibar-v1',LIB=/\/lib\/|fonts\.(googleapis|gstatic)\.com/;
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==C)await caches.delete(k);await clients.claim()})()));
addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||q.headers.has('range'))return;
  if(LIB.test(q.url))e.respondWith((async()=>{const c=await caches.open(C),h=await c.match(q.url);if(h)return h;const r=await fetch(q);if(r.ok&&r.type!=='opaque')c.put(q.url,r.clone());return r})());
  else if(q.mode==='navigate'&&new URL(q.url).pathname.endsWith('/'))e.respondWith((async()=>{const c=await caches.open(C);try{const r=await fetch(q);if(r.ok)c.put('home',r.clone());return r}catch(x){return await c.match('home')||Response.error()}})())});
