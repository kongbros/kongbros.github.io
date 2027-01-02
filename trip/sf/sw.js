// 범위 /trip/sf/ . 화면은 인터넷 먼저(3초 안에 답이 없으면 저장본), leaflet.* 는 저장본 먼저. 다른 출처는 손대지 않는다.
const C='sfg-54cb9a0b',PRE=['./','index.html','leaflet.js','leaflet.css'],SUB=['moma/','history/','golden-gate/','the-tech/','filoli/','sfo/'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(PRE).then(()=>Promise.allSettled(SUB.map(u=>c.add(u))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C&&n.startsWith('sfg-')).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 if(/leaflet\.(js|css)$/.test(u.pathname)){e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>{const k=x.clone();caches.open(C).then(c=>c.put(r,k));return x})));return}
 e.respondWith(new Promise(res=>{let done=0;const fb=()=>caches.match(r,{ignoreSearch:true}).then(h=>h||(u.href.split(/[?#]/)[0]===self.registration.scope?caches.match('index.html'):undefined)).then(h=>{if(h&&!done){done=1;res(h)}});
  const t=setTimeout(fb,3000);fetch(r).then(x=>{clearTimeout(t);if(done)return;done=1;const k=x.clone();caches.open(C).then(c=>c.put(r,k));res(x)}).catch(()=>{clearTimeout(t);fb().then(()=>{if(!done){done=1;res(Response.error())}})})}))});
