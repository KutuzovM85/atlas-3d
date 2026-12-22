/* Атлас тела 3D: копия для работы без интернета. Страница – сначала из сети, остальное – из сохранённого; у файлов выпуска в адресе стоит ?v= */
const C='atlas';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const put=async(req,res)=>{if(res&&(res.ok||res.type==='opaque')){const c=await caches.open(C);await c.put(req,res.clone())}return res};
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url),own=u.origin===self.location.origin,font=/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(!own&&!font)return;
  if(r.mode==='navigate'){e.respondWith((async()=>{const old=async()=>(await caches.match('index.html',{ignoreSearch:true}))||(await caches.match('./'));
    try{const net=fetch(r),t=new Promise((_,n)=>setTimeout(()=>n(new Error('slow')),5000));let res;try{res=await Promise.race([net,t])}catch(x){const c=await old();if(c)return c;res=await net}
      if(res.ok){const c=await caches.open(C);await c.put('index.html',res.clone())}return res}catch(x){const c=await old();if(c)return c;throw x}})());return}
  e.respondWith((async()=>{const c=await caches.match(r);if(c)return c;return put(r,await fetch(r))})())});
self.addEventListener('message',e=>{const d=e.data||{};if(d.t!=='save')return;e.waitUntil((async()=>{const c=await caches.open(C);let bad=0;const L=d.list.slice();
  const work=async()=>{while(L.length){const x=L.shift();try{if(!(await c.match(x))){const r=await fetch(x);if(r.ok)await c.put(x,r);else bad++}}catch(q){bad++}}};
  await Promise.all([work(),work(),work()]);
  /* файлы прошлых выпусков убираем, только когда новый сохранён целиком */
  if(!bad)for(const k of await c.keys()){const u=new URL(k.url);if(u.origin===self.location.origin&&/^\?v=/.test(u.search)&&u.search!==d.v)await c.delete(k)}
  if(e.source)e.source.postMessage({t:'saved',bad})})())});
