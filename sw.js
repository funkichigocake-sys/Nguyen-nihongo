// ホーム画面に追加したとき用（PWA）。ページは毎回ネットから（更新がすぐ届く・つながらないときだけ保存分）、
// 音声などの media/ は一度聞いたら保存分を使う（Range の部分読みは保存しない）。
const CACHE = 'nihongo-viet-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range')) return;
  if (url.pathname.includes('/media/')) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.status === 200) {
        c.put(req, res.clone());
        // 同じファイルの古い版（?v= が違うもの）は消す（作り直すたびに増えないように）
        c.keys().then((ks) => ks.forEach((k) => { const u = new URL(k.url); if (u.pathname === url.pathname && k.url !== req.url) c.delete(k); }));
      }
      return res;
    }));
    return;
  }
  e.respondWith(fetch(req).then((res) => {
    if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req)));
});
