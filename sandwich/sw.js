// 게임은 offline/sandwich/로 옮겼다. 옛 주소로 이미 저장한 폰에서도 계속 열리게, 같은 게임을 저장해 두고 뒤에서 새것으로 바꾼다.
const PREFIX = 'runsandwich-', CACHE = PREFIX + 'moved';
const fresh = async () => { const r = await fetch('../offline/sandwich/', { cache: 'no-cache' }); if (!r.ok) throw Error('받지 못했다'); await (await caches.open(CACHE)).put('./', new Response(await r.blob(), { headers: { 'content-type': 'text/html; charset=utf-8' } })); };
self.addEventListener('install', e => e.waitUntil(fresh().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.waitUntil(fresh().catch(() => {})); e.respondWith(caches.open(CACHE).then(c => c.match('./')).then(r => r || fetch('../offline/sandwich/')));
});
