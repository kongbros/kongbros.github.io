// 한 번 열면 저장하고, 다음부터 저장본을 먼저 보여 준 뒤 뒤에서 새것으로 바꿔 둔다. 화면이 달라졌으면 알려 주고, 아직 아무것도 안 눌렀으면 화면이 스스로 새로 연다. 판 번호를 올릴 필요가 없다.
const CACHE = 'choice-1', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
let changed = Promise.resolve(false);
self.addEventListener('message', e => { if (e.data === 'hi') e.waitUntil(changed.then(v => v && e.source.postMessage('new'))); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  let diff = false;
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async r => { 
    if (!r.ok) return r;
    const c = await caches.open(CACHE), old = key === './' && await c.match(key), a = old && await old.text(), b = old && await r.clone().text();
    await c.put(key, r.clone()); diff = !!old && a !== b;
    return r;
  });
  if (key === './') changed = fresh.then(() => diff, () => false);
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true })).then(r => r || fresh));
});
