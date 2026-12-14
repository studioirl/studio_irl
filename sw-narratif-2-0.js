/* Service worker Studio Narratif 2.0 : la page est toujours rechargée depuis le réseau
   (pour que les mises à jour passent), le cache ne sert qu'en secours hors-ligne. */
const CACHE = 'narratif-2-0-v1';
const SHELL = ['./studio_narratif.html', './manifest-narratif-2-0.webmanifest', './icons/narratif-2-0-icon-192.png', './icons/narratif-2-0-icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // On ne touche à rien d'externe (API Google, kie.ai, Supabase, polices) ni aux POST
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req))
  );
});
