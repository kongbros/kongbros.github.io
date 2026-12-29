// 한 번 열면 통째로 저장하고 다음부터 저장본을 연다. (build.py가 만든다)
const PREFIX = 'runsandwich-', CACHE = PREFIX + '__VERSION__';
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), r = await fetch('./', { cache: 'reload' }); if (!r.ok) throw Error('받지 못했다');
  if (self.registration.active && !(await r.clone().text()).includes('data-v="__VERSION__"')) throw Error('새 판이 아직 다 올라오지 않았다');   // 옛 화면을 새 판 이름으로 저장하지 않게
  await c.put('./', r);
  await c.addAll(['manifest.webmanifest', 'icon-192.png', 'icon-512.png']).catch(() => {}); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
