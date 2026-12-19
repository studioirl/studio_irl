/* Studio Labo 2.0 : service worker (coque de l'appli uniquement) */
const CACHE = 'studio-labo-2-0-v1';
const SHELL = ['./studio-labo-2.0.html','./manifest-labo-2-0.webmanifest','./icons-labo-2-0/labo-2-0-icon-192.png','./icons-labo-2-0/labo-2-0-icon-512.png','./icons-labo-2-0/labo-2-0-apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // API (Vertex, kie.ai, Supabase), CDN, polices : toujours le réseau, jamais de cache
  if (url.origin !== location.origin) return;
  // Page : réseau d'abord (toujours la dernière version), cache en secours hors ligne
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('./studio-labo-2.0.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => { const c = n.clone(); caches.open(CACHE).then(x => x.put(req, c)); return n; })));
});
