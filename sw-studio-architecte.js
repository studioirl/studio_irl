// Service worker minimal : l'appli reste toujours à jour (réseau d'abord), sans jamais mettre en cache les générations d'images
const CACHE = 'studio-architecte-v2';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)).catch(() => {}); return res; }).catch(() => caches.match(r)));
});
