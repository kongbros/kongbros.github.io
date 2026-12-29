// 한 번 열면 통째로 저장하고 다음부터 저장본을 연다. 새 판은 다음에 열 때 나온다. (build.py가 만든다)
const PREFIX = 'car-__NAME__-', CACHE = PREFIX + '__VERSION__';
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), r = await fetch('./', { cache: 'reload' }); if (!r.ok) throw Error('받지 못했다'); await c.put('./', r);
  await c.addAll(['manifest.webmanifest', 'icon-192.png', 'icon-512.png']).catch(() => {}); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
