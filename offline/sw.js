// 한 번 열면 통째로 저장하고, 그 뒤로는 데이터를 쓰지 않고 저장본을 연다. (build.py가 만든다)
const PREFIX = 'busgame-', V = 'c3d213d893', CACHE = PREFIX + V, SAND = 'ab41a2bf6c';   // SAND: 샌드위치의 판 번호
const SMALL = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
// 방금 연 화면이 브라우저에 남아 있으면 그것을 저장한다. 데이터를 두 번 쓰지 않고, 금방 닫아도 저장이 끝난다. 판이 다르면 새로 받는다
async function room() {
  let r;
  for (const cache of ['force-cache', 'reload']) { r = await fetch('./', { cache }); if (r.ok && (await r.clone().text()).includes('data-v="' + V + '"')) return r; }
  if (r.ok && !self.registration.active) return r;   // 처음이면 한 판 늦은 것이라도 저장해 둔다
  throw Error('새 판이 아직 다 올라오지 않았다');
}
// 달려라 샌드위치는 파일이 따로다. 있으면 두고, 없으면 받아 둔다
async function sandwich() {
  const c = await caches.open(CACHE); if (await c.match('sandwich/')) return;
  for (const cache of ['force-cache', 'reload']) { const r = await fetch('sandwich/', { cache }); if (r.ok && (await r.clone().text()).includes('data-v="' + SAND + '"')) return c.put('sandwich/', r); }
  throw Error('샌드위치를 받지 못했다');
}
// 처음 저장할 때는 게임방부터 끝낸다(금방 닫아도 저장되게). 샌드위치는 첫 화면이 이어서 부탁한다
self.addEventListener('message', e => { if (e.data === 'sandwich') e.waitUntil(sandwich().then(() => true, () => false).then(v => e.ports[0].postMessage(v))); });
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE); await c.put('./', await room());
  if (self.registration.active) await sandwich();   // 새 판으로 바꿀 때는 둘 다 있어야 바꾼다
  await c.addAll(SMALL.map(f => new Request(f, { cache: 'no-cache' }))).catch(() => {});   // 아이콘이 빠져도 게임은 된다
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // 화면을 여는 요청은 샌드위치가 아니면 주소 끝이 어떻든 게임방을 내준다
  const nav = e.request.mode === 'navigate', at = new URL(e.request.url).pathname; if (nav && at.endsWith('/sandwich')) return e.respondWith(Response.redirect('sandwich/'));
  const page = at.includes('/sandwich/') ? 'sandwich/' : './', find = o => caches.match(nav ? page : e.request, { ignoreSearch: true, ...o }).catch(() => null);
  // 앱 정보(바로가기 목록 등)는 새것을 먼저 준다. 저장본만 주면 고친 것이 이미 저장한 폰에 전해지지 않는다
  if (e.request.destination === 'manifest') return e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => find()));
  e.respondWith((async () => {
    const hit = await find({ cacheName: CACHE }) || await find(); if (hit) return hit;
    // 저장이 비었으면(기기가 지웠으면) 받아서 보여 주고 다시 채운다
    let r; try { r = await fetch(e.request); } catch (x) { const home = nav && await caches.match('./'); if (home) return home; throw x; }
    if (nav && r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(page, copy))); }
    return r;
  })());
});
