/* Атлас тела 3D: копия сайта для работы без интернета.
   У каждого выпуска своё хранилище (atlas-<номер>): в нём страница этого выпуска и его файлы (в адресе у них ?v=<номер>).
   Сервер на «?v=» не смотрит и всегда отдаёт файлы текущего выпуска. Поэтому страницу из сохранённого показываем, только если её выпуск
   сохранён целиком: иначе недостающие файлы пришли бы уже от другого выпуска, и модель собралась бы из несовместимых частей.
   Прежняя версия этого файла держала всё в одном хранилище «atlas» и так могла смешать выпуски – его убираем и перезагружаем открытые окна. */
const P='atlas-',META='atlas-meta',LIB='atlas-lib';
const ver=u=>{const m=/[?&]v=([\w.-]+)/.exec(u.search);return m?m[1]:''},pageVer=t=>{const m=/ATLAS_V\s*=\s*"([\w.-]+)"/.exec(t);return m?m[1]:''};
const meta=async(k,v)=>{const c=await caches.open(META);if(v===undefined){const r=await c.match(k);return r?r.text():''}await c.put(k,new Response(v))};
const keep=async(name,req,res)=>{if(res&&(res.ok||res.type==='opaque')){const c=await caches.open(name);await c.put(req,res.clone())}return res};
const tell=async m=>{for(const k of await self.clients.matchAll({type:'window'}))k.postMessage(m)};
/* лишние хранилища выпусков: оставляем свежий и сохранённый целиком */
const tidy=async(...hold)=>{for(const k of await caches.keys())if(k.startsWith(P)&&k!==META&&k!==LIB&&!hold.includes(k))await caches.delete(k)};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{const old=await caches.delete('atlas');await self.clients.claim();
  if(old)for(const c of await self.clients.matchAll({type:'window'})){try{await c.navigate(c.url)}catch(x){}}})()));
/* страница: сначала из сети; если сеть не ответила за 5 с – выпуск, сохранённый целиком. Опоздавший ответ всё равно запоминаем:
   по нему открытая страница узнаёт, что на сервере уже новый выпуск. С «?fresh» ждём сеть без ограничения – это просьба обновить. */
async function page(e,r){const u=new URL(r.url);
  const net=fetch(r).then(async res=>{if(res.ok){const v=pageVer(await res.clone().text());if(v){await keep(P+v,'index.html',res);await meta('latest',v);const w=await meta('complete');await tidy(P+v,P+w)}}return res});
  if(u.searchParams.has('fresh'))return net;
  const saved=async()=>{const v=await meta('complete');return v?(await caches.open(P+v)).match('index.html'):undefined};
  try{return await Promise.race([net,new Promise((_,n)=>setTimeout(()=>n(new Error('slow')),5000))])}
  catch(x){const c=await saved();if(!c)return net;
    e.waitUntil(net.then(async()=>{const v=await meta('latest'),w=await meta('complete');if(v&&v!==w)await tell({t:'fresh',v})}).catch(()=>{}));return c}}
/* файлы: из хранилища своего выпуска, иначе из сети – и в это хранилище. Запрос «в обход копий» (cache: reload) всегда идёт в сеть;
   адрес с «&r=» – разовая проверка, её не храним. */
async function asset(r){const u=new URL(r.url),v=ver(u),name=v?P+v:LIB,once=u.searchParams.has('r');
  if(r.cache!=='reload'&&!once){const hit=await caches.match(r,{cacheName:name});if(hit)return hit}
  const res=await fetch(r);return once?res:keep(name,r,res)}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url),own=u.origin===self.location.origin,font=/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(!own&&!font)return;
  /* сам этот файл и страница, запрошенная не переходом, – всегда из сети */
  if(own&&(/\/sw\.js$/.test(u.pathname)||r.mode!=='navigate'&&/\/(index\.html)?$/.test(u.pathname)))return;
  e.respondWith(r.mode==='navigate'?page(e,r):asset(r))});
/* сохранить выпуск целиком. Сначала убеждаемся, что на сервере тот же выпуск: иначе под его номером сохранились бы чужие файлы */
self.addEventListener('message',e=>{const d=e.data||{};if(d.t!=='save')return;e.waitUntil((async()=>{const v=String(d.v||'').replace(/^\?v=/,''),say=m=>{if(e.source)e.source.postMessage(m)};if(!v)return;
  const now=async put=>{let cur='';try{const r=await fetch('index.html',{cache:'no-store'});if(r.ok){cur=pageVer(await r.clone().text());if(cur===v){if(put)await keep(P+v,'index.html',r)}else if(cur)await meta('latest',cur)}}catch(x){}return cur};
  let cur=await now(true);if(cur!==v){say({t:'saved',bad:-1,newer:cur});return}
  const c=await caches.open(P+v),lib=await caches.open(LIB);let bad=0;const L=(d.list||[]).filter(x=>!/^(\.\/|index\.html)$/.test(x));
  const work=async()=>{while(L.length){const x=L.shift();try{const cc=ver(new URL(x,self.registration.scope))?c:lib;if(!(await cc.match(x))){const r=await fetch(x);if(r.ok)await cc.put(x,r);else bad++}}catch(q){bad++}}};
  await Promise.all([work(),work(),work()]);
  /* пока шло сохранение, на сервере мог смениться выпуск – тогда часть файлов уже чужая: такой набор не годится */
  if(!bad){cur=await now(false);if(cur&&cur!==v){await caches.delete(P+v);if(await meta('complete')===v)await meta('complete','');say({t:'saved',bad:-1,newer:cur});return}}
  if(!bad){await meta('complete',v);await tidy(P+v)}
  say({t:'saved',bad})})())});
