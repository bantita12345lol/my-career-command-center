/* MY CAREER COMMAND CENTER service worker.
   Caches only the app's own code files (the "app shell"). It never caches or reads user data:
   jobs, profile and backups live in IndexedDB in the browser, which a new version does not touch. */
const VERSION = '1.3.0';
const CACHE = 'mccc-shell-' + VERSION;
const SHELL = [
  './', './index.html', './offline.html', './manifest.json', './css/style.css',
  './js/seeds.js', './js/core.js', './js/ui.js', './js/views.js', './js/reqs.js', './js/postings.js', './js/backup.js', './js/sync-config.js', './js/sync.js', './js/pwa.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  // wait for the user to press "อัปเดตตอนนี้" (SKIP_WAITING) unless this is the first install
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('mccc-shell-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // fonts and job-search links go straight to the network
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./index.html', { cacheName: CACHE }).then(r => r || fetch(req)).catch(() => caches.match('./offline.html', { cacheName: CACHE })));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then(r => r || fetch(req)));
});
