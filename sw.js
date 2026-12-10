const CACHE = 'gann-free-v15';
const ASSETS = ['./', './index.html', './style.css?v=10', './astro.js?v=10', './lightweight-charts.js?v=10', './chart.js?v=10', './app.js?v=10',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

// Install: precache the shell for offline use, then take over immediately —
// never wait for old tabs to close before the fixed worker activates.
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

// Activate: self-healing — wipe EVERY existing cache (all versions, no
// exceptions) so no stale build can survive an update, then claim clients.
// The fetch handler re-caches fresh responses at runtime, so the offline
// fallback rebuilds from the network on the very next load.
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Fetch strategy (same-origin only; external data APIs stay network-only):
// - Navigations/HTML and code (.js/.css/.webmanifest): NETWORK-FIRST.
//   Fresh code always wins when the network answers; the cache is only an
//   offline fallback, never a source of stale app.js/index.html.
// - Icons/images: CACHE-FIRST (they are content-hashed by filename/version
//   in practice and rarely change), network fallback that repopulates cache.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // external APIs: network only

  const path = url.pathname;
  const isImage = /\.(png|jpe?g|gif|svg|ico|webp)$/i.test(path);

  if (isImage) {
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }))
    );
    return;
  }

  // Network-first for documents and code.
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok) {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return res;
    }).catch(() =>
      caches.match(e.request).then(hit => {
        if (hit) return hit;
        // Offline navigation fallback: serve the cached app shell.
        if (e.request.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      })
    )
  );
});
