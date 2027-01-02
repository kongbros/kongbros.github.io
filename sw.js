// 대문(/)과 "/offline"(끝에 / 없음)도 인터넷 없이 열리게 한다. 버스 게임방 자체는 offline/sw.js가 맡고, 다른 게임에는 손대지 않는다.
const CACHE = 'kongland-1', HOME = self.registration.scope;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(HOME, { cache: 'reload' }))).then(() => self.skipWaiting())));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  const u = e.request.url.split(/[?#]/)[0];
  if (u === HOME + 'offline') return e.respondWith(Response.redirect(HOME + 'offline/'));
  if (u === HOME + 'sandwich') return e.respondWith(Response.redirect(HOME + 'offline/sandwich/'));
  for (const g of ['car', 'line', 'mafia', 'half', 'feet', 'stroke', 'kind', 'dragon', 'same', 'claw', 'pudding', 'guess', 'bonk', 'choice']) if (u === HOME + g) return e.respondWith(Response.redirect(HOME + g + '/'));
  if (u !== HOME && u !== HOME + 'index.html') return;
  // 저장본을 먼저 보여 주고 뒤에서 새것으로 바꿔 둔다
  const fresh = fetch(HOME, { cache: 'no-cache' }).then(async r => { if (r.ok) await (await caches.open(CACHE)).put(HOME, r.clone()); return r; });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(HOME)).then(r => r || fresh));
});
