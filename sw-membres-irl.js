// Service worker Studio IRL : permet l'installation de l'appli.
// Réseau d'abord (tu vois toujours la dernière version du site), cache en secours hors connexion.
const CACHE = 'studio-irl-v2';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return; // Supabase, vidéos, polices : jamais mis en cache ici
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok && (r.mode === 'navigate' || /\.(png|webmanifest)$/.test(u.pathname))) {
        const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy));
      }
      return res;
    }).catch(() => caches.match(r).then(m => m || caches.match('./membres.html')))
  );
});

// Notifications : réception d'une annonce et ouverture du site au clic
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'Studio IRL', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Studio IRL', {
    body: d.body || '', icon: 'icon-irl-192.png', badge: 'icon-irl-192.png', tag: 'annonce', data: { url: d.url || 'membres.html' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || 'membres.html', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.startsWith(url.split('?')[0]) && 'focus' in c) return c.focus();
    return self.clients.openWindow(url);
  }));
});
