/* Free Gann Platform service worker.
   ONE version constant drives everything: asset ?v=, cache name, and
   (mirrored as APP_VERSION in index.html) the reload guard. Bump
   VERSION here + APP_VERSION/?v= in index.html together. */
const VERSION = '24';
const CACHE = 'gann-free-v30';
const ASSETS = ['./', './index.html',
  './style.css?v=' + VERSION, './astro.js?v=' + VERSION,
  './lightweight-charts.js?v=' + VERSION, './drawtools.js?v=' + VERSION, './chart.js?v=' + VERSION,
  './liquidity.js?v=' + VERSION,
  './app.js?v=' + VERSION, './astro-worker.js?v=' + VERSION,
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

// Install: precache the shell for offline use, then take over immediately —
// never wait for old tabs to close before the fixed worker activates.
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

// Activate: delete only OLD caches (previous versions), never the current
// precache — wiping our own cache here forced a full re-download and broke
// offline right after every update. Then claim clients.
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Fetch strategy (same-origin only; external data APIs stay network-only):
// - Navigations/HTML and code (.js/.css/.webmanifest): NETWORK-FIRST.
//   Fresh code always wins when the network answers; the cache is only an
//   offline fallback, never a source of stale app.js/index.html.
// - Icons/images: CACHE-FIRST, network fallback that repopulates cache.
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
