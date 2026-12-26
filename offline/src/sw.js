// 한 번 열면 통째로 저장하고, 그 뒤로는 데이터를 쓰지 않고 저장본을 연다. (build.py가 만든다)
const PREFIX = 'busgame-', CACHE = PREFIX + '__VERSION__';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // 화면을 여는 요청은 주소 끝이 어떻든 게임방을 내준다
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true })).then(r => r || caches.match(key, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
